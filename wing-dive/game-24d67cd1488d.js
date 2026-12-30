(()=>{var et=(i,t=0,e=1)=>Math.max(t,Math.min(e,i)),Rt=(i,t,e)=>i+(t-i)*e,X=i=>(i=et(i),i*i*(3-2*i)),ri=(i,t,e,n)=>Rt(i,t,1-Math.exp(-e*n));function Li(i){return()=>(i=Math.imul(i,1664525)+1013904223>>>0)/4294967296}var My=Math.PI*2;var Ks=9.80665,_e=1/120,op=90,ap=-.343,El=4.3,Dh=.68/El,rs=i=>1-Math.exp(-i*_e),lp=rs(13.5),Lh=rs(8.5),cp=rs(7.55),hp=rs(4.25),up=rs(10.5),fp=rs(1.7);function Uh(i,t,e,n=4.05,s=7.1){i.rollRate+=(et((t-i.bank)*s,-n,n)-i.rollRate)*e,i.bank+=i.rollRate*_e}function Fh(i){let t=i.wind;i.ux=i.vx-t.x,i.uy=i.vy-t.y,i.uz=i.vz-t.z;let e=Math.sqrt(i.ux*i.ux+i.uz*i.uz);i.v=Math.sqrt(e*e+i.uy*i.uy),i.airPath=Math.atan2(i.uy,e),i.airForward=e,i.airYaw=e>.1?Math.atan2(i.ux,-i.uz):i.yaw;let n=i.airYaw-i.yaw;i.slip=Math.atan2(Math.sin(n),Math.cos(n))}function Nh(i,t,e,n){let s=Math.cos(i.airPath),r=Math.sin(i.airPath),o=Math.sin(i.airYaw),a=Math.cos(i.airYaw),l=t*Math.cos(i.bank),c=t*Math.sin(i.bank),h=Math.sin(i.slip),u=c-n*et(3.8*h,-.78,.78);i.yaw+=_e*(c/Math.max(3,i.airForward)+h*.09*X((i.v-8)/22)),e+=n*h*h;let f=-l*r-e*s;i.ax=f*o+u*a,i.ay=l*s-e*r-Ks,i.az=-f*a+u*o,i.g=Math.sqrt(l*l+u*u+e*e)/Ks}function dp(i,t,e){let n=X((i.v-4)/13),s=e*(.75+.25*Math.abs(e));Uh(i,s*1.22*n,lp);let r=(ap-i.airPath)*(i.assist?2.15:1.52),o=(1-Math.cos(i.bank))*(i.assist?.87:.55),a=et(.68+r+o,.31,1.85),l=.095+.2*X((-i.airPath-.9)/.55);a=Rt(a,l,i.tuck*(1.45-.45*i.tuck)),i.pressure=Math.max(i.pressure,X((i.v-28)/10));let c=X((40-i.v)/10)*i.pressure,h=1.8+.95*Math.max(c,.87*i.separation);a=Rt(a,h,i.flare);let u=3.35*Ks/Math.max(.01,t);i.aoa+=(Math.min(a,u)/El-i.aoa)*cp;let f=X((i.aoa-.436)/.13);i.separation+=(f-i.separation)*hp;let d=Rt(i.aoa*El,.45,i.separation),g=1+1.12*X((d-.68)/1.12),v=.121*g+.264*d*d/g+.18*(1-n)+.72*i.separation+.018*i.tuck;i.pitch=Rt(-.72*X(i.time/.9),i.airPath+i.aoa,X((i.time-.6)/.92)),i.suitLift=d*n,i.suitDrag=v,Nh(i,t*i.suitLift,t*v,t)}function pp(i,t,e){let n=i.opening,s=X((n-.35)/.65);Uh(i,e*.65*s,up,1.85,4.25),i.brake+=(i.flare-i.brake)*fp;let r=i.flare*s,o=i.tuck*s,a=-.51-.21*o-.24*(1-Math.cos(i.bank))+.29*(r-i.brake),l=1+.99*r+.55*i.brake-.49*o,c=10.55*l*et(1+1.75*(a-i.airPath),.42,2.1),h=10.55*l*Math.tan(-a),u=Rt(i.suitLift,c,n),f=Rt(i.suitDrag,h,n),d=Math.min(t*f,Ks*(.6+3.15*X(n*4))),g=Math.min(t*u,Ks*(1.15+1.5*s));i.pitch=Rt(i.airPath+i.aoa,-.08+.14*r-.15*o,n),Nh(i,g,d,t)}function zh(i,t,e){let s=.5*(1.225*(1-225577e-10*et(i.y,-300,9e3))**4.25588)*i.v*i.v/op;i.tuck+=(Math.max(0,-e)-i.tuck)*Lh,i.flare+=(Math.max(0,e)-i.flare)*Lh,i.phase==="opening"||i.phase==="canopy"?pp(i,s,t):dp(i,s,t)}function oi(i,t,e,n={}){let s=Math.cos(i),r=Math.sin(i),o=Math.cos(t),a=Math.sin(t),l=Math.cos(e),c=Math.sin(e);return n.fx=r*o,n.fy=a,n.fz=-s*o,n.rx=l*s+c*r*a,n.ry=-c*o,n.rz=l*r-c*s*a,n.ux=c*s-l*r*a,n.uy=l*o,n.uz=c*r+l*s*a,n.yaw=i,n.pitch=t,n.bank=e,n}function ai(i,t,e,n,s,r,o={}){t-=i.x,e-=i.y,n-=i.z;let a=o.d=t*i.fx+e*i.fy+n*i.fz,l=r*i.focal/Math.max(.1,a);return o.x=s*.5+l*(t*i.rx+e*i.ry+n*i.rz),o.y=r*.5-l*(t*i.ux+e*i.uy+n*i.uz),o}function os(i,t,e){return i*(Math.sin(e*(t<0?9.2:8.4))+.48*Math.sin(e*(t<0?19.3:23.1)))}var $r=X(.188/.86);function as(i,t){let e=et(i.bank*1.3,-1,1),{tuck:n,flare:s}=i;return t.cx=-e*.016*(1-.47*$r),t.cy=-.005+.117*s+n*.048,t.cz=-.182+(n*.52-s*.132)*(1-.9*$r),t.hx=.946-(.219*Math.pow(n,1.4)-.031*s)*(1-.47*$r),t.hy=-e*.096,t.hz=e*.047*(1-.9*$r),t}function mp(){let i=[];function t(n,s,r){let o=Math.max(0,Math.abs(n+r*.5)-r*.5),a=s+r;if(o<16&&a>-12&&s<30&&r>8||o<48&&a>-16&&s<64&&r>16||o<128&&a>-32&&s<160&&r>32||o<240&&a>-96&&s<320&&r>64||o<448&&a>-128&&s<2048&&r>128||o<832&&a>-256&&s<2816&&r>256||o<1800&&a>-768&&s<4608&&r>512||o<3328&&a>-1024&&s<5632&&r>1024||r>2048){let c=r*.5;return{x:n+c,z:s+c,c:[t(n,s,c),t(n+c,s,c),t(n,s+c,c),t(n+c,s+c,c)]}}let l={x:n,z:s,size:r,id:i.length,step:r/32,offset:i.length*1089};return i.push(l),l}let e=t(-8192,-4096,16384);if(i.length!==526)throw Error("Survey format mismatch");return{root:e,leaves:i}}function kh(i,t,e){let n=i;for(;n.c;)n=n.c[(t>=n.x?1:0)+(e>=n.z?2:0)];return n}var Cn=526*1089,ls=class{constructor(t){Object.assign(this,mp()),this.dem=t}tile(t,e){return kh(this.root,t,e)}ground(t,e){let n=-e,s=kh(this.root,t,n),r=this.dem,o=Math.max(0,Math.min(32,(t-s.x)/s.step)),a=Math.max(0,Math.min(32,(n-s.z)/s.step)),l=Math.min(31,o|0),c=Math.min(31,a|0),h=o-l,u=a-c,f=s.offset+c*33+l;return h+u<1?r[f]+h*(r[f+1]-r[f])+u*(r[f+33]-r[f]):r[f+33+1]+(1-h)*(r[f+33]-r[f+33+1])+(1-u)*(r[f+1]-r[f+33+1])}},Kr=Cn*2;function Oh(i,t){let e=new Float32Array(Cn);if(i.length!==Kr+Cn+8+526*4||i[0]!==87||i[1]!==2||i[2]!==t)throw Error("Invalid relief "+t);let n=new DataView(i.buffer,i.byteOffset+8+Kr+Cn);for(let s=0;s<Cn;s++){let r=s%1089,o=0;r!==0&&(r<33?o=e[s-1]:r%33===0?o=e[s-33]:o=e[s-1]+e[s-33]-e[s-1-33]);let a=i[8+s]+(i[8+Cn+s]<<8)<<16>>16;r||(o=n.getFloat32(s/1089*4,!0)),e[s]=o+a*.03125}return{dem:e,shade:i.subarray(8+Kr,8+Kr+Cn)}}function jr(i,t){return i.ground=t.ground.bind(t),i.relief=t,i}var Qr=32,Al=10,gp=5,Bh=new WeakMap;function vp(i){let t=Bh.get(i);if(t)return t;t=new Float32Array(i.leaves.length*32);for(let e of i.leaves){let n=e.id*32;for(let s=0;s<32;s+=8)for(let r=0;r<32;r+=8){let o=1/0,a=-1/0,l=e.offset+s*33+r;for(let c=0;c<=8;c++,l+=33)for(let h=0;h<=8;h++){let u=i.dem[l+h];o=Math.min(o,u),a=Math.max(a,u)}t[n++]=o,t[n++]=a}}return Bh.set(i,t),t}function Hh(i,t,e,n){let s=t*t+e*e+n*n;s<i.best&&(i.best=s,i.east=-t,i.north=-n)}function Cl(i,t,e,n,s,r,o){let a=et((t*s+e*r+n*o)/(s*s+r*r+o*o));Hh(i,t-a*s,e-a*r,n-a*o)}function Vh(i,t,e,n,s,r,o){let a=r/s,l=o/s,c=(e-t*a-n*l)/(1+a*a+l*l),h=(t+c*a)/s,u=(n+c*l)/s;if(h>=0&&u>=0&&h+u<=1){Hh(i,-c*a,c,-c*l);return}u<0&&Cl(i,t,e,n,s,r,0),h<0&&Cl(i,t,e,n,0,o,s),h+u>1&&Cl(i,t-s,e-r,n,-s,o-r,s)}function js(i,t){if(i.c){let v=i.x-t.x,m=i.z-t.n,p=(v<=0?1:0)+(m<=0?2:0);js(i.c[p],t),v*v<t.best&&js(i.c[p^1],t),m*m<t.best&&js(i.c[p^2],t),v*v+m*m<t.best&&js(i.c[p^3],t);return}let e=i.step,n=t.x-i.x,s=t.n-i.z,r=t.y,o=t.dem,a=t.table,l=i.id*32,c=8*e,h=Math.sqrt(t.best),u=Math.max(0,Math.floor((n-h)/c)),f=Math.min(3,Math.floor((n+h)/c)),d=Math.max(0,Math.floor((s-h)/c)),g=Math.min(3,Math.floor((s+h)/c));for(let v=d;v<=g;v++)for(let m=u;m<=f;m++){let p=l+(v*4+m)*2,y=Math.max(m*c-n,n-(m+1)*c,0),x=Math.max(v*c-s,s-(v+1)*c,0),_=Math.max(a[p]-r,r-a[p+1],0);if(!(y*y+x*x+_*_>=t.best))for(let S=v*8;S<v*8+8;S++){let T=s-S*e,A=Math.max(-T,T-e,0),C=A*A;if(C>=t.best)continue;let M=i.offset+S*33+8*m;for(let b=m*8;b<m*8+8;b++,M++){let R=n-b*e,L=Math.max(-R,R-e,0),D=L*L+C;if(D>=t.best)continue;let z=o[M],F=o[M+1],k=o[M+33],q=o[M+33+1],N=Math.max(Math.min(z,F,k,q)-r,r-Math.max(z,F,k,q),0);D+N*N>=t.best||(Vh(t,R,r-z,T,e,F-z,k-z),Vh(t,R-e,r-q,T-e,-e,k-q,F-q))}}}}function Gh(i){let t=i.world.relief;i.terrainDistance=Qr,i.terrainSide=0,i.closestDistance=1/0,i.closestTime=0,i.nearDistance=0,i._proximity=t?.leaves?{dem:t.dem,table:vp(t),wait:0,valid:!1}:null}function Wh(i){let t=i._proximity;if(!t||i.time<2.5||i.phase!=="flight"||t.wait-- >0)return;t.wait=gp-1;let e=i.terrainDistance;t.x=i.x,t.y=i.y,t.n=-i.z,t.east=t.north=0,t.best=Qr*Qr,js(i.world.relief.root,t),i.y-i.world.water<Math.sqrt(t.best)&&(t.best=Math.max(0,i.y-i.world.water)**2,t.east=t.north=0);let n=i.terrainDistance=Math.sqrt(t.best);if(i.terrainSide=et((t.east*Math.cos(i.yaw)-t.north*Math.sin(i.yaw))/Math.max(n,.1),-1,1),n<Qr&&n<i.closestDistance&&(i.closestDistance=n,i.closestTime=i.time),t.valid&&Math.min(n,e)<Al){let s=Math.max(n,e)<=Al?1:(Al-Math.min(n,e))/Math.abs(n-e);i.nearDistance+=(i.distance-t.distance)*s}t.valid=!0,t.distance=i.distance}function Qs(i,t){let e=i.phase==="canopy"||i.phase==="landed"?1:i.opening||0,n=X((e-.035)/.82),s=X((e+.035)/.91),r=X(e/.925),o=i.phase==="landed"||i.phase==="crashed",a=i.phaseTime??0,l=o?X((a-.08)/1.72):0,c=i.phase==="opening"?X((a-.09)/.72):1,h=(i.bank||0)*.65*(1-l)*n;return t.sin=Math.sin(h),t.cos=Math.cos(h),t.x=-l*1.28,t.y=(.24+c*(1.8+4.55*s))*(1-l)-.846*l,t.z=(.08+c*(3.5-3.64*s))*(1-l)+5.56*l,t.arc=(.16+1.14*r)*(1-l),t.half=(.118+3.582*r)*(1-l*.29),t.chord=.14+3.06*X((e-.01)/.64),t.air=r,t.fold=l,t.line=c,t}var xp={};function to(i,t,e){let n=Qs(i,xp),s=n.x+n.half*t,r=t*t,o=n.y-n.arc*r*(.69+.31*r),a=n.cos*s+n.sin*o,l=Math.cos(i.yaw||0),c=Math.sin(i.yaw||0);return e.x=i.x+l*a-c*n.z,e.y=i.y+n.cos*o-n.sin*s,e.z=i.z+c*a+l*n.z,e}var Xh=170,qh=.85,yp=Object.freeze([]),Yh=["x","y","z","yaw","pitch","bank","airPath","path","rollRate","g","v","tuck","flare","brake","opening","time","phaseTime"];function Rl(i,t,e,n){if(Math.abs(t)<1e-10)return 1;let s=(i+t*e)/n,r=t>0?Math.floor(s)+1:Math.ceil(s)-1;return Math.max(e,(r*n-i)/t)}function _p(i,t,e,n,s,r,o,a){let l=s-t,c=r-e,h=o-n,u=0,f=1;if(i.relief)for(;u<1;){let d=u+1e-7,g=i.relief.tile(t+l*d,-n-h*d).step;f=Math.min(1,Rl(t,l,d,g),Rl(n,h,d,g),Rl(t-n,l-h,d,g));let v=f===1?a:i.height(t+l*f,n+h*f);if(e+c*f<=v)break;if(f>=1)return 2;u=f}else if(.5*(e+r)<=i.height(.5*(t+s),.5*(n+o)))f=.5;else if(r<=a)u=.5;else return 2;for(let d=0;d<11;d++){let g=(u+f)*.5;e+c*g<=i.height(t+l*g,n+h*g)?f=g:u=g}return f}function Zh(i,t,e){return i.wet?i.wet(t,e):Number.isFinite(i.water)?i.ground?i.ground(t,e)<i.water:i.height(t,e)<=i.water:!1}var Di=class{constructor(t,e={}){this.world=t,this.autoDeploy=e.autoDeploy!==!1,this.assist=e.assist!==!1;let n=t.exit;this.x=n.x,this.y=n.y+1,this.z=n.z,this.yaw=n.yaw||0,this.pitch=this.bank=this.path=this.airPath=this.rollRate=0,this.airForward=this.slip=0,this.airYaw=this.yaw,this.vx=this.vy=this.vz=this.v=this.vertical=this.horizontal=this.glide=0,this.ax=this.ay=this.az=this.ux=this.uy=this.uz=0,this.wind={x:0,y:0,z:0},this.phase="ready",this.phaseTime=this.time=this.airTime=this.distance=this.heightLoss=this.maxSpeed=0,this.clearance=1,this.minClearance=1/0,this.tuck=this.flare=this.opening=this.brake=this.separation=this.pressure=0,this.aoa=Dh,this.suitLift=this.suitDrag=0,this.stalled=!1,this.g=1,this.landing=this.impact=null,this._events=[],this._fraction=0,this._previousPose={},this._visiblePose=Object.create(this),this._solid={},this._hit={},this._points=Array.from({length:12},()=>({active:!1,x:0,y:0,z:0,r:0})),this._canopyPoint={},this._basis={},this._wing={},Gh(this)}popEvents(){if(!this._events.length)return yp;let t=this._events;return this._events=[],t}_event(t,e){this._events.push({type:t,time:this.time,...e})}_phase(t){this.phase=t,this.phaseTime=0}start(){return this.phase!=="ready"?!1:(this._phase("exit"),this.vx=Math.sin(this.yaw)*5.4,this.vz=-Math.cos(this.yaw)*5.4,this.vy=.52,this._sample(),this._event("exit"),!0)}deploy(t=!1){return this.phase!=="flight"?!1:(this._phase("opening"),Number.isFinite(this.minClearance)||(this.minClearance=this.clearance),this.tuck=this.flare=0,this.stalled=!1,this._event("deploy",{auto:t,altitude:this.clearance,speed:this.v}),!0)}update(t,e=0,n=0){if(!(t>0)||!Number.isFinite(t)||this.phase==="ready")return;if(this.landing||this.impact){this.phaseTime+=t;return}let s=this._fraction+t/_e,r=Math.floor(s+1e-10);this._fraction=s-r,e=et(e,-1,1),n=et(n,-1,1);for(let o=0;o<r;o++){if(o===r-1){let a=this._previousPose;a.phase=this.phase;for(let l of Yh)a[l]=this[l]}if(this._step(e,n),this.landing||this.impact){this.phaseTime+=(s-o-1)*_e,this._fraction=0;break}}}display(t=this._fraction){let e=this._previousPose;if(e.phase!==this.phase||this.impact||this.landing)return this;let n=this._visiblePose,s=et(t);for(let r of Yh)n[r]=Rt(e[r],this[r],s);return n.clearance=n.y-this.world.height(n.x,n.z),n}_sample(){this.world.wind?.(this.x,this.y,this.z,this.time,this.wind),Fh(this),this.horizontal=Math.sqrt(this.vx*this.vx+this.vz*this.vz),this.vertical=-this.vy,this.path=Math.atan2(this.vy,this.horizontal),this.glide=this.vertical>0?this.horizontal/this.vertical:0,this.maxSpeed=Math.max(this.maxSpeed,this.v),this.heightLoss=this.world.exit.y+1-this.y}_auto(){let t=this.world,e=t.lz;if(!this.autoDeploy||!e||this.y>e.y+Xh+24||this.clearance>Xh||this.vy>=0)return!1;let n=this.y-this.clearance;if(Math.abs(n-e.y)>26||Zh(t,this.x,this.z))return!1;let{x:s,z:r}=this;return Math.abs(t.height(s+9,r)-n)<2.1&&Math.abs(t.height(s-9,r)-n)<2.1&&Math.abs(t.height(s,r+9)-n)<2.1&&Math.abs(t.height(s,r-9)-n)<2.1}_step(t,e){this.phase==="flight"&&this._auto()&&this.deploy(!0),this.phase==="opening"&&(this.opening=X((this.phaseTime-.35)/1.95),this.opening>=1&&(this._phase("canopy"),this._event("canopy",{altitude:this.clearance,speed:this.v}))),zh(this,t,e);let n=this.x+(this.vx+.5*this.ax*_e)*_e,s=this.y+(this.vy+.5*this.ay*_e)*_e,r=this.z+(this.vz+.5*this.az*_e)*_e,o=this._sweep(n,s,r),a=o?o.t:1,l=_e*a;this.time+=l,this.phaseTime+=l,this.airTime+=this.phase==="flight"||this.phase==="exit"?l:0;let c=(n-this.x)*a,h=(r-this.z)*a;if(this.distance+=Math.sqrt(c*c+h*h),this.x+=c,this.y+=(s-this.y)*a,this.z+=h,this.vx+=this.ax*l,this.vy+=this.ay*l,this.vz+=this.az*l,this._sample(),this.clearance=this.y-(o?this.world.height(this.x,this.z):this._floor),o){this._touch(o),this.phaseTime+=_e-l;return}this.phase==="exit"&&this.time>=qh-1e-9&&(this._phase("flight"),this._event("flight")),this.phase==="flight"&&(Wh(this),this.time>2.5&&(this.minClearance=Math.min(this.minClearance,this.clearance)),!this.stalled&&this.separation>.49?(this.stalled=!0,this._event("stall")):this.stalled&&this.separation<.18&&(this.stalled=!1,this._event("recover")))}_sweep(t,e,n){this._hit.t=2,this._dx=t-this.x,this._dy=e-this.y,this._dz=n-this.z;let s=Math.max(1-X(this.time/qh),X((this.opening-.035)/.82));this._floor=this.world.height(t,n);let r=!!this.world.relief||e-this._floor<80;if(this._probe(0,"pilot",t,e,n,Rt(.345,1,s),!0),s<1){let o=oi(this.yaw,this.pitch,this.bank,this._basis),a=as(this,this._wing),l=1-s;this._probe(1,"head",t+(.762*o.fx+.16*o.ux)*l,e+(.762*o.fy+.16*o.uy)*l+.72*s,n+(.762*o.fz+.16*o.uz)*l,.19,r),this._probe(2,"feet",t-.77*o.fx*l,e-.77*o.fy*l-.74*s,n-.77*o.fz*l,.2,r);for(let c=-1;c<=1;c+=2){let h=(a.cx+c*a.hx)*l,u=(a.cy+c*a.hy)*l,f=-(a.cz+c*a.hz)*l,d=h*o.rx+u*o.ux+f*o.fx,g=h*o.ry+u*o.uy+f*o.fy,v=h*o.rz+u*o.uz+f*o.fz,m=c===1?"right":"left";this._probe(c===1?3:4,m,t+d,e+g,n+v,.115,r),this._probe(c===1?10:11,m,t+.55*d,e+.55*g,n+.55*v,.188,r)}}else this._probe(1,"head",t,e+.72,n,.19,!1),this._probe(2,"feet",t,e-.74,n,.2,!1);if(this.opening>.12){let o=.28+.87*X(this.opening/.54);for(let a=0;a<5;a++){let l=to(this,(a-2)*.4,this._canopyPoint);this._probe(5+a,"canopy",l.x+this._dx,l.y+this._dy,l.z+this._dz,o,!0)}}return this._hit.t<=1?this._hit:null}_probe(t,e,n,s,r,o,a){let l=this._points[t],c=this.world,h=this._solid,u=this._hit,f=l.active?l.x:n-this._dx,d=l.active?l.y:s-this._dy,g=l.active?l.z:r-this._dz,v=l.active?l.r:o;l.x=n,l.y=s,l.z=r,l.r=o,l.active=!0;let m=t===0?Math.min(o,.41):o;if(c.sweep&&c.sweep(f,d,g,n,s,r,m,h)&&h.t<u.t&&(u.t=et(h.t),u.kind=h.kind,u.nx=h.nx,u.ny=h.ny,u.nz=h.nz,u.part=e),!a)return;let p=t===0?this._floor:c.height(n,r),y=_p(c,f,d-v,g,n,s-o,r,p);if(y>=u.t)return;let x=Rt(f,n,y),_=Rt(g,r,y),S=c.height(x-.25,_)-c.height(x+.25,_),T=c.height(x,_-.25)-c.height(x,_+.25),A=1/Math.sqrt(S*S+.25+T*T);u.kind=Zh(c,x,_)?"water":"ground",u.t=y,u.nx=S*A,u.ny=.5*A,u.nz=T*A,u.part=e}_touch(t){Number.isFinite(this.minClearance)||(this.minClearance=this.clearance);let{x:e,y:n,z:s,vertical:r,horizontal:o,bank:a}=this,l=Math.sqrt(o*o+r*r),c=-(this.vx*t.nx+this.vy*t.ny+this.vz*t.nz);if(this.phase==="canopy"&&t.part==="pilot"&&t.kind==="ground"&&t.ny>.94&&Math.abs(a)<.46&&c<7.8&&r<7.6&&o<17){let u=this.world.lz,f=u?Math.hypot(e-u.x,s-u.z):1/0;this.landing={x:e,y:n,z:s,error:f,onTarget:!!u&&f<=u.r,speed:l,vertical:r,horizontal:o,hard:r>6||c>6.4},this._phase("landed"),this._event("landed",this.landing)}else this.impact={...t,x:e,y:n,z:s,speed:l,vertical:r,horizontal:o,stalled:this.stalled},this._phase("crashed"),this._event("crash",this.impact);this.vx=this.vy=this.vz=this.v=this.vertical=this.horizontal=this.glide=0,this.g=1,this.stalled=!1}};var Ze=[{name:"\uC560\uD504\uD130\uBC88",color:16737303,accent:16773584},{name:"\uBCFC\uD2B8",color:13039672,accent:1170621},{name:"\uB9C8\uB9B0",color:55551,accent:16646143},{name:"\uC624\uB85C\uB77C",color:10706431,accent:6681087},{name:"\uD50C\uB808\uC5B4",color:16068437,accent:16766528},{name:"\uD3F4\uB77C",color:16120831,accent:3321066}],Pl=Ze.map((i,t)=>"wing-pilot-kit-"+t+".webp"),eo=Ze.map((i,t)=>"wing-pilot-flight-"+t+".webp"),Mp=2*Math.PI,Jh=i=>Math.max(-1,Math.min(1,i));function no(i,t,e,n){let s=(1+Math.min(1,(i.v||0)/88))*.006;return as(i,n),n.x=n.cx+t*n.hx,n.y=n.cy+t*n.hy+os(s,t,e),n.z=n.cz+t*n.hz,n}var bp=288,$h=6,jh=.806;function Sp(i){let t=0,e=.34,n=0,s=0;if(i<25){t=(i%5-2)*.445;let a=(Math.floor(i/5)-2)*.5;e=Math.max(0,-a),n=Math.max(0,a)}else s=(i-24)*Mp/12;let r=.5+i*.08,o=1.57+.7*n-.67*e;return{bank:t,tuck:e,flare:n,spin:s,v:64,time:r,rise:o,reach:4.26,fit:jh*1.28}}var Il=[];function Kh(i,t){let e=no(i,t,i.time,{}),n=i.bank+i.spin,s=Math.cos(n),r=Math.sin(n),o=e.x*s+e.y*r,a=-e.x*r+e.y*s,l=i.side||0,c=Math.hypot(l,i.reach),h=Math.hypot(i.rise,c),u=(o*i.reach-e.z*l)/c,f=(o*l+e.z*i.reach)/c,d=(a*c-f*i.rise)/h,g=h-(a*i.rise+f*c)/h,v=i.fit*h/(2.48*g);return{x:(u*s-d*r)*v,y:-(u*r+d*s)*v}}function wp(i){let t=Sp(i),e=Kh(t,-1),n=Kh(t,1),s=n.x-e.x,r=n.y-e.y,o=1/(s*s+r*r);return{x:e.x,y:e.y,dx:s*o,dy:r*o}}function Tp(i,t,e,n,s,r){let o=t.cam,a=t.pilot,l=a.left,c=a.right,h=a.x-o.x,u=a.y-o.y,f=a.z-o.z,d=h*o.fx+u*o.fy+f*o.fz,g=(h*o.rx+u*o.ry+f*o.rz)/d,v=(h*o.ux+u*o.uy+f*o.uz)/d,m=l.x-o.x,p=l.y-o.y,y=l.z-o.z,x=c.x-o.x,_=c.y-o.y,S=c.z-o.z,T=m*o.fx+p*o.fy+y*o.fz,A=x*o.fx+_*o.fy+S*o.fz;if(Math.min(T,A,d)<.25)return!1;let C=r*d/2.05,M=(m*o.rx+p*o.ry+y*o.rz)/T,b=(m*o.ux+p*o.uy+y*o.uz)/T,R=(x*o.rx+_*o.ry+S*o.rz)/A,L=(x*o.ux+_*o.uy+S*o.uz)/A,D=(R-M)*C,z=(b-L)*C,F=Il[e]??(Il[e]=wp(e)),k=D*F.dx+z*F.dy,q=z*F.dx-D*F.dy,N=n+C*(M-g)-k*F.x+q*F.y,J=s+C*(v-b)-q*F.x-k*F.y;return i.transform(k,q,-q,k,N,J),!0}function Ll(i,t,e,n,s,r,o,a,l,c){let h=bp,u=t[eo[n]];if(!u||o<=0)return;let f=Math.round(2*Jh((e.bank||0)/.89)),g=12+Math.round(2*Jh((e.flare||0)-(e.tuck||0)))*5+f;if(i.save(),!(c?.pilot?.left&&Tp(i,c,g,s,r,o))){let v=o/jh;i.translate(s,r),i.rotate(a),i.scale(v,v)}i.drawImage(u,g%$h*h,Math.floor(g/$h)*h,h,h,-.5,-.5,1,1),i.restore()}var Ep=[[[-49,24,42,95,-.22,18,.35,.74],[100,64,83,165,.23,45,.39,.66],[-164,237,129,371,-.34,176,.35,.66],[289,344,204,385,.07,112,.23,.45],[142,602,92,270,-.34,389,.34,.52],[-224,869,165,560,.11,326,.42,.48],[280,1088,239,574,.24,561,.35,.38],[-152,1328,131,344,-.31,625,.26,.44],[305,1502,327,506,.36,696,.43,.58],[-537,1360,395,788,-.4,454,.36,.42],[-803,420,384,928,-.4,-79,.31,.25],[438,295,203,535,-.19,-87,.61,.19],[-666,995,168,421,.37,90,.76,.2],[242,1219,192,593,.58,577,.412,.34],[892,558,468,999,.48,35,.31,.3],[-1453,2030,696,1510,-.64,224,.39,.26],[1328,1030,753,1127,.34,-134,.61,.22]],[[62,31,59,99,.18,9,.11,.86],[-53,1,32,50,-.38,-3,.13,.84],[-134,215,90,193,-.18,109,.16,.82],[247,284,154,300,.55,191,.18,.8],[-377,538,281,410,-.51,233,.09,.76],[127,649,62,235,-.36,383,.11,.8],[444,778,203,426,.51,211,.15,.69],[-158,949,82,355,.28,466,.23,.74],[237,1072,159,240,.24,475,.22,.81],[99,1390,47,184,-.32,639,.29,.69],[-292,1526,231,663,-.27,562,.25,.7],[590,1617,501,506,.06,595,.25,.67],[786,806,323,476,.58,92,.24,.75],[-1120,884,709,1202,.23,33,.11,.73],[1301,2741,395,770,-.22,408,.08,.76],[-723,3079,280,479,.77,519,.04,.68]],[[-54,35,43,103,-.12,2,.35,.76],[68,9,48,65,.25,37,.34,.68],[-236,242,176,560,-.07,14,.48,.59],[168,345,120,369,.3,234,.38,.55],[-154,675,106,322,.17,387,.25,.61],[679,883,212,411,.48,562,.49,.51],[-341,978,209,540,-.27,322,.34,.43],[176,1196,107,293,-.19,548,.47,.58],[-144,1377,117,357,.48,642,.29,.56],[-573,1556,418,920,.25,446,.5,.57],[-852,2316,455,386,.26,833,.45,.53],[-1062,865,553,1534,-.42,29,.27,.44],[971,2027,302,341,.43,958,.17,.28],[1529,2390,346,762,.24,1106,.04,.31],[2088,1231,852,1788,.54,-70,.24,.27]],[[47,20,41,94,.1,-2,.33,.72],[-65,21,44,91,-.31,27,.53,.74],[-152,327,102,410,-.15,105,.39,.38],[242,296,165,493,.12,108,.23,.34],[127,565,87,175,-.36,357,.4,.54],[-213,731,143,314,.29,348,.35,.53],[247,917,149,415,-.29,342,.27,.51],[-113,1131,58,183,-.34,507,.27,.61],[-431,1211,101,235,.6,589,.43,.51],[244,1487,174,465,.44,571,.25,.52],[481,1598,243,612,-.21,762,.48,.36],[865,1903,414,709,.59,699,.61,.27],[-894,202,611,1075,-.29,-42,.4,.33],[1077,864,789,1176,.19,-67,.31,.33],[-1398,1665,344,527,-.26,746,.28,.31]],[[-47,27,39,118,-.13,4,.63,.73],[108,47,81,175,.35,-36,.43,.67],[-200,278,153,416,-.3,47,.47,.52],[229,352,127,404,-.13,178,.29,.46],[-111,597,55,304,.21,337,.37,.58],[451,661,234,639,.48,75,.46,.36],[-268,856,178,464,-.24,240,.54,.43],[199,1016,151,491,-.2,478,.41,.52],[-187,1330,144,428,.39,549,.34,.49],[187,1527,110,435,-.34,681,.45,.46],[-456,1454,262,671,-.4,509,.49,.34],[486,1703,364,719,.63,716,.44,.44],[-802,786,460,1443,.28,-177,.23,.22],[916,942,378,1598,.19,-294,.47,.25],[-1371,2076,702,1525,-.58,-106,.36,.22],[1514,2366,469,1481,.38,219,.25,.2]],[[64,38,49,149,.22,19,.47,.76],[-42,6,29,64,-.21,21,.21,.8],[-196,337,148,417,-.42,214,.38,.72],[152,329,76,345,.12,99,.47,.61],[369,612,298,662,.48,186,.37,.62],[-164,682,128,319,-.36,419,.38,.73],[137,890,84,271,-.31,428,.46,.67],[-318,793,141,320,.45,468,.4,.52],[264,1307,215,601,.07,487,.54,.59],[-224,1214,71,214,.23,559,.38,.72],[587,1669,410,591,.33,577,.38,.55],[913,594,598,1230,.28,19,.39,.5],[-668,1339,133,184,-.77,776,.17,.72],[-913,1854,124,137,.58,992,.05,.69],[-623,2373,121,293,.53,1082,.11,.62],[-361,1600,115,186,.11,991,.17,.71],[-576,1545,83,157,.45,939,.18,.64],[-477,1436,68,85,-.11,1075,.15,.54],[-1372,3108,543,210,.21,1002,.18,.61]],[[56,24,49,98,.23,16,.51,.67],[-67,31,47,120,-.25,-2,.46,.72],[194,296,137,366,-.07,123,.32,.53],[-257,357,176,520,-.35,51,.32,.4],[-115,586,54,261,.29,369,.48,.65],[255,712,182,281,-.14,327,.44,.49],[-390,962,290,343,.4,388,.45,.41],[152,1049,88,348,.29,488,.46,.55],[-126,1272,77,369,-.31,552,.27,.49],[283,1448,225,492,-.45,616,.18,.53],[-522,1588,337,602,-.46,588,.39,.37],[864,785,467,933,.47,11,.25,.24],[-967,744,550,1215,-.45,46,.28,.25],[1257,1616,603,925,.21,501,.32,.31],[-1050,2427,505,901,.18,572,.29,.32]],[[-57,34,43,133,-.29,-3,.47,.78],[48,14,36,82,.29,15,.54,.71],[183,265,136,376,.29,136,.49,.62],[-184,361,96,401,.14,83,.42,.54],[136,602,79,359,-.24,359,.39,.68],[-309,758,239,555,-.1,304,.42,.63],[354,961,261,435,.21,361,.47,.6],[-140,1018,84,249,.26,481,.31,.71],[132,1309,87,426,-.3,573,.4,.56],[-253,1539,189,568,.35,596,.45,.58],[347,1662,235,421,.22,675,.29,.53],[-727,1274,442,1154,-.36,181,.42,.49],[1021,1124,551,1303,.36,-12,.31,.41],[-1251,437,754,1123,.62,-151,.37,.32],[1271,2464,504,533,-.24,797,.39,.58],[1952,3106,476,363,.48,913,.2,.42]]],Ap=[[[-22,56,21,66,.06,30,.56,.23],[-46,122,42,102,-.19,90,.43,.32],[42,212,45,105,-.09,137,.46,.19],[57,297,45,97,.14,155,.49,.28],[-32,338,36,99,.13,208,.28,.22]],[[26,39,22,49,-.04,25,.43,.24],[52,124,53,114,.27,89,.44,.21],[-74,303,67,180,.04,167,.33,.24]],[[-55,116,52,134,.05,91,.41,.25],[89,195,74,125,.04,109,.48,.38]],[[-34,77,33,83,.08,34,.5,.17],[69,214,57,153,-.06,101,.36,.24],[-102,336,82,162,.04,202,.29,.27]],[[34,101,37,78,.09,40,.76,.21],[65,167,52,88,.3,71,.43,.31],[-48,265,44,150,-.07,164,.36,.18]],[],[[-27,91,26,92,-.04,62,.64,.22],[60,173,55,135,.04,101,.39,.41],[-65,310,62,174,-.12,136,.32,.23]],[[56,120,50,119,.15,52,.48,.36],[-89,216,71,130,-.06,129,.42,.31],[79,308,76,128,-.07,149,.35,.22]]];function Cp(i,t,e,n,s,r,o){let a=1.37*ne(.053*e+.011*t,s)+.61*ne(.221*e,s+.009*t);for(let l of Ap[i]){let c=e-l[1],h=c/l[3];if(Math.abs(h)>1.02)continue;let u=(t-l[0]-c*l[4]+a)/l[2],f=Math.max(Math.abs(u+h*.22),Math.abs(h-u*.16)*1.11,Math.sqrt(.92*u*u+h*h));if(f>=1)continue;let d=.68-.07*Math.abs(h)+.065*r,g=X((f-d)/(1-d)),v=-l[5]-c*l[6]-Math.abs(u)*l[2]*l[7]-l[2]*(.265*f*f+.57*g)+r*4.8+o*1.65+1.17*a,m=Rt(v,n,g);m>n&&(n=cs(n,m,1.6*(1-g)+.001))}return n}var Rp=[[31,346,847,1460,1,1.08],[26,458,972,1330,-1,.57],[38,536,775,1610,1,.93],[34,394,960,1445,-1,.64],[30,487,1130,1760,1,1.33],[23,480,809,1310,-1,.38],[34,325,1045,1405,-1,.75],[26,487,835,1625,1,.89]],un;function Ip(){un=new Float32Array(65536);for(let i=0,t=2047237946;i<un.length;i++)t^=t<<13,t^=t>>>17,t^=t<<5,un[i]=t/2147483648}function ne(i,t){let e=Math.floor(i),n=Math.floor(t),s=e+(n<<8)&65535,r=i-e,o=t-n,a=r*r*(3-2*r),l=o*o*(3-2*o),c=un[s],h=un[s+256&65535],u=c+a*(un[s+1&65535]-c),f=h+a*(un[s+257&65535]-h);return u+l*(f-u)}function Qh(i,t){let e=Math.floor(i),n=Math.floor(t),s=e+(n<<8)&65535,r=un[s],o=un[s+1&65535],a=un[s+256&65535],l=un[s+257&65535],c=i-e,h=t-n;return c+h<=1?r+c*(o-r)+h*(a-r):l+(1-c)*(a-l)+(1-h)*(o-l)}function Je(i){let t=et(1-i*i);return t*t}function cs(i,t,e){let n=Math.max(0,e-Math.abs(i-t));return Math.max(i,t)+.25*n*n/e}function Pp(i,t,e,n,s){let r=n;for(let o=0;o<i.length;o++){let a=i[o],l=e-a[1];if(Math.abs(l)>a[3])continue;let c=t-a[0]-l*a[4];if(Math.abs(c)>a[2])continue;let h=c*c/(a[2]*a[2])+l*l/(a[3]*a[3]);if(h>=1)continue;let u=a[7],f=c/a[2],d=l/a[3],g=(o%3-1)*.16,v=Math.abs(f+.45*d),m=Math.abs((.84+g)*d-(.54-g)*f),p=Math.abs(d-(.15+g)*f),y=Math.max(Math.sqrt(h),v,m*1.18,p*1.1);if(y>=1)continue;let x=Math.abs(c)/a[2]*.6+Math.abs(l)/a[3]*.4,_=Math.min(a[2],a[3]),S=-a[5]-l*a[6]-(y*.28+h*.72+s*x)*_*(1.17-u),T=X((S-n-1.2*_)/(3.4*_)),A=u*(1-.38*T),C=1-X((y-A)/(1-A)),M=S-_*(1-C)*(u>.55?1.6:1.15),b=Rt(n,M,C);b>n&&(r=cs(r,b,Math.min(12,_*.06)*C+.001))}return r}function Lp(i,t,e,n,s,r,o){let a=i===2,l=i===5,c=a||l,h=l?-t:a?t:t*s,u=197*ne(e*.0011,i*13+3)+39*ne(e*.004,i*16+87),f=220*Je((e-n-470)/624),d=Je((e-1120)/1170),g=l?584-373*d:a?667-386*d:720,v=h-g-u+(c?f:0),m=254+110*ne(t*.001+e*.0014,17+i),p=c?X((v+181)/(l?202:326)):Je(v/m),y=310*ne(t*9e-4+1,e*53e-5-i)+119*ne(t*.0018,e*.0019+i),x=Math.abs(t+y)-701,_=X((e-n+864)/2150),T=Math.abs(t+.68*y+238*s)-609-_*(973+.42*Math.max(0,e-3890)),A=Rt(x,T,_),C=v+(h-g-v)*X((e-n)/1286),M=l?1-X((C-236)/856):a?1-X((C+521)/394)*X((1540-C)/854):1,b=Math.max(A/1560,-e/965);i===3&&(b*=.32+.68*X((n+875-e)/1800));let R=r*X(b)*M*(1-.57*_-.21*X((e-5250)/2320)),L=t*72e-5+ne(t*94e-5+2,e*.00113+i)*.33+3.74*i,D=e*57e-5+ne(e*.00132-3,t*.00106)*.24,z=ne(L,D),F=1-Math.abs(ne(L*.65+D*1.97,D*.93-L*1.67)),k=1-Math.abs(ne(D*4.61+L*1.12,L*3.23-D*2.16)),q=1-Math.abs(ne(L*6.12+D*5.48,D*7.91-L*6.28)),N=R*(1260-715*z+F*(438+341*k+101*q)+36*o),J=o*12.5+7.1*ne(t*.0021,e*.002+i),tt=1-X((e-n-93)/2875),lt=(8.7*o+21*ne(.0016*e,i-t*.0013))*X((e-n+320)/1031),mt=X((Math.abs(t)-1090)/1120)*_,Et=F*(k+.4)*mt*(c?105:272)*M,kt=p*(c?152:117),Y=(c?92:22)*X((e-n-457+y)/(2039+i*113));return N+J*tt+lt+Et-kt-Y}function tu(i,t,e){un||Ip();let n=i.theme,s=Rp[n],r=-i.lz.z,o=i.exit.y,a=17.91*n,l=t*.0147+e*.0064+a,c=e*.0113-t*.0079-a,h=ne(l*.41,c*.41),u=ne((l+c*.8)*2.9,(c-l*.66)*2.9),f=ne((l-c*.36)*9,(c+l*.25)*9),d=Math.abs(t),g=ne(e*.0068+a,t*.0041),v=X(d/520)*64,m=1-.48*X((d-135)/243),p=t+18*ne(c*.73,l*.77)+m*(3.8*u+.73*f)+v*ne(c*.18,l*.23),y=e+31*ne(c*.39+3,l*.45)+7*ne(l-.5,c*.84)+1.52*f+v*ne(l*.22,c*.15),x=s[4],_=Lp(n,p,y,r,x,s[5],h),S=_-i.site.drop;if(e<5200&&d<4200){let R=s[3]-y+145*Math.sin(p*.006+a)+91*g,L=1-X((d-280)/940);if(n===2||n===5||n===3){let bt=n===2?p:-p,wt=Je((e-(n===2?763:1090))/945),it=n===3?190:97;L*=1-X((bt+69*h-it)/(n===3?242:156))*Math.min(1,wt*2.65)}let D=-387-.37*e+118*h+56*g+24*u;S=cs(S,Rt(S-40,D,L*X((R+481)/559)),24);let z=n===4?1.16:n===0?.65:n===7?.32:n===6?.27:0,F=X((d-34)/107)*X((3120-e)/910),k=t*.009+e*.0041+a+.075*h,q=e*.0088-t*.0051-a+.055*g,N=1-Math.abs(Qh(k,q)-.24),J=1-Math.abs(Qh(2.82*k+.43*q,k*.52-2.73*q)+.19),tt=F*(18*N+8*J-16);S=Pp(Ep[n],p+tt,y-.63*tt,S,z);let lt=x*(p*.7+t*.3),mt=43*Math.sin(e*.0056+a)+34*g,Et=n===2||n===5,Ut=(n===4?107:n===6?252:n===1?156:n===3?175:n===7?126:190)+74*h+55*g,Y=(lt-mt)/Math.max(82,Ut),K=Je((e-s[1]-p*.53)/181),pt=Je((e-s[2]+p*.72)/205),Ct=e-s[3]+68*h+112*g+p*x*.52,xt=.355*e+205+42*K+33*pt+19*g-12*h-24*X((2200-o)/650),Ot=Et||n===3?X((lt-59)/139)*X((e-315)/250):0,he=-xt-130*Y*Y-Ot*(Et?1320:1010),P=Je((p*x-125-93*g)/84)*Je((e-s[1])/261),ie=Je((p*x+141+52*h)/116)*Je((e-s[2]-253)/309),Nt=P+ie;S=cs(S,Rt(S-17,-.39*e-136,Math.min(1,Nt*1.65)),11),S=cs(S,Rt(S-34,he,(1-X((Ct+67)/150))*X((e+112)/161)),19);let Pt=X((d-33)/88),gt=Je((p*x-167-85*g+.18*(y-s[1]))/93),jt=Je((p*x+143-57*h-.24*(y-s[2]))/68);S-=Pt*(gt*118+jt*86)*X((e-35)/135)*X((s[3]+216-e)/318);let yt=n===4||n===7,Bt=(yt?3.6:5.5)*u+(yt?1.5:2.4)*f;n===1&&(S+=6.2*Math.sin(.103*S+.0011*p)+2.6*Math.sin(S*.244-.0011*y)),S+=Bt*X((S+i.site.drop-4)/65);let xe=F*X((S+i.site.drop-74)/270),de=xe*(n===1?21:37),I=Je((N-1)/.185),w=Je((J-1)/.085);S+=de*(.33-.59*I-.24*w+.64*h+.27*g);let $=(S+p*.095+y*.051+16*g)*(n===1?.033:.014),Q=$-Math.floor($);S+=xe*(X((Q-.38)/.16)-Q)*(n===1?7:14);let Z=X((5200-e)/500)*X((4200-d)/500);S=Rt(_-i.site.drop,S,Z);let Tt=(1-X((d-20-X(e/1200)*18)/58))*X((e+240)/171)*X((s[3]+258-e)/255),ot=-.357*e-190-8*h+11*g+Bt+24*X((2200-o)/650);S>ot&&(S=Rt(S,ot,Tt))}if(e<355&&d<994){let R=X((d-1.35)/21),L=21*ne(t*.028,a+5)+2.6*ne(t*.165,a)-7,D=.12+R*(L+X((d-31)/300)*(117*ne(t*.004+11,a)-49)),z=Math.max(0,e-D),F=et(z/s[0]),k=1-(1-F)*(1-F),q=X((d-1.35)/5)+X((-e-2)/6),N=26*R*h+28*X((-e-2)/118)*g+3*R*u+105*X((-e-3)/340)+Math.min(1,q)*(.62*f+.27*ne(.77*t,a+e*.81)),J=ne(.48*t-.14*e,a+e*.19),tt=(9*u+4*f+1.6*J+1.1*ne(t*1.31,e*.32))*k,lt=N+tt-(245+22*h+31*g)*k,mt=1-X((d-62)/204),Et=1-X((d-240)/675),kt=(1-X((z-s[0]*.81)/115))*X((e+990)/626);S=Rt(S,cs(S,lt,5),Et*kt),S=Rt(S,lt,mt*(1-X((z-2)/18))*X((e+298)/250))}if(e>0&&e<495&&d<230){let R=Cp(n,t,e,S,a,u,f);S=Rt(S,R,X(e/24)*X((495-e)/52)*X((230-d)/44))}let T=X((Math.abs(t-i.lz.x)-221)/219),A=1-X((Math.abs(e-r)-253)/642),C=(1-T)*A,M=X((Math.abs(t-i.lz.x)+Math.abs(e-r)*.51-178)/425),b=(3.1*h+1.2*u)*M;return o+Rt(S,b-i.site.drop,C)}var eu=[["\uBCA8\uB8E8\uC544 \uCCA8\uBD09","\uC11C\uC54C\uD504\uC2A4",2700,1260,62,2993,1389,.35,.76],["\uCF54\uD37C \uBA54\uC0AC","\uBBF8\uAD6D \uB0A8\uC11C\uBD80",2250,1190,13,2787,1021,-.52,.45],["\uC194\uBE44\uD06C \uD53C\uC624\uB974","\uB178\uB974\uC6E8\uC774 \uC11C\uD574\uC548",1402,1390,3,3384,0,.59,.63],["\uC2DC\uD2F0 \uD06C\uB808\uC2A4\uD2B8","\uBD81\uBBF8 \uC11C\uBD80",2180,1300,-68,3083,862,-.38,.24],["\uB8E8\uB9C8 \uC124\uBD09","\uB3D9\uD788\uB9D0\uB77C\uC57C",3210,1460,68,3512,1717,.15,.38],["\uCF54\uB784 \uD5E4\uB4DC","\uD638\uC8FC \uB0A8\uB3D9\uBD80",1288,1280,-2,3092,0,-.62,.82],["\uC544\uCE74\uB124 \uB2A5\uC120","\uC77C\uBCF8 \uC911\uBD80",2450,1210,-27,2825,1214,.48,.27],["\uB178\uB974\uB2EC \uBE59\uBCBD","\uBD81\uADF9\uAD8C",2390,1410,12,3411,963,-.59,.62]],gn=eu.map(([i,t,e,n],s)=>({name:i,origin:t,theme:s,altitude:e,drop:n})),hs=class{constructor(t=0){this.theme=Number.isInteger(t)&&gn[t]?t:0,this.site=gn[this.theme];let[,,e,n,s,r,o,a,l]=eu[this.theme];this.exit={x:0,y:e,z:0,yaw:0},this.lz={x:s,y:e-n,z:-r,r:this.theme===3?90:110},this.water=o,this.drift=a,this.tail=l}ground(t,e){return tu(this,t,-e)}height(t,e){return Math.max(this.water,this.ground(t,e))}wet(t,e){return this.ground(t,e)<this.water}wind(t,e,n,s,r={}){let o=t*.0027-n*.0031+e*.0039+s*.14+this.theme*41,a=.22*Math.sin(o),c=(.16+.84*X((e-this.lz.y)/82))*(.3+.7*X(-n/155));return r.x=c*(this.drift+a),r.y=c*(.065*Math.sin(o*2.17-.006*n)+.07*Math.cos(o*.73)),r.z=c*(-this.tail+a-.1*Math.cos(.18*s+n*.0017)),r}};var su="wing.dive.pilot.v2",ru="wing.dive.log.v2";function ou(i,t){try{return JSON.parse(localStorage.getItem(i)||"null")??t}catch{return t}}function au(i,t){try{localStorage.setItem(i,JSON.stringify(t))}catch{}}var nu={site:0,kit:0,first:!1,assist:!0,autoDeploy:!0,motion:!0,sound:!0,music:!1,hud:!0,fps:!1,sensitivity:1,reverse:!1};function lu(){let i=ou(su,{}),t={...nu};for(let e in nu)typeof i[e]==typeof t[e]&&typeof t[e]=="boolean"&&(t[e]=i[e]);return Number.isInteger(i.site)&&i.site>=0&&i.site<gn.length&&(t.site=i.site),Number.isInteger(i.kit)&&i.kit>=0&&i.kit<Ze.length&&(t.kit=i.kit),[.65,1,1.35].includes(i.sensitivity)&&(t.sensitivity=i.sensitivity),t}var cu=i=>au(su,i);function hu(){let i=ou(ru,{});return typeof i=="object"&&!Array.isArray(i)?i:{}}function Ul(i,t=hu()){let e=t[i]||{},n={jumps:0,landings:0,precision:null,distance:0,peak:0,duration:0,near:0};for(let s in n)!Number.isFinite(e[s])||e[s]<0||(s==="jumps"||s==="landings")&&!Number.isSafeInteger(e[s])||(n[s]=e[s]);return n}function uu(i,t){let e=hu(),n=Ul(i,e);n.jumps++;let s=!1;return t.landing&&(n.landings++,(n.precision==null||n.precision>t.landing.error)&&(n.precision=t.landing.error,s=!0),n.distance=Math.max(n.distance,t.distance),n.duration=Math.max(n.duration,t.airTime),Number.isFinite(t.nearDistance)&&(n.near=Math.max(n.near,t.nearDistance)),n.peak=Math.max(n.peak,t.maxSpeed)),e[i]=n,au(ru,e),{data:n,improved:s}}var tr=["x","y","z","vx","vy","vz","v","vertical","horizontal","glide","pitch","yaw","bank","path","airPath","phaseTime","time","clearance","terrainDistance","terrainSide","g","tuck","flare","rollRate","opening","aoa","airTime","distance","heightLoss","maxSpeed","minClearance","brake","slip","separation"],iu=["ready","exit","flight","opening","canopy","landed","crashed"],Gn=tr.length+5,Dl=8192,io=class{constructor(){this.times=new Float64Array(Dl),this.data=new Float32Array(Gn*Dl),this.reset()}reset(){this.length=0,this.duration=0,this.next=0,this.gap=1/60,this.track=[],this.trackTime=0,this.last=null,this.impact=null}compact(){let{data:t,times:e}=this,n=1;for(let s=1;s<this.length;s++){let r=s*Gn;s%2&&s<this.length-1&&t[r]===t[r-Gn]&&t[r]===t[r+Gn]||(t.copyWithin(n*Gn,r,r+Gn),e[n++]=e[s])}this.length=n,this.gap*=2}push(t,e=!1){let n=t.phase==="landed"||t.phase==="crashed",s=t.time+(n?t.phaseTime:0);if(s<this.duration||!Number.isFinite(s))return;let r=this.last!==t.phase;if(!r&&!e&&s+1e-8<this.next)return;this.length&&s===this.duration&&(this.length--,this.track.length&&this.track[this.track.length-1].time===t.time&&!n&&this.track.pop()),this.length===Dl&&this.compact(),this.last=t.phase,t.impact&&(this.impact=t.impact);let o=this.data;this.times[this.length]=this.duration=s;let a=this.length++*Gn;o[a]=iu.indexOf(t.phase),o[a+1]=t.stalled?1:0,o[a+2]=t.wind.x,o[a+3]=t.wind.y,o[a+4]=t.wind.z;for(let l=0;l<tr.length;l++){let c=t[tr[l]];o[a+l+5]=Number.isFinite(c)?c:0}this.next=(r||s>this.next+this.gap?s:this.next)+this.gap,(s>=this.trackTime||e||r)&&(this.track.push({x:t.x,y:t.y,z:t.z,time:t.time}),this.trackTime=s+.45)}sample(t,e={}){if(!this.length)return null;let{data:n,times:s}=this;t=et(t,s[0],this.duration);let r=0,o=this.length-1;for(;r+1<o;){let u=r+o>>1;s[u]>t?o=u:r=u}t>=s[o]&&(r=o);let a=r*Gn,l=o*Gn,c=r===o?0:(t-s[r])/(s[o]-s[r]);e.phase=iu[n[a]],e.stalled=!!n[a+1],e.impact=e.phase==="crashed"?this.impact:null;let h=e.wind||(e.wind={});h.x=Rt(n[a+2],n[l+2],c),h.y=Rt(n[a+3],n[l+3],c),h.z=Rt(n[a+4],n[l+4],c);for(let u=0;u<tr.length;u++){let f=tr[u];e[f]=f==="phaseTime"&&n[a]!==n[l]?n[a+u+5]+t-s[r]:Rt(n[a+u+5],n[l+u+5],c)}return e}},us=class{constructor(t=240){this.work=new Float32Array(t),this.times=new Float64Array(t),this.sortable=new Float64Array(t),this.reset()}reset(){this.last=null,this.index=0,this.count=0,this.frames=0}sample(t,e=0){!Number.isFinite(t)||this.last!==null&&t<=this.last||(this.last!==null&&(this.work[this.index]=Number.isFinite(e)&&e>0?e:0,this.times[this.index]=t-this.last,this.index=(this.index+1)%this.work.length,this.count=Math.min(this.count+1,this.times.length)),this.last=t,this.frames++)}summary(){if(!this.count)return{hz:0,p95:0,cpu:0,long:0,count:0};let t=0,e=0,n=0;for(let r=0;r<this.count;r++)t+=this.times[r],e+=this.work[r],n+=this.times[r]>25+1e-7?1:0,this.sortable[r]=this.times[r];let s=this.sortable.subarray(0,this.count).sort();return{hz:1e3*this.count/t,p95:s[Math.ceil(this.count*.95)-1],cpu:e/this.count,long:n,count:this.count}}};var li=1200,nr=8e3,er=li+nr,Dp=17,Fl=1e-7;function Up(i,t){let e=.32*Math.sin(t*Math.PI/2),n=X((t-1.8)/.3),s=X((3.4-t)/.4);i.update(_e,e,-.76*(1-n)+.75*n*s)}var so=class{constructor(t,e){this.world=t,this.options={...e},this.clock=new us(4096),this.rows=[]}start(){let t=new Di(this.world,this.options);return this.flight=t,t.start(),t.update(Dp),t.popEvents(),this.first=this.rows.length===0,this.startTime=null,this.previous=null,this.elapsedMs=0,this.steps=0,this.delivered=0,this.complete=!1,this.clock.reset(),t}tick(t,e){if(this.complete)return!0;if(!Number.isFinite(t))return!1;this.startTime??(this.startTime=t);let n=t-this.startTime;if(Math.abs(n-li)<Fl&&(n=li),Math.abs(n-er)<Fl&&(n=er),this.previous!==null&&n<=this.elapsedMs)return!1;this.elapsedMs=Math.min(er,n);let s=Math.floor((this.elapsedMs+Fl)/(1e3*_e));for(;this.steps<s;this.steps++)Up(this.flight,this.steps*_e);this.flight.popEvents();let r=this.previous!==null&&e>this.previous;if(this.previous=e,r&&n>=li&&n<=er&&(this.clock.sample(t),n>li&&this.delivered++),n<er)return!1;let o=this.delivered*1e3/nr;return this.rows.push({...this.clock.summary(),first:this.first,hz:o}),this.complete=!0,!0}};/**
 * @license
 * Copyright 2010-2025 Three.js Authors
 * SPDX-License-Identifier: MIT
 */var Ru=0,hc=1,Iu=2;var uc=1,Pu=2,Dn=3,$n=0,Ge=1,Ke=2,Qn=0,Oi=1,fc=2,dc=3,pc=4,Lu=5,xi=100,Du=101,Uu=102,Fu=103,Nu=104,zu=200,ku=201,Ou=202,Bu=203,To=204,Eo=205,Vu=206,Hu=207,Gu=208,Wu=209,Xu=210,qu=211,Yu=212,Zu=213,Ju=214,jo=0,Qo=1,ta=2,Bi=3,ea=4,na=5,ia=6,sa=7,mc=0,$u=1,Ku=2,ti=0,ju=1,Qu=2,tf=3,ef=4,nf=5,sf=6,rf=7;var gc=300,Wi=301,Xi=302,ra=303,oa=304,Ar=306,Ts=1e3,gi=1001,Ao=1002,$e=1003,of=1004;var Cr=1005;var He=1006,aa=1007;var Un=1008,vc=1008,mn=1009,xc=1010,yc=1011,Ls=1012,la=1013,bi=1014,Fn=1015,Ds=1016,ca=1017,ha=1018,Us=1020,_c=35902,Mc=35899,bc=1021,Sc=1022,je=1023,Es=1026,Fs=1027,wc=1028,ua=1029,Tc=1030,fa=1031;var da=1033,Rr=33776,Ir=33777,Pr=33778,Lr=33779,pa=35840,ma=35841,ga=35842,va=35843,xa=36196,ya=37492,_a=37496,Ma=37808,ba=37809,Sa=37810,wa=37811,Ta=37812,Ea=37813,Aa=37814,Ca=37815,Ra=37816,Ia=37817,Pa=37818,La=37819,Da=37820,Ua=37821,Fa=36492,Na=36494,za=36495,ka=36283,Oa=36284,Ba=36285,Va=36286;var ar=2300,Co=2301,wo=2302,rc=2400,oc=2401,ac=2402;var af=3200,lf=3201;var cf=0,hf=1,ei="",sn="srgb",Vi="srgb-linear",lr="linear",se="srgb";var ki=7680;var lc=519,uf=512,ff=513,df=514,Ec=515,pf=516,mf=517,gf=518,vf=519,Ro=35044,Dr=35048;var Ac="300 es",_n=2e3,cr=2001;var Kn=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[t]===void 0&&(n[t]=[]),n[t].indexOf(e)===-1&&n[t].push(e)}hasEventListener(t,e){let n=this._listeners;return n===void 0?!1:n[t]!==void 0&&n[t].indexOf(e)!==-1}removeEventListener(t,e){let n=this._listeners;if(n===void 0)return;let s=n[t];if(s!==void 0){let r=s.indexOf(e);r!==-1&&s.splice(r,1)}}dispatchEvent(t){let e=this._listeners;if(e===void 0)return;let n=e[t.type];if(n!==void 0){t.target=this;let s=n.slice(0);for(let r=0,o=s.length;r<o;r++)s[r].call(this,t);t.target=null}}},Ue=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];var Nl=Math.PI/180,Io=180/Math.PI;function vi(){let i=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(Ue[i&255]+Ue[i>>8&255]+Ue[i>>16&255]+Ue[i>>24&255]+"-"+Ue[t&255]+Ue[t>>8&255]+"-"+Ue[t>>16&15|64]+Ue[t>>24&255]+"-"+Ue[e&63|128]+Ue[e>>8&255]+"-"+Ue[e>>16&255]+Ue[e>>24&255]+Ue[n&255]+Ue[n>>8&255]+Ue[n>>16&255]+Ue[n>>24&255]).toLowerCase()}function Yt(i,t,e){return Math.max(t,Math.min(e,i))}function Fp(i,t){return(i%t+t)%t}function zl(i,t,e){return(1-e)*i+e*t}function In(i,t){switch(t.constructor){case Float32Array:return i;case Uint32Array:return i/4294967295;case Uint16Array:return i/65535;case Uint8Array:return i/255;case Int32Array:return Math.max(i/2147483647,-1);case Int16Array:return Math.max(i/32767,-1);case Int8Array:return Math.max(i/127,-1);default:throw new Error("Invalid component type.")}}function oe(i,t){switch(t.constructor){case Float32Array:return i;case Uint32Array:return Math.round(i*4294967295);case Uint16Array:return Math.round(i*65535);case Uint8Array:return Math.round(i*255);case Int32Array:return Math.round(i*2147483647);case Int16Array:return Math.round(i*32767);case Int8Array:return Math.round(i*127);default:throw new Error("Invalid component type.")}}var qt=class i{constructor(t=0,e=0){i.prototype.isVector2=!0,this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,n=this.y,s=t.elements;return this.x=s[0]*e+s[3]*n+s[6],this.y=s[1]*e+s[4]*n+s[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=Yt(this.x,t.x,e.x),this.y=Yt(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=Yt(this.x,t,e),this.y=Yt(this.y,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Yt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(Yt(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y;return e*e+n*n}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){let n=Math.cos(e),s=Math.sin(e),r=this.x-t.x,o=this.y-t.y;return this.x=r*n-o*s+t.x,this.y=r*s+o*n+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},bn=class{constructor(t=0,e=0,n=0,s=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=n,this._w=s}static slerpFlat(t,e,n,s,r,o,a){let l=n[s+0],c=n[s+1],h=n[s+2],u=n[s+3],f=r[o+0],d=r[o+1],g=r[o+2],v=r[o+3];if(a===0){t[e+0]=l,t[e+1]=c,t[e+2]=h,t[e+3]=u;return}if(a===1){t[e+0]=f,t[e+1]=d,t[e+2]=g,t[e+3]=v;return}if(u!==v||l!==f||c!==d||h!==g){let m=1-a,p=l*f+c*d+h*g+u*v,y=p>=0?1:-1,x=1-p*p;if(x>Number.EPSILON){let S=Math.sqrt(x),T=Math.atan2(S,p*y);m=Math.sin(m*T)/S,a=Math.sin(a*T)/S}let _=a*y;if(l=l*m+f*_,c=c*m+d*_,h=h*m+g*_,u=u*m+v*_,m===1-a){let S=1/Math.sqrt(l*l+c*c+h*h+u*u);l*=S,c*=S,h*=S,u*=S}}t[e]=l,t[e+1]=c,t[e+2]=h,t[e+3]=u}static multiplyQuaternionsFlat(t,e,n,s,r,o){let a=n[s],l=n[s+1],c=n[s+2],h=n[s+3],u=r[o],f=r[o+1],d=r[o+2],g=r[o+3];return t[e]=a*g+h*u+l*d-c*f,t[e+1]=l*g+h*f+c*u-a*d,t[e+2]=c*g+h*d+a*f-l*u,t[e+3]=h*g-a*u-l*f-c*d,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,n,s){return this._x=t,this._y=e,this._z=n,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let n=t._x,s=t._y,r=t._z,o=t._order,a=Math.cos,l=Math.sin,c=a(n/2),h=a(s/2),u=a(r/2),f=l(n/2),d=l(s/2),g=l(r/2);switch(o){case"XYZ":this._x=f*h*u+c*d*g,this._y=c*d*u-f*h*g,this._z=c*h*g+f*d*u,this._w=c*h*u-f*d*g;break;case"YXZ":this._x=f*h*u+c*d*g,this._y=c*d*u-f*h*g,this._z=c*h*g-f*d*u,this._w=c*h*u+f*d*g;break;case"ZXY":this._x=f*h*u-c*d*g,this._y=c*d*u+f*h*g,this._z=c*h*g+f*d*u,this._w=c*h*u-f*d*g;break;case"ZYX":this._x=f*h*u-c*d*g,this._y=c*d*u+f*h*g,this._z=c*h*g-f*d*u,this._w=c*h*u+f*d*g;break;case"YZX":this._x=f*h*u+c*d*g,this._y=c*d*u+f*h*g,this._z=c*h*g-f*d*u,this._w=c*h*u-f*d*g;break;case"XZY":this._x=f*h*u-c*d*g,this._y=c*d*u-f*h*g,this._z=c*h*g+f*d*u,this._w=c*h*u+f*d*g;break;default:console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: "+o)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let n=e/2,s=Math.sin(n);return this._x=t.x*s,this._y=t.y*s,this._z=t.z*s,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,n=e[0],s=e[4],r=e[8],o=e[1],a=e[5],l=e[9],c=e[2],h=e[6],u=e[10],f=n+a+u;if(f>0){let d=.5/Math.sqrt(f+1);this._w=.25/d,this._x=(h-l)*d,this._y=(r-c)*d,this._z=(o-s)*d}else if(n>a&&n>u){let d=2*Math.sqrt(1+n-a-u);this._w=(h-l)/d,this._x=.25*d,this._y=(s+o)/d,this._z=(r+c)/d}else if(a>u){let d=2*Math.sqrt(1+a-n-u);this._w=(r-c)/d,this._x=(s+o)/d,this._y=.25*d,this._z=(l+h)/d}else{let d=2*Math.sqrt(1+u-n-a);this._w=(o-s)/d,this._x=(r+c)/d,this._y=(l+h)/d,this._z=.25*d}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let n=t.dot(e)+1;return n<1e-8?(n=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=n):(this._x=0,this._y=-t.z,this._z=t.y,this._w=n)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=n),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(Yt(this.dot(t),-1,1)))}rotateTowards(t,e){let n=this.angleTo(t);if(n===0)return this;let s=Math.min(1,e/n);return this.slerp(t,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let n=t._x,s=t._y,r=t._z,o=t._w,a=e._x,l=e._y,c=e._z,h=e._w;return this._x=n*h+o*a+s*c-r*l,this._y=s*h+o*l+r*a-n*c,this._z=r*h+o*c+n*l-s*a,this._w=o*h-n*a-s*l-r*c,this._onChangeCallback(),this}slerp(t,e){if(e===0)return this;if(e===1)return this.copy(t);let n=this._x,s=this._y,r=this._z,o=this._w,a=o*t._w+n*t._x+s*t._y+r*t._z;if(a<0?(this._w=-t._w,this._x=-t._x,this._y=-t._y,this._z=-t._z,a=-a):this.copy(t),a>=1)return this._w=o,this._x=n,this._y=s,this._z=r,this;let l=1-a*a;if(l<=Number.EPSILON){let d=1-e;return this._w=d*o+e*this._w,this._x=d*n+e*this._x,this._y=d*s+e*this._y,this._z=d*r+e*this._z,this.normalize(),this}let c=Math.sqrt(l),h=Math.atan2(c,a),u=Math.sin((1-e)*h)/c,f=Math.sin(e*h)/c;return this._w=o*u+this._w*f,this._x=n*u+this._x*f,this._y=s*u+this._y*f,this._z=r*u+this._z*f,this._onChangeCallback(),this}slerpQuaternions(t,e,n){return this.copy(t).slerp(e,n)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),n=Math.random(),s=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(s*Math.sin(t),s*Math.cos(t),r*Math.sin(e),r*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},V=class i{constructor(t=0,e=0,n=0){i.prototype.isVector3=!0,this.x=t,this.y=e,this.z=n}set(t,e,n){return n===void 0&&(n=this.z),this.x=t,this.y=e,this.z=n,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(fu.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(fu.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,n=this.y,s=this.z,r=t.elements;return this.x=r[0]*e+r[3]*n+r[6]*s,this.y=r[1]*e+r[4]*n+r[7]*s,this.z=r[2]*e+r[5]*n+r[8]*s,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,n=this.y,s=this.z,r=t.elements,o=1/(r[3]*e+r[7]*n+r[11]*s+r[15]);return this.x=(r[0]*e+r[4]*n+r[8]*s+r[12])*o,this.y=(r[1]*e+r[5]*n+r[9]*s+r[13])*o,this.z=(r[2]*e+r[6]*n+r[10]*s+r[14])*o,this}applyQuaternion(t){let e=this.x,n=this.y,s=this.z,r=t.x,o=t.y,a=t.z,l=t.w,c=2*(o*s-a*n),h=2*(a*e-r*s),u=2*(r*n-o*e);return this.x=e+l*c+o*u-a*h,this.y=n+l*h+a*c-r*u,this.z=s+l*u+r*h-o*c,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,n=this.y,s=this.z,r=t.elements;return this.x=r[0]*e+r[4]*n+r[8]*s,this.y=r[1]*e+r[5]*n+r[9]*s,this.z=r[2]*e+r[6]*n+r[10]*s,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=Yt(this.x,t.x,e.x),this.y=Yt(this.y,t.y,e.y),this.z=Yt(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=Yt(this.x,t,e),this.y=Yt(this.y,t,e),this.z=Yt(this.z,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Yt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let n=t.x,s=t.y,r=t.z,o=e.x,a=e.y,l=e.z;return this.x=s*l-r*a,this.y=r*o-n*l,this.z=n*a-s*o,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let n=t.dot(this)/e;return this.copy(t).multiplyScalar(n)}projectOnPlane(t){return kl.copy(this).projectOnVector(t),this.sub(kl)}reflect(t){return this.sub(kl.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(Yt(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y,s=this.z-t.z;return e*e+n*n+s*s}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,n){let s=Math.sin(e)*t;return this.x=s*Math.sin(n),this.y=Math.cos(e)*t,this.z=s*Math.cos(n),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,n){return this.x=t*Math.sin(e),this.y=n,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),n=this.setFromMatrixColumn(t,1).length(),s=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=n,this.z=s,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,n=Math.sqrt(1-e*e);return this.x=n*Math.cos(t),this.y=e,this.z=n*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},kl=new V,fu=new bn,Ht=class i{constructor(t,e,n,s,r,o,a,l,c){i.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,n,s,r,o,a,l,c)}set(t,e,n,s,r,o,a,l,c){let h=this.elements;return h[0]=t,h[1]=s,h[2]=a,h[3]=e,h[4]=r,h[5]=l,h[6]=n,h[7]=o,h[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],this}extractBasis(t,e,n){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,s=e.elements,r=this.elements,o=n[0],a=n[3],l=n[6],c=n[1],h=n[4],u=n[7],f=n[2],d=n[5],g=n[8],v=s[0],m=s[3],p=s[6],y=s[1],x=s[4],_=s[7],S=s[2],T=s[5],A=s[8];return r[0]=o*v+a*y+l*S,r[3]=o*m+a*x+l*T,r[6]=o*p+a*_+l*A,r[1]=c*v+h*y+u*S,r[4]=c*m+h*x+u*T,r[7]=c*p+h*_+u*A,r[2]=f*v+d*y+g*S,r[5]=f*m+d*x+g*T,r[8]=f*p+d*_+g*A,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[1],s=t[2],r=t[3],o=t[4],a=t[5],l=t[6],c=t[7],h=t[8];return e*o*h-e*a*c-n*r*h+n*a*l+s*r*c-s*o*l}invert(){let t=this.elements,e=t[0],n=t[1],s=t[2],r=t[3],o=t[4],a=t[5],l=t[6],c=t[7],h=t[8],u=h*o-a*c,f=a*l-h*r,d=c*r-o*l,g=e*u+n*f+s*d;if(g===0)return this.set(0,0,0,0,0,0,0,0,0);let v=1/g;return t[0]=u*v,t[1]=(s*c-h*n)*v,t[2]=(a*n-s*o)*v,t[3]=f*v,t[4]=(h*e-s*l)*v,t[5]=(s*r-a*e)*v,t[6]=d*v,t[7]=(n*l-c*e)*v,t[8]=(o*e-n*r)*v,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,n,s,r,o,a){let l=Math.cos(r),c=Math.sin(r);return this.set(n*l,n*c,-n*(l*o+c*a)+o+t,-s*c,s*l,-s*(-c*o+l*a)+a+e,0,0,1),this}scale(t,e){return this.premultiply(Ol.makeScale(t,e)),this}rotate(t){return this.premultiply(Ol.makeRotation(-t)),this}translate(t,e){return this.premultiply(Ol.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,n,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,n=t.elements;for(let s=0;s<9;s++)if(e[s]!==n[s])return!1;return!0}fromArray(t,e=0){for(let n=0;n<9;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t}clone(){return new this.constructor().fromArray(this.elements)}},Ol=new Ht;function Cc(i){for(let t=i.length-1;t>=0;--t)if(i[t]>=65535)return!0;return!1}function hr(i){return document.createElementNS("http://www.w3.org/1999/xhtml",i)}function xf(){let i=hr("canvas");return i.style.display="block",i}var du={};function As(i){i in du||(du[i]=!0,console.warn(i))}function yf(i,t,e){return new Promise(function(n,s){function r(){switch(i.clientWaitSync(t,i.SYNC_FLUSH_COMMANDS_BIT,0)){case i.WAIT_FAILED:s();break;case i.TIMEOUT_EXPIRED:setTimeout(r,e);break;default:n()}}setTimeout(r,e)})}var pu=new Ht().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),mu=new Ht().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function Np(){let i={enabled:!0,workingColorSpace:Vi,spaces:{},convert:function(s,r,o){return this.enabled===!1||r===o||!r||!o||(this.spaces[r].transfer===se&&(s.r=Jn(s.r),s.g=Jn(s.g),s.b=Jn(s.b)),this.spaces[r].primaries!==this.spaces[o].primaries&&(s.applyMatrix3(this.spaces[r].toXYZ),s.applyMatrix3(this.spaces[o].fromXYZ)),this.spaces[o].transfer===se&&(s.r=ws(s.r),s.g=ws(s.g),s.b=ws(s.b))),s},workingToColorSpace:function(s,r){return this.convert(s,this.workingColorSpace,r)},colorSpaceToWorking:function(s,r){return this.convert(s,r,this.workingColorSpace)},getPrimaries:function(s){return this.spaces[s].primaries},getTransfer:function(s){return s===ei?lr:this.spaces[s].transfer},getToneMappingMode:function(s){return this.spaces[s].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(s,r=this.workingColorSpace){return s.fromArray(this.spaces[r].luminanceCoefficients)},define:function(s){Object.assign(this.spaces,s)},_getMatrix:function(s,r,o){return s.copy(this.spaces[r].toXYZ).multiply(this.spaces[o].fromXYZ)},_getDrawingBufferColorSpace:function(s){return this.spaces[s].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(s=this.workingColorSpace){return this.spaces[s].workingColorSpaceConfig.unpackColorSpace},fromWorkingColorSpace:function(s,r){return As("THREE.ColorManagement: .fromWorkingColorSpace() has been renamed to .workingToColorSpace()."),i.workingToColorSpace(s,r)},toWorkingColorSpace:function(s,r){return As("THREE.ColorManagement: .toWorkingColorSpace() has been renamed to .colorSpaceToWorking()."),i.colorSpaceToWorking(s,r)}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],n=[.3127,.329];return i.define({[Vi]:{primaries:t,whitePoint:n,transfer:lr,toXYZ:pu,fromXYZ:mu,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:sn},outputColorSpaceConfig:{drawingBufferColorSpace:sn}},[sn]:{primaries:t,whitePoint:n,transfer:se,toXYZ:pu,fromXYZ:mu,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:sn}}}),i}var $t=Np();function Jn(i){return i<.04045?i*.0773993808:Math.pow(i*.9478672986+.0521327014,2.4)}function ws(i){return i<.0031308?i*12.92:1.055*Math.pow(i,.41666)-.055}var fs,Po=class{static getDataURL(t,e="image/png"){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let n;if(t instanceof HTMLCanvasElement)n=t;else{fs===void 0&&(fs=hr("canvas")),fs.width=t.width,fs.height=t.height;let s=fs.getContext("2d");t instanceof ImageData?s.putImageData(t,0,0):s.drawImage(t,0,0,t.width,t.height),n=fs}return n.toDataURL(e)}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){let e=hr("canvas");e.width=t.width,e.height=t.height;let n=e.getContext("2d");n.drawImage(t,0,0,t.width,t.height);let s=n.getImageData(0,0,t.width,t.height),r=s.data;for(let o=0;o<r.length;o++)r[o]=Jn(r[o]/255)*255;return n.putImageData(s,0,0),e}else if(t.data){let e=t.data.slice(0);for(let n=0;n<e.length;n++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[n]=Math.floor(Jn(e[n]/255)*255):e[n]=Jn(e[n]);return{data:e,width:t.width,height:t.height}}else return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}},zp=0,Cs=class{constructor(t=null){this.isSource=!0,Object.defineProperty(this,"id",{value:zp++}),this.uuid=vi(),this.data=t,this.dataReady=!0,this.version=0}getSize(t){let e=this.data;return typeof HTMLVideoElement<"u"&&e instanceof HTMLVideoElement?t.set(e.videoWidth,e.videoHeight,0):e instanceof VideoFrame?t.set(e.displayHeight,e.displayWidth,0):e!==null?t.set(e.width,e.height,e.depth||0):t.set(0,0,0),t}set needsUpdate(t){t===!0&&this.version++}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];let n={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let o=0,a=s.length;o<a;o++)s[o].isDataTexture?r.push(Bl(s[o].image)):r.push(Bl(s[o]))}else r=Bl(s);n.url=r}return e||(t.images[this.uuid]=n),n}};function Bl(i){return typeof HTMLImageElement<"u"&&i instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&i instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&i instanceof ImageBitmap?Po.getDataURL(i):i.data?{data:Array.from(i.data),width:i.width,height:i.height,type:i.data.constructor.name}:(console.warn("THREE.Texture: Unable to serialize Texture."),{})}var kp=0,Vl=new V,ze=class i extends Kn{constructor(t=i.DEFAULT_IMAGE,e=i.DEFAULT_MAPPING,n=gi,s=gi,r=He,o=Un,a=je,l=mn,c=i.DEFAULT_ANISOTROPY,h=ei){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:kp++}),this.uuid=vi(),this.name="",this.source=new Cs(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=n,this.wrapT=s,this.magFilter=r,this.minFilter=o,this.anisotropy=c,this.format=a,this.internalFormat=null,this.type=l,this.offset=new qt(0,0),this.repeat=new qt(1,1),this.center=new qt(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Ht,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0}get width(){return this.source.getSize(Vl).x}get height(){return this.source.getSize(Vl).y}get depth(){return this.source.getSize(Vl).z}get image(){return this.source.data}set image(t=null){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.renderTarget=t.renderTarget,this.isRenderTargetTexture=t.isRenderTargetTexture,this.isArrayTexture=t.isArrayTexture,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}setValues(t){for(let e in t){let n=t[e];if(n===void 0){console.warn(`THREE.Texture.setValues(): parameter '${e}' has value of undefined.`);continue}let s=this[e];if(s===void 0){console.warn(`THREE.Texture.setValues(): property '${e}' does not exist.`);continue}s&&n&&s.isVector2&&n.isVector2||s&&n&&s.isVector3&&n.isVector3||s&&n&&s.isMatrix3&&n.isMatrix3?s.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),e||(t.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==gc)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case Ts:t.x=t.x-Math.floor(t.x);break;case gi:t.x=t.x<0?0:1;break;case Ao:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case Ts:t.y=t.y-Math.floor(t.y);break;case gi:t.y=t.y<0?0:1;break;case Ao:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};ze.DEFAULT_IMAGE=null;ze.DEFAULT_MAPPING=gc;ze.DEFAULT_ANISOTROPY=1;var Zt=class i{constructor(t=0,e=0,n=0,s=1){i.prototype.isVector4=!0,this.x=t,this.y=e,this.z=n,this.w=s}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,n,s){return this.x=t,this.y=e,this.z=n,this.w=s,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){let e=this.x,n=this.y,s=this.z,r=this.w,o=t.elements;return this.x=o[0]*e+o[4]*n+o[8]*s+o[12]*r,this.y=o[1]*e+o[5]*n+o[9]*s+o[13]*r,this.z=o[2]*e+o[6]*n+o[10]*s+o[14]*r,this.w=o[3]*e+o[7]*n+o[11]*s+o[15]*r,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);let e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,n,s,r,l=t.elements,c=l[0],h=l[4],u=l[8],f=l[1],d=l[5],g=l[9],v=l[2],m=l[6],p=l[10];if(Math.abs(h-f)<.01&&Math.abs(u-v)<.01&&Math.abs(g-m)<.01){if(Math.abs(h+f)<.1&&Math.abs(u+v)<.1&&Math.abs(g+m)<.1&&Math.abs(c+d+p-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;let x=(c+1)/2,_=(d+1)/2,S=(p+1)/2,T=(h+f)/4,A=(u+v)/4,C=(g+m)/4;return x>_&&x>S?x<.01?(n=0,s=.707106781,r=.707106781):(n=Math.sqrt(x),s=T/n,r=A/n):_>S?_<.01?(n=.707106781,s=0,r=.707106781):(s=Math.sqrt(_),n=T/s,r=C/s):S<.01?(n=.707106781,s=.707106781,r=0):(r=Math.sqrt(S),n=A/r,s=C/r),this.set(n,s,r,e),this}let y=Math.sqrt((m-g)*(m-g)+(u-v)*(u-v)+(f-h)*(f-h));return Math.abs(y)<.001&&(y=1),this.x=(m-g)/y,this.y=(u-v)/y,this.z=(f-h)/y,this.w=Math.acos((c+d+p-1)/2),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=Yt(this.x,t.x,e.x),this.y=Yt(this.y,t.y,e.y),this.z=Yt(this.z,t.z,e.z),this.w=Yt(this.w,t.w,e.w),this}clampScalar(t,e){return this.x=Yt(this.x,t,e),this.y=Yt(this.y,t,e),this.z=Yt(this.z,t,e),this.w=Yt(this.w,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Yt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this.w=t.w+(e.w-t.w)*n,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},Lo=class extends Kn{constructor(t=1,e=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:He,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1},n),this.isRenderTarget=!0,this.width=t,this.height=e,this.depth=n.depth,this.scissor=new Zt(0,0,t,e),this.scissorTest=!1,this.viewport=new Zt(0,0,t,e);let s={width:t,height:e,depth:n.depth},r=new ze(s);this.textures=[];let o=n.count;for(let a=0;a<o;a++)this.textures[a]=r.clone(),this.textures[a].isRenderTargetTexture=!0,this.textures[a].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview}_setTextureOptions(t={}){let e={minFilter:He,generateMipmaps:!1,flipY:!1,internalFormat:null};t.mapping!==void 0&&(e.mapping=t.mapping),t.wrapS!==void 0&&(e.wrapS=t.wrapS),t.wrapT!==void 0&&(e.wrapT=t.wrapT),t.wrapR!==void 0&&(e.wrapR=t.wrapR),t.magFilter!==void 0&&(e.magFilter=t.magFilter),t.minFilter!==void 0&&(e.minFilter=t.minFilter),t.format!==void 0&&(e.format=t.format),t.type!==void 0&&(e.type=t.type),t.anisotropy!==void 0&&(e.anisotropy=t.anisotropy),t.colorSpace!==void 0&&(e.colorSpace=t.colorSpace),t.flipY!==void 0&&(e.flipY=t.flipY),t.generateMipmaps!==void 0&&(e.generateMipmaps=t.generateMipmaps),t.internalFormat!==void 0&&(e.internalFormat=t.internalFormat);for(let n=0;n<this.textures.length;n++)this.textures[n].setValues(e)}get texture(){return this.textures[0]}set texture(t){this.textures[0]=t}set depthTexture(t){this._depthTexture!==null&&(this._depthTexture.renderTarget=null),t!==null&&(t.renderTarget=this),this._depthTexture=t}get depthTexture(){return this._depthTexture}setSize(t,e,n=1){if(this.width!==t||this.height!==e||this.depth!==n){this.width=t,this.height=e,this.depth=n;for(let s=0,r=this.textures.length;s<r;s++)this.textures[s].image.width=t,this.textures[s].image.height=e,this.textures[s].image.depth=n,this.textures[s].isArrayTexture=this.textures[s].image.depth>1;this.dispose()}this.viewport.set(0,0,t,e),this.scissor.set(0,0,t,e)}clone(){return new this.constructor().copy(this)}copy(t){this.width=t.width,this.height=t.height,this.depth=t.depth,this.scissor.copy(t.scissor),this.scissorTest=t.scissorTest,this.viewport.copy(t.viewport),this.textures.length=0;for(let e=0,n=t.textures.length;e<n;e++){this.textures[e]=t.textures[e].clone(),this.textures[e].isRenderTargetTexture=!0,this.textures[e].renderTarget=this;let s=Object.assign({},t.textures[e].image);this.textures[e].source=new Cs(s)}return this.depthBuffer=t.depthBuffer,this.stencilBuffer=t.stencilBuffer,this.resolveDepthBuffer=t.resolveDepthBuffer,this.resolveStencilBuffer=t.resolveStencilBuffer,t.depthTexture!==null&&(this.depthTexture=t.depthTexture.clone()),this.samples=t.samples,this}dispose(){this.dispatchEvent({type:"dispose"})}},Pn=class extends Lo{constructor(t=1,e=1,n={}){super(t,e,n),this.isWebGLRenderTarget=!0}},ur=class extends ze{constructor(t=null,e=1,n=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:t,width:e,height:n,depth:s},this.magFilter=$e,this.minFilter=$e,this.wrapR=gi,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(t){this.layerUpdates.add(t)}clearLayerUpdates(){this.layerUpdates.clear()}};var Do=class extends ze{constructor(t=null,e=1,n=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:t,width:e,height:n,depth:s},this.magFilter=$e,this.minFilter=$e,this.wrapR=gi,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var yi=class{constructor(t=new V(1/0,1/0,1/0),e=new V(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e+=3)this.expandByPoint(vn.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,n=t.count;e<n;e++)this.expandByPoint(vn.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let n=vn.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(n),this.max.copy(t).add(n),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);let n=t.geometry;if(n!==void 0){let r=n.getAttribute("position");if(e===!0&&r!==void 0&&t.isInstancedMesh!==!0)for(let o=0,a=r.count;o<a;o++)t.isMesh===!0?t.getVertexPosition(o,vn):vn.fromBufferAttribute(r,o),vn.applyMatrix4(t.matrixWorld),this.expandByPoint(vn);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),ro.copy(t.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),ro.copy(n.boundingBox)),ro.applyMatrix4(t.matrixWorld),this.union(ro)}let s=t.children;for(let r=0,o=s.length;r<o;r++)this.expandByObject(s[r],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,vn),vn.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,n;return t.normal.x>0?(e=t.normal.x*this.min.x,n=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,n=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,n+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,n+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,n+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,n+=t.normal.z*this.min.z),e<=-t.constant&&n>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(ir),oo.subVectors(this.max,ir),ds.subVectors(t.a,ir),ps.subVectors(t.b,ir),ms.subVectors(t.c,ir),ci.subVectors(ps,ds),hi.subVectors(ms,ps),Ui.subVectors(ds,ms);let e=[0,-ci.z,ci.y,0,-hi.z,hi.y,0,-Ui.z,Ui.y,ci.z,0,-ci.x,hi.z,0,-hi.x,Ui.z,0,-Ui.x,-ci.y,ci.x,0,-hi.y,hi.x,0,-Ui.y,Ui.x,0];return!Hl(e,ds,ps,ms,oo)||(e=[1,0,0,0,1,0,0,0,1],!Hl(e,ds,ps,ms,oo))?!1:(ao.crossVectors(ci,hi),e=[ao.x,ao.y,ao.z],Hl(e,ds,ps,ms,oo))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,vn).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(vn).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(Wn[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),Wn[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),Wn[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),Wn[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),Wn[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),Wn[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),Wn[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),Wn[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(Wn),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(t){return this.min.fromArray(t.min),this.max.fromArray(t.max),this}},Wn=[new V,new V,new V,new V,new V,new V,new V,new V],vn=new V,ro=new yi,ds=new V,ps=new V,ms=new V,ci=new V,hi=new V,Ui=new V,ir=new V,oo=new V,ao=new V,Fi=new V;function Hl(i,t,e,n,s){for(let r=0,o=i.length-3;r<=o;r+=3){Fi.fromArray(i,r);let a=s.x*Math.abs(Fi.x)+s.y*Math.abs(Fi.y)+s.z*Math.abs(Fi.z),l=t.dot(Fi),c=e.dot(Fi),h=n.dot(Fi);if(Math.max(-Math.max(l,c,h),Math.min(l,c,h))>a)return!1}return!0}var Op=new yi,sr=new V,Gl=new V,Ln=class{constructor(t=new V,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){let n=this.center;e!==void 0?n.copy(e):Op.setFromPoints(t).getCenter(n);let s=0;for(let r=0,o=t.length;r<o;r++)s=Math.max(s,n.distanceToSquared(t[r]));return this.radius=Math.sqrt(s),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){let e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){let n=this.center.distanceToSquared(t);return e.copy(t),n>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;sr.subVectors(t,this.center);let e=sr.lengthSq();if(e>this.radius*this.radius){let n=Math.sqrt(e),s=(n-this.radius)*.5;this.center.addScaledVector(sr,s/n),this.radius+=s}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(Gl.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(sr.copy(t.center).add(Gl)),this.expandByPoint(sr.copy(t.center).sub(Gl))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(t){return this.radius=t.radius,this.center.fromArray(t.center),this}},Xn=new V,Wl=new V,lo=new V,ui=new V,Xl=new V,co=new V,ql=new V,Uo=class{constructor(t=new V,e=new V(0,0,-1)){this.origin=t,this.direction=e}set(t,e){return this.origin.copy(t),this.direction.copy(e),this}copy(t){return this.origin.copy(t.origin),this.direction.copy(t.direction),this}at(t,e){return e.copy(this.origin).addScaledVector(this.direction,t)}lookAt(t){return this.direction.copy(t).sub(this.origin).normalize(),this}recast(t){return this.origin.copy(this.at(t,Xn)),this}closestPointToPoint(t,e){e.subVectors(t,this.origin);let n=e.dot(this.direction);return n<0?e.copy(this.origin):e.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(t){return Math.sqrt(this.distanceSqToPoint(t))}distanceSqToPoint(t){let e=Xn.subVectors(t,this.origin).dot(this.direction);return e<0?this.origin.distanceToSquared(t):(Xn.copy(this.origin).addScaledVector(this.direction,e),Xn.distanceToSquared(t))}distanceSqToSegment(t,e,n,s){Wl.copy(t).add(e).multiplyScalar(.5),lo.copy(e).sub(t).normalize(),ui.copy(this.origin).sub(Wl);let r=t.distanceTo(e)*.5,o=-this.direction.dot(lo),a=ui.dot(this.direction),l=-ui.dot(lo),c=ui.lengthSq(),h=Math.abs(1-o*o),u,f,d,g;if(h>0)if(u=o*l-a,f=o*a-l,g=r*h,u>=0)if(f>=-g)if(f<=g){let v=1/h;u*=v,f*=v,d=u*(u+o*f+2*a)+f*(o*u+f+2*l)+c}else f=r,u=Math.max(0,-(o*f+a)),d=-u*u+f*(f+2*l)+c;else f=-r,u=Math.max(0,-(o*f+a)),d=-u*u+f*(f+2*l)+c;else f<=-g?(u=Math.max(0,-(-o*r+a)),f=u>0?-r:Math.min(Math.max(-r,-l),r),d=-u*u+f*(f+2*l)+c):f<=g?(u=0,f=Math.min(Math.max(-r,-l),r),d=f*(f+2*l)+c):(u=Math.max(0,-(o*r+a)),f=u>0?r:Math.min(Math.max(-r,-l),r),d=-u*u+f*(f+2*l)+c);else f=o>0?-r:r,u=Math.max(0,-(o*f+a)),d=-u*u+f*(f+2*l)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,u),s&&s.copy(Wl).addScaledVector(lo,f),d}intersectSphere(t,e){Xn.subVectors(t.center,this.origin);let n=Xn.dot(this.direction),s=Xn.dot(Xn)-n*n,r=t.radius*t.radius;if(s>r)return null;let o=Math.sqrt(r-s),a=n-o,l=n+o;return l<0?null:a<0?this.at(l,e):this.at(a,e)}intersectsSphere(t){return t.radius<0?!1:this.distanceSqToPoint(t.center)<=t.radius*t.radius}distanceToPlane(t){let e=t.normal.dot(this.direction);if(e===0)return t.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(t.normal)+t.constant)/e;return n>=0?n:null}intersectPlane(t,e){let n=this.distanceToPlane(t);return n===null?null:this.at(n,e)}intersectsPlane(t){let e=t.distanceToPoint(this.origin);return e===0||t.normal.dot(this.direction)*e<0}intersectBox(t,e){let n,s,r,o,a,l,c=1/this.direction.x,h=1/this.direction.y,u=1/this.direction.z,f=this.origin;return c>=0?(n=(t.min.x-f.x)*c,s=(t.max.x-f.x)*c):(n=(t.max.x-f.x)*c,s=(t.min.x-f.x)*c),h>=0?(r=(t.min.y-f.y)*h,o=(t.max.y-f.y)*h):(r=(t.max.y-f.y)*h,o=(t.min.y-f.y)*h),n>o||r>s||((r>n||isNaN(n))&&(n=r),(o<s||isNaN(s))&&(s=o),u>=0?(a=(t.min.z-f.z)*u,l=(t.max.z-f.z)*u):(a=(t.max.z-f.z)*u,l=(t.min.z-f.z)*u),n>l||a>s)||((a>n||n!==n)&&(n=a),(l<s||s!==s)&&(s=l),s<0)?null:this.at(n>=0?n:s,e)}intersectsBox(t){return this.intersectBox(t,Xn)!==null}intersectTriangle(t,e,n,s,r){Xl.subVectors(e,t),co.subVectors(n,t),ql.crossVectors(Xl,co);let o=this.direction.dot(ql),a;if(o>0){if(s)return null;a=1}else if(o<0)a=-1,o=-o;else return null;ui.subVectors(this.origin,t);let l=a*this.direction.dot(co.crossVectors(ui,co));if(l<0)return null;let c=a*this.direction.dot(Xl.cross(ui));if(c<0||l+c>o)return null;let h=-a*ui.dot(ql);return h<0?null:this.at(h/o,r)}applyMatrix4(t){return this.origin.applyMatrix4(t),this.direction.transformDirection(t),this}equals(t){return t.origin.equals(this.origin)&&t.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},we=class i{constructor(t,e,n,s,r,o,a,l,c,h,u,f,d,g,v,m){i.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,n,s,r,o,a,l,c,h,u,f,d,g,v,m)}set(t,e,n,s,r,o,a,l,c,h,u,f,d,g,v,m){let p=this.elements;return p[0]=t,p[4]=e,p[8]=n,p[12]=s,p[1]=r,p[5]=o,p[9]=a,p[13]=l,p[2]=c,p[6]=h,p[10]=u,p[14]=f,p[3]=d,p[7]=g,p[11]=v,p[15]=m,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new i().fromArray(this.elements)}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],e[9]=n[9],e[10]=n[10],e[11]=n[11],e[12]=n[12],e[13]=n[13],e[14]=n[14],e[15]=n[15],this}copyPosition(t){let e=this.elements,n=t.elements;return e[12]=n[12],e[13]=n[13],e[14]=n[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,n){return t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this}makeBasis(t,e,n){return this.set(t.x,e.x,n.x,0,t.y,e.y,n.y,0,t.z,e.z,n.z,0,0,0,0,1),this}extractRotation(t){let e=this.elements,n=t.elements,s=1/gs.setFromMatrixColumn(t,0).length(),r=1/gs.setFromMatrixColumn(t,1).length(),o=1/gs.setFromMatrixColumn(t,2).length();return e[0]=n[0]*s,e[1]=n[1]*s,e[2]=n[2]*s,e[3]=0,e[4]=n[4]*r,e[5]=n[5]*r,e[6]=n[6]*r,e[7]=0,e[8]=n[8]*o,e[9]=n[9]*o,e[10]=n[10]*o,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,n=t.x,s=t.y,r=t.z,o=Math.cos(n),a=Math.sin(n),l=Math.cos(s),c=Math.sin(s),h=Math.cos(r),u=Math.sin(r);if(t.order==="XYZ"){let f=o*h,d=o*u,g=a*h,v=a*u;e[0]=l*h,e[4]=-l*u,e[8]=c,e[1]=d+g*c,e[5]=f-v*c,e[9]=-a*l,e[2]=v-f*c,e[6]=g+d*c,e[10]=o*l}else if(t.order==="YXZ"){let f=l*h,d=l*u,g=c*h,v=c*u;e[0]=f+v*a,e[4]=g*a-d,e[8]=o*c,e[1]=o*u,e[5]=o*h,e[9]=-a,e[2]=d*a-g,e[6]=v+f*a,e[10]=o*l}else if(t.order==="ZXY"){let f=l*h,d=l*u,g=c*h,v=c*u;e[0]=f-v*a,e[4]=-o*u,e[8]=g+d*a,e[1]=d+g*a,e[5]=o*h,e[9]=v-f*a,e[2]=-o*c,e[6]=a,e[10]=o*l}else if(t.order==="ZYX"){let f=o*h,d=o*u,g=a*h,v=a*u;e[0]=l*h,e[4]=g*c-d,e[8]=f*c+v,e[1]=l*u,e[5]=v*c+f,e[9]=d*c-g,e[2]=-c,e[6]=a*l,e[10]=o*l}else if(t.order==="YZX"){let f=o*l,d=o*c,g=a*l,v=a*c;e[0]=l*h,e[4]=v-f*u,e[8]=g*u+d,e[1]=u,e[5]=o*h,e[9]=-a*h,e[2]=-c*h,e[6]=d*u+g,e[10]=f-v*u}else if(t.order==="XZY"){let f=o*l,d=o*c,g=a*l,v=a*c;e[0]=l*h,e[4]=-u,e[8]=c*h,e[1]=f*u+v,e[5]=o*h,e[9]=d*u-g,e[2]=g*u-d,e[6]=a*h,e[10]=v*u+f}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(Bp,t,Vp)}lookAt(t,e,n){let s=this.elements;return en.subVectors(t,e),en.lengthSq()===0&&(en.z=1),en.normalize(),fi.crossVectors(n,en),fi.lengthSq()===0&&(Math.abs(n.z)===1?en.x+=1e-4:en.z+=1e-4,en.normalize(),fi.crossVectors(n,en)),fi.normalize(),ho.crossVectors(en,fi),s[0]=fi.x,s[4]=ho.x,s[8]=en.x,s[1]=fi.y,s[5]=ho.y,s[9]=en.y,s[2]=fi.z,s[6]=ho.z,s[10]=en.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,s=e.elements,r=this.elements,o=n[0],a=n[4],l=n[8],c=n[12],h=n[1],u=n[5],f=n[9],d=n[13],g=n[2],v=n[6],m=n[10],p=n[14],y=n[3],x=n[7],_=n[11],S=n[15],T=s[0],A=s[4],C=s[8],M=s[12],b=s[1],R=s[5],L=s[9],D=s[13],z=s[2],F=s[6],k=s[10],q=s[14],N=s[3],J=s[7],tt=s[11],lt=s[15];return r[0]=o*T+a*b+l*z+c*N,r[4]=o*A+a*R+l*F+c*J,r[8]=o*C+a*L+l*k+c*tt,r[12]=o*M+a*D+l*q+c*lt,r[1]=h*T+u*b+f*z+d*N,r[5]=h*A+u*R+f*F+d*J,r[9]=h*C+u*L+f*k+d*tt,r[13]=h*M+u*D+f*q+d*lt,r[2]=g*T+v*b+m*z+p*N,r[6]=g*A+v*R+m*F+p*J,r[10]=g*C+v*L+m*k+p*tt,r[14]=g*M+v*D+m*q+p*lt,r[3]=y*T+x*b+_*z+S*N,r[7]=y*A+x*R+_*F+S*J,r[11]=y*C+x*L+_*k+S*tt,r[15]=y*M+x*D+_*q+S*lt,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[4],s=t[8],r=t[12],o=t[1],a=t[5],l=t[9],c=t[13],h=t[2],u=t[6],f=t[10],d=t[14],g=t[3],v=t[7],m=t[11],p=t[15];return g*(+r*l*u-s*c*u-r*a*f+n*c*f+s*a*d-n*l*d)+v*(+e*l*d-e*c*f+r*o*f-s*o*d+s*c*h-r*l*h)+m*(+e*c*u-e*a*d-r*o*u+n*o*d+r*a*h-n*c*h)+p*(-s*a*h-e*l*u+e*a*f+s*o*u-n*o*f+n*l*h)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,n){let s=this.elements;return t.isVector3?(s[12]=t.x,s[13]=t.y,s[14]=t.z):(s[12]=t,s[13]=e,s[14]=n),this}invert(){let t=this.elements,e=t[0],n=t[1],s=t[2],r=t[3],o=t[4],a=t[5],l=t[6],c=t[7],h=t[8],u=t[9],f=t[10],d=t[11],g=t[12],v=t[13],m=t[14],p=t[15],y=u*m*c-v*f*c+v*l*d-a*m*d-u*l*p+a*f*p,x=g*f*c-h*m*c-g*l*d+o*m*d+h*l*p-o*f*p,_=h*v*c-g*u*c+g*a*d-o*v*d-h*a*p+o*u*p,S=g*u*l-h*v*l-g*a*f+o*v*f+h*a*m-o*u*m,T=e*y+n*x+s*_+r*S;if(T===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let A=1/T;return t[0]=y*A,t[1]=(v*f*r-u*m*r-v*s*d+n*m*d+u*s*p-n*f*p)*A,t[2]=(a*m*r-v*l*r+v*s*c-n*m*c-a*s*p+n*l*p)*A,t[3]=(u*l*r-a*f*r-u*s*c+n*f*c+a*s*d-n*l*d)*A,t[4]=x*A,t[5]=(h*m*r-g*f*r+g*s*d-e*m*d-h*s*p+e*f*p)*A,t[6]=(g*l*r-o*m*r-g*s*c+e*m*c+o*s*p-e*l*p)*A,t[7]=(o*f*r-h*l*r+h*s*c-e*f*c-o*s*d+e*l*d)*A,t[8]=_*A,t[9]=(g*u*r-h*v*r-g*n*d+e*v*d+h*n*p-e*u*p)*A,t[10]=(o*v*r-g*a*r+g*n*c-e*v*c-o*n*p+e*a*p)*A,t[11]=(h*a*r-o*u*r-h*n*c+e*u*c+o*n*d-e*a*d)*A,t[12]=S*A,t[13]=(h*v*s-g*u*s+g*n*f-e*v*f-h*n*m+e*u*m)*A,t[14]=(g*a*s-o*v*s-g*n*l+e*v*l+o*n*m-e*a*m)*A,t[15]=(o*u*s-h*a*s+h*n*l-e*u*l-o*n*f+e*a*f)*A,this}scale(t){let e=this.elements,n=t.x,s=t.y,r=t.z;return e[0]*=n,e[4]*=s,e[8]*=r,e[1]*=n,e[5]*=s,e[9]*=r,e[2]*=n,e[6]*=s,e[10]*=r,e[3]*=n,e[7]*=s,e[11]*=r,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],n=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],s=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,n,s))}makeTranslation(t,e,n){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,n,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),n=Math.sin(t);return this.set(1,0,0,0,0,e,-n,0,0,n,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,0,n,0,0,1,0,0,-n,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,0,n,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let n=Math.cos(e),s=Math.sin(e),r=1-n,o=t.x,a=t.y,l=t.z,c=r*o,h=r*a;return this.set(c*o+n,c*a-s*l,c*l+s*a,0,c*a+s*l,h*a+n,h*l-s*o,0,c*l-s*a,h*l+s*o,r*l*l+n,0,0,0,0,1),this}makeScale(t,e,n){return this.set(t,0,0,0,0,e,0,0,0,0,n,0,0,0,0,1),this}makeShear(t,e,n,s,r,o){return this.set(1,n,r,0,t,1,o,0,e,s,1,0,0,0,0,1),this}compose(t,e,n){let s=this.elements,r=e._x,o=e._y,a=e._z,l=e._w,c=r+r,h=o+o,u=a+a,f=r*c,d=r*h,g=r*u,v=o*h,m=o*u,p=a*u,y=l*c,x=l*h,_=l*u,S=n.x,T=n.y,A=n.z;return s[0]=(1-(v+p))*S,s[1]=(d+_)*S,s[2]=(g-x)*S,s[3]=0,s[4]=(d-_)*T,s[5]=(1-(f+p))*T,s[6]=(m+y)*T,s[7]=0,s[8]=(g+x)*A,s[9]=(m-y)*A,s[10]=(1-(f+v))*A,s[11]=0,s[12]=t.x,s[13]=t.y,s[14]=t.z,s[15]=1,this}decompose(t,e,n){let s=this.elements,r=gs.set(s[0],s[1],s[2]).length(),o=gs.set(s[4],s[5],s[6]).length(),a=gs.set(s[8],s[9],s[10]).length();this.determinant()<0&&(r=-r),t.x=s[12],t.y=s[13],t.z=s[14],xn.copy(this);let c=1/r,h=1/o,u=1/a;return xn.elements[0]*=c,xn.elements[1]*=c,xn.elements[2]*=c,xn.elements[4]*=h,xn.elements[5]*=h,xn.elements[6]*=h,xn.elements[8]*=u,xn.elements[9]*=u,xn.elements[10]*=u,e.setFromRotationMatrix(xn),n.x=r,n.y=o,n.z=a,this}makePerspective(t,e,n,s,r,o,a=_n,l=!1){let c=this.elements,h=2*r/(e-t),u=2*r/(n-s),f=(e+t)/(e-t),d=(n+s)/(n-s),g,v;if(l)g=r/(o-r),v=o*r/(o-r);else if(a===_n)g=-(o+r)/(o-r),v=-2*o*r/(o-r);else if(a===cr)g=-o/(o-r),v=-o*r/(o-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return c[0]=h,c[4]=0,c[8]=f,c[12]=0,c[1]=0,c[5]=u,c[9]=d,c[13]=0,c[2]=0,c[6]=0,c[10]=g,c[14]=v,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(t,e,n,s,r,o,a=_n,l=!1){let c=this.elements,h=2/(e-t),u=2/(n-s),f=-(e+t)/(e-t),d=-(n+s)/(n-s),g,v;if(l)g=1/(o-r),v=o/(o-r);else if(a===_n)g=-2/(o-r),v=-(o+r)/(o-r);else if(a===cr)g=-1/(o-r),v=-r/(o-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return c[0]=h,c[4]=0,c[8]=0,c[12]=f,c[1]=0,c[5]=u,c[9]=0,c[13]=d,c[2]=0,c[6]=0,c[10]=g,c[14]=v,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(t){let e=this.elements,n=t.elements;for(let s=0;s<16;s++)if(e[s]!==n[s])return!1;return!0}fromArray(t,e=0){for(let n=0;n<16;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t[e+9]=n[9],t[e+10]=n[10],t[e+11]=n[11],t[e+12]=n[12],t[e+13]=n[13],t[e+14]=n[14],t[e+15]=n[15],t}},gs=new V,xn=new we,Bp=new V(0,0,0),Vp=new V(1,1,1),fi=new V,ho=new V,en=new V,gu=new we,vu=new bn,dn=class i{constructor(t=0,e=0,n=0,s=i.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=n,this._order=s}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,n,s=this._order){return this._x=t,this._y=e,this._z=n,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,n=!0){let s=t.elements,r=s[0],o=s[4],a=s[8],l=s[1],c=s[5],h=s[9],u=s[2],f=s[6],d=s[10];switch(e){case"XYZ":this._y=Math.asin(Yt(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-h,d),this._z=Math.atan2(-o,r)):(this._x=Math.atan2(f,c),this._z=0);break;case"YXZ":this._x=Math.asin(-Yt(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(a,d),this._z=Math.atan2(l,c)):(this._y=Math.atan2(-u,r),this._z=0);break;case"ZXY":this._x=Math.asin(Yt(f,-1,1)),Math.abs(f)<.9999999?(this._y=Math.atan2(-u,d),this._z=Math.atan2(-o,c)):(this._y=0,this._z=Math.atan2(l,r));break;case"ZYX":this._y=Math.asin(-Yt(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(f,d),this._z=Math.atan2(l,r)):(this._x=0,this._z=Math.atan2(-o,c));break;case"YZX":this._z=Math.asin(Yt(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-h,c),this._y=Math.atan2(-u,r)):(this._x=0,this._y=Math.atan2(a,d));break;case"XZY":this._z=Math.asin(-Yt(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(f,c),this._y=Math.atan2(a,r)):(this._x=Math.atan2(-h,d),this._y=0);break;default:console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,n===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,n){return gu.makeRotationFromQuaternion(t),this.setFromRotationMatrix(gu,e,n)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return vu.setFromEuler(this),this.setFromQuaternion(vu,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};dn.DEFAULT_ORDER="XYZ";var fr=class{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}},Hp=0,xu=new V,vs=new bn,qn=new we,uo=new V,rr=new V,Gp=new V,Wp=new bn,yu=new V(1,0,0),_u=new V(0,1,0),Mu=new V(0,0,1),bu={type:"added"},Xp={type:"removed"},xs={type:"childadded",child:null},Yl={type:"childremoved",child:null},pn=class i extends Kn{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Hp++}),this.uuid=vi(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=i.DEFAULT_UP.clone();let t=new V,e=new dn,n=new bn,s=new V(1,1,1);function r(){n.setFromEuler(e,!1)}function o(){e.setFromQuaternion(n,void 0,!1)}e._onChange(r),n._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new we},normalMatrix:{value:new Ht}}),this.matrix=new we,this.matrixWorld=new we,this.matrixAutoUpdate=i.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=i.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new fr,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.userData={}}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return vs.setFromAxisAngle(t,e),this.quaternion.multiply(vs),this}rotateOnWorldAxis(t,e){return vs.setFromAxisAngle(t,e),this.quaternion.premultiply(vs),this}rotateX(t){return this.rotateOnAxis(yu,t)}rotateY(t){return this.rotateOnAxis(_u,t)}rotateZ(t){return this.rotateOnAxis(Mu,t)}translateOnAxis(t,e){return xu.copy(t).applyQuaternion(this.quaternion),this.position.add(xu.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(yu,t)}translateY(t){return this.translateOnAxis(_u,t)}translateZ(t){return this.translateOnAxis(Mu,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(qn.copy(this.matrixWorld).invert())}lookAt(t,e,n){t.isVector3?uo.copy(t):uo.set(t,e,n);let s=this.parent;this.updateWorldMatrix(!0,!1),rr.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?qn.lookAt(rr,uo,this.up):qn.lookAt(uo,rr,this.up),this.quaternion.setFromRotationMatrix(qn),s&&(qn.extractRotation(s.matrixWorld),vs.setFromRotationMatrix(qn),this.quaternion.premultiply(vs.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(console.error("THREE.Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(bu),xs.child=t,this.dispatchEvent(xs),xs.child=null):console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(Xp),Yl.child=t,this.dispatchEvent(Yl),Yl.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),qn.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),qn.multiply(t.parent.matrixWorld)),t.applyMatrix4(qn),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(bu),xs.child=t,this.dispatchEvent(xs),xs.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let n=0,s=this.children.length;n<s;n++){let o=this.children[n].getObjectByProperty(t,e);if(o!==void 0)return o}}getObjectsByProperty(t,e,n=[]){this[t]===e&&n.push(this);let s=this.children;for(let r=0,o=s.length;r<o;r++)s[r].getObjectsByProperty(t,e,n);return n}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(rr,t,Gp),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(rr,Wp,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}traverse(t){t(this);let e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].traverseVisible(t)}traverseAncestors(t){let e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale),this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].updateMatrixWorld(t)}updateWorldMatrix(t,e){let n=this.parent;if(t===!0&&n!==null&&n.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),e===!0){let s=this.children;for(let r=0,o=s.length;r<o;r++)s[r].updateWorldMatrix(!1,!0)}}toJSON(t){let e=t===void 0||typeof t=="string",n={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let s={};s.uuid=this.uuid,s.type=this.type,this.name!==""&&(s.name=this.name),this.castShadow===!0&&(s.castShadow=!0),this.receiveShadow===!0&&(s.receiveShadow=!0),this.visible===!1&&(s.visible=!1),this.frustumCulled===!1&&(s.frustumCulled=!1),this.renderOrder!==0&&(s.renderOrder=this.renderOrder),Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.matrixAutoUpdate===!1&&(s.matrixAutoUpdate=!1),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.geometryInfo=this._geometryInfo.map(a=>({...a,boundingBox:a.boundingBox?a.boundingBox.toJSON():void 0,boundingSphere:a.boundingSphere?a.boundingSphere.toJSON():void 0})),s.instanceInfo=this._instanceInfo.map(a=>({...a})),s.availableInstanceIds=this._availableInstanceIds.slice(),s.availableGeometryIds=this._availableGeometryIds.slice(),s.nextIndexStart=this._nextIndexStart,s.nextVertexStart=this._nextVertexStart,s.geometryCount=this._geometryCount,s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.matricesTexture=this._matricesTexture.toJSON(t),s.indirectTexture=this._indirectTexture.toJSON(t),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(s.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(s.boundingBox=this.boundingBox.toJSON()));function r(a,l){return a[l.uuid]===void 0&&(a[l.uuid]=l.toJSON(t)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(t.geometries,this.geometry);let a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){let l=a.shapes;if(Array.isArray(l))for(let c=0,h=l.length;c<h;c++){let u=l[c];r(t.shapes,u)}else r(t.shapes,l)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(t.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let a=[];for(let l=0,c=this.material.length;l<c;l++)a.push(r(t.materials,this.material[l]));s.material=a}else s.material=r(t.materials,this.material);if(this.children.length>0){s.children=[];for(let a=0;a<this.children.length;a++)s.children.push(this.children[a].toJSON(t).object)}if(this.animations.length>0){s.animations=[];for(let a=0;a<this.animations.length;a++){let l=this.animations[a];s.animations.push(r(t.animations,l))}}if(e){let a=o(t.geometries),l=o(t.materials),c=o(t.textures),h=o(t.images),u=o(t.shapes),f=o(t.skeletons),d=o(t.animations),g=o(t.nodes);a.length>0&&(n.geometries=a),l.length>0&&(n.materials=l),c.length>0&&(n.textures=c),h.length>0&&(n.images=h),u.length>0&&(n.shapes=u),f.length>0&&(n.skeletons=f),d.length>0&&(n.animations=d),g.length>0&&(n.nodes=g)}return n.object=s,n;function o(a){let l=[];for(let c in a){let h=a[c];delete h.metadata,l.push(h)}return l}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let n=0;n<t.children.length;n++){let s=t.children[n];this.add(s.clone())}return this}};pn.DEFAULT_UP=new V(0,1,0);pn.DEFAULT_MATRIX_AUTO_UPDATE=!0;pn.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var yn=new V,Yn=new V,Zl=new V,Zn=new V,ys=new V,_s=new V,Su=new V,Jl=new V,$l=new V,Kl=new V,jl=new Zt,Ql=new Zt,tc=new Zt,mi=class i{constructor(t=new V,e=new V,n=new V){this.a=t,this.b=e,this.c=n}static getNormal(t,e,n,s){s.subVectors(n,e),yn.subVectors(t,e),s.cross(yn);let r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(t,e,n,s,r){yn.subVectors(s,e),Yn.subVectors(n,e),Zl.subVectors(t,e);let o=yn.dot(yn),a=yn.dot(Yn),l=yn.dot(Zl),c=Yn.dot(Yn),h=Yn.dot(Zl),u=o*c-a*a;if(u===0)return r.set(0,0,0),null;let f=1/u,d=(c*l-a*h)*f,g=(o*h-a*l)*f;return r.set(1-d-g,g,d)}static containsPoint(t,e,n,s){return this.getBarycoord(t,e,n,s,Zn)===null?!1:Zn.x>=0&&Zn.y>=0&&Zn.x+Zn.y<=1}static getInterpolation(t,e,n,s,r,o,a,l){return this.getBarycoord(t,e,n,s,Zn)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(r,Zn.x),l.addScaledVector(o,Zn.y),l.addScaledVector(a,Zn.z),l)}static getInterpolatedAttribute(t,e,n,s,r,o){return jl.setScalar(0),Ql.setScalar(0),tc.setScalar(0),jl.fromBufferAttribute(t,e),Ql.fromBufferAttribute(t,n),tc.fromBufferAttribute(t,s),o.setScalar(0),o.addScaledVector(jl,r.x),o.addScaledVector(Ql,r.y),o.addScaledVector(tc,r.z),o}static isFrontFacing(t,e,n,s){return yn.subVectors(n,e),Yn.subVectors(t,e),yn.cross(Yn).dot(s)<0}set(t,e,n){return this.a.copy(t),this.b.copy(e),this.c.copy(n),this}setFromPointsAndIndices(t,e,n,s){return this.a.copy(t[e]),this.b.copy(t[n]),this.c.copy(t[s]),this}setFromAttributeAndIndices(t,e,n,s){return this.a.fromBufferAttribute(t,e),this.b.fromBufferAttribute(t,n),this.c.fromBufferAttribute(t,s),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return yn.subVectors(this.c,this.b),Yn.subVectors(this.a,this.b),yn.cross(Yn).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return i.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,e){return i.getBarycoord(t,this.a,this.b,this.c,e)}getInterpolation(t,e,n,s,r){return i.getInterpolation(t,this.a,this.b,this.c,e,n,s,r)}containsPoint(t){return i.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return i.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,e){let n=this.a,s=this.b,r=this.c,o,a;ys.subVectors(s,n),_s.subVectors(r,n),Jl.subVectors(t,n);let l=ys.dot(Jl),c=_s.dot(Jl);if(l<=0&&c<=0)return e.copy(n);$l.subVectors(t,s);let h=ys.dot($l),u=_s.dot($l);if(h>=0&&u<=h)return e.copy(s);let f=l*u-h*c;if(f<=0&&l>=0&&h<=0)return o=l/(l-h),e.copy(n).addScaledVector(ys,o);Kl.subVectors(t,r);let d=ys.dot(Kl),g=_s.dot(Kl);if(g>=0&&d<=g)return e.copy(r);let v=d*c-l*g;if(v<=0&&c>=0&&g<=0)return a=c/(c-g),e.copy(n).addScaledVector(_s,a);let m=h*g-d*u;if(m<=0&&u-h>=0&&d-g>=0)return Su.subVectors(r,s),a=(u-h)/(u-h+(d-g)),e.copy(s).addScaledVector(Su,a);let p=1/(m+v+f);return o=v*p,a=f*p,e.copy(n).addScaledVector(ys,o).addScaledVector(_s,a)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}},_f={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},di={h:0,s:0,l:0},fo={h:0,s:0,l:0};function ec(i,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?i+(t-i)*6*e:e<1/2?t:e<2/3?i+(t-i)*6*(2/3-e):i}var Jt=class{constructor(t,e,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,n)}set(t,e,n){if(e===void 0&&n===void 0){let s=t;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(t,e,n);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=sn){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,$t.colorSpaceToWorking(this,e),this}setRGB(t,e,n,s=$t.workingColorSpace){return this.r=t,this.g=e,this.b=n,$t.colorSpaceToWorking(this,s),this}setHSL(t,e,n,s=$t.workingColorSpace){if(t=Fp(t,1),e=Yt(e,0,1),n=Yt(n,0,1),e===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+e):n+e-n*e,o=2*n-r;this.r=ec(o,r,t+1/3),this.g=ec(o,r,t),this.b=ec(o,r,t-1/3)}return $t.colorSpaceToWorking(this,s),this}setStyle(t,e=sn){function n(r){r!==void 0&&parseFloat(r)<1&&console.warn("THREE.Color: Alpha component of "+t+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(t)){let r,o=s[1],a=s[2];switch(o){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,e);if(r=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(100,parseInt(r[1],10))/100,Math.min(100,parseInt(r[2],10))/100,Math.min(100,parseInt(r[3],10))/100,e);break;case"hsl":case"hsla":if(r=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,e);break;default:console.warn("THREE.Color: Unknown color model "+t)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(t)){let r=s[1],o=r.length;if(o===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,e);if(o===6)return this.setHex(parseInt(r,16),e);console.warn("THREE.Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=sn){let n=_f[t.toLowerCase()];return n!==void 0?this.setHex(n,e):console.warn("THREE.Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=Jn(t.r),this.g=Jn(t.g),this.b=Jn(t.b),this}copyLinearToSRGB(t){return this.r=ws(t.r),this.g=ws(t.g),this.b=ws(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=sn){return $t.workingToColorSpace(Fe.copy(this),t),Math.round(Yt(Fe.r*255,0,255))*65536+Math.round(Yt(Fe.g*255,0,255))*256+Math.round(Yt(Fe.b*255,0,255))}getHexString(t=sn){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=$t.workingColorSpace){$t.workingToColorSpace(Fe.copy(this),e);let n=Fe.r,s=Fe.g,r=Fe.b,o=Math.max(n,s,r),a=Math.min(n,s,r),l,c,h=(a+o)/2;if(a===o)l=0,c=0;else{let u=o-a;switch(c=h<=.5?u/(o+a):u/(2-o-a),o){case n:l=(s-r)/u+(s<r?6:0);break;case s:l=(r-n)/u+2;break;case r:l=(n-s)/u+4;break}l/=6}return t.h=l,t.s=c,t.l=h,t}getRGB(t,e=$t.workingColorSpace){return $t.workingToColorSpace(Fe.copy(this),e),t.r=Fe.r,t.g=Fe.g,t.b=Fe.b,t}getStyle(t=sn){$t.workingToColorSpace(Fe.copy(this),t);let e=Fe.r,n=Fe.g,s=Fe.b;return t!==sn?`color(${t} ${e.toFixed(3)} ${n.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(n*255)},${Math.round(s*255)})`}offsetHSL(t,e,n){return this.getHSL(di),this.setHSL(di.h+t,di.s+e,di.l+n)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,n){return this.r=t.r+(e.r-t.r)*n,this.g=t.g+(e.g-t.g)*n,this.b=t.b+(e.b-t.b)*n,this}lerpHSL(t,e){this.getHSL(di),t.getHSL(fo);let n=zl(di.h,fo.h,e),s=zl(di.s,fo.s,e),r=zl(di.l,fo.l,e);return this.setHSL(n,s,r),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){let e=this.r,n=this.g,s=this.b,r=t.elements;return this.r=r[0]*e+r[3]*n+r[6]*s,this.g=r[1]*e+r[4]*n+r[7]*s,this.b=r[2]*e+r[5]*n+r[8]*s,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},Fe=new Jt;Jt.NAMES=_f;var qp=0,Hi=class extends Kn{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:qp++}),this.uuid=vi(),this.name="",this.type="Material",this.blending=Oi,this.side=$n,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=To,this.blendDst=Eo,this.blendEquation=xi,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new Jt(0,0,0),this.blendAlpha=0,this.depthFunc=Bi,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=lc,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=ki,this.stencilZFail=ki,this.stencilZPass=ki,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(let e in t){let n=t[e];if(n===void 0){console.warn(`THREE.Material: parameter '${e}' has value of undefined.`);continue}let s=this[e];if(s===void 0){console.warn(`THREE.Material: '${e}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(n):s&&s.isVector3&&n&&n.isVector3?s.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";e&&(t={textures:{},images:{}});let n={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,this.name!==""&&(n.name=this.name),this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(t).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(t).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(n.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(t).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(t).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(t).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(t).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(t).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.shadowSide!==null&&(n.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),this.blending!==Oi&&(n.blending=this.blending),this.side!==$n&&(n.side=this.side),this.vertexColors===!0&&(n.vertexColors=!0),this.opacity<1&&(n.opacity=this.opacity),this.transparent===!0&&(n.transparent=!0),this.blendSrc!==To&&(n.blendSrc=this.blendSrc),this.blendDst!==Eo&&(n.blendDst=this.blendDst),this.blendEquation!==xi&&(n.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(n.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(n.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(n.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(n.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(n.blendAlpha=this.blendAlpha),this.depthFunc!==Bi&&(n.depthFunc=this.depthFunc),this.depthTest===!1&&(n.depthTest=this.depthTest),this.depthWrite===!1&&(n.depthWrite=this.depthWrite),this.colorWrite===!1&&(n.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(n.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==lc&&(n.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(n.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(n.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==ki&&(n.stencilFail=this.stencilFail),this.stencilZFail!==ki&&(n.stencilZFail=this.stencilZFail),this.stencilZPass!==ki&&(n.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(n.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(n.rotation=this.rotation),this.polygonOffset===!0&&(n.polygonOffset=!0),this.polygonOffsetFactor!==0&&(n.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(n.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(n.linewidth=this.linewidth),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.dithering===!0&&(n.dithering=!0),this.alphaTest>0&&(n.alphaTest=this.alphaTest),this.alphaHash===!0&&(n.alphaHash=!0),this.alphaToCoverage===!0&&(n.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(n.premultipliedAlpha=!0),this.forceSinglePass===!0&&(n.forceSinglePass=!0),this.wireframe===!0&&(n.wireframe=!0),this.wireframeLinewidth>1&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(n.flatShading=!0),this.visible===!1&&(n.visible=!1),this.toneMapped===!1&&(n.toneMapped=!1),this.fog===!1&&(n.fog=!1),Object.keys(this.userData).length>0&&(n.userData=this.userData);function s(r){let o=[];for(let a in r){let l=r[a];delete l.metadata,o.push(l)}return o}if(e){let r=s(t.textures),o=s(t.images);r.length>0&&(n.textures=r),o.length>0&&(n.images=o)}return n}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;let e=t.clippingPlanes,n=null;if(e!==null){let s=e.length;n=new Array(s);for(let r=0;r!==s;++r)n[r]=e[r].clone()}return this.clippingPlanes=n,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}},dr=class extends Hi{constructor(t){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new Jt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new dn,this.combine=mc,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.fog=t.fog,this}};var be=new V,po=new qt,Yp=0,Se=class{constructor(t,e,n=!1){if(Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:Yp++}),this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=n,this.usage=Ro,this.updateRanges=[],this.gpuType=Fn,this.version=0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this}copyAt(t,e,n){t*=this.itemSize,n*=e.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[t+s]=e.array[n+s];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,n=this.count;e<n;e++)po.fromBufferAttribute(this,e),po.applyMatrix3(t),this.setXY(e,po.x,po.y);else if(this.itemSize===3)for(let e=0,n=this.count;e<n;e++)be.fromBufferAttribute(this,e),be.applyMatrix3(t),this.setXYZ(e,be.x,be.y,be.z);return this}applyMatrix4(t){for(let e=0,n=this.count;e<n;e++)be.fromBufferAttribute(this,e),be.applyMatrix4(t),this.setXYZ(e,be.x,be.y,be.z);return this}applyNormalMatrix(t){for(let e=0,n=this.count;e<n;e++)be.fromBufferAttribute(this,e),be.applyNormalMatrix(t),this.setXYZ(e,be.x,be.y,be.z);return this}transformDirection(t){for(let e=0,n=this.count;e<n;e++)be.fromBufferAttribute(this,e),be.transformDirection(t),this.setXYZ(e,be.x,be.y,be.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let n=this.array[t*this.itemSize+e];return this.normalized&&(n=In(n,this.array)),n}setComponent(t,e,n){return this.normalized&&(n=oe(n,this.array)),this.array[t*this.itemSize+e]=n,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=In(e,this.array)),e}setX(t,e){return this.normalized&&(e=oe(e,this.array)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=In(e,this.array)),e}setY(t,e){return this.normalized&&(e=oe(e,this.array)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=In(e,this.array)),e}setZ(t,e){return this.normalized&&(e=oe(e,this.array)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=In(e,this.array)),e}setW(t,e){return this.normalized&&(e=oe(e,this.array)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,n){return t*=this.itemSize,this.normalized&&(e=oe(e,this.array),n=oe(n,this.array)),this.array[t+0]=e,this.array[t+1]=n,this}setXYZ(t,e,n,s){return t*=this.itemSize,this.normalized&&(e=oe(e,this.array),n=oe(n,this.array),s=oe(s,this.array)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=s,this}setXYZW(t,e,n,s,r){return t*=this.itemSize,this.normalized&&(e=oe(e,this.array),n=oe(n,this.array),s=oe(s,this.array),r=oe(r,this.array)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=s,this.array[t+3]=r,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(t.name=this.name),this.usage!==Ro&&(t.usage=this.usage),t}};var pr=class extends Se{constructor(t,e,n){super(new Uint16Array(t),e,n)}};var mr=class extends Se{constructor(t,e,n){super(new Uint32Array(t),e,n)}};var ce=class extends Se{constructor(t,e,n){super(new Float32Array(t),e,n)}},Zp=0,fn=new we,nc=new pn,Ms=new V,nn=new yi,or=new yi,Ie=new V,Te=class i extends Kn{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:Zp++}),this.uuid=vi(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={}}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(Cc(t)?mr:pr)(t,1):this.index=t,this}setIndirect(t){return this.indirect=t,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,n=0){this.groups.push({start:t,count:e,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){let e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let r=new Ht().getNormalMatrix(t);n.applyNormalMatrix(r),n.needsUpdate=!0}let s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(t),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}applyQuaternion(t){return fn.makeRotationFromQuaternion(t),this.applyMatrix4(fn),this}rotateX(t){return fn.makeRotationX(t),this.applyMatrix4(fn),this}rotateY(t){return fn.makeRotationY(t),this.applyMatrix4(fn),this}rotateZ(t){return fn.makeRotationZ(t),this.applyMatrix4(fn),this}translate(t,e,n){return fn.makeTranslation(t,e,n),this.applyMatrix4(fn),this}scale(t,e,n){return fn.makeScale(t,e,n),this.applyMatrix4(fn),this}lookAt(t){return nc.lookAt(t),nc.updateMatrix(),this.applyMatrix4(nc.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Ms).negate(),this.translate(Ms.x,Ms.y,Ms.z),this}setFromPoints(t){let e=this.getAttribute("position");if(e===void 0){let n=[];for(let s=0,r=t.length;s<r;s++){let o=t[s];n.push(o.x,o.y,o.z||0)}this.setAttribute("position",new ce(n,3))}else{let n=Math.min(t.length,e.count);for(let s=0;s<n;s++){let r=t[s];e.setXYZ(s,r.x,r.y,r.z||0)}t.length>e.count&&console.warn("THREE.BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new yi);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new V(-1/0,-1/0,-1/0),new V(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let n=0,s=e.length;n<s;n++){let r=e[n];nn.setFromBufferAttribute(r),this.morphTargetsRelative?(Ie.addVectors(this.boundingBox.min,nn.min),this.boundingBox.expandByPoint(Ie),Ie.addVectors(this.boundingBox.max,nn.max),this.boundingBox.expandByPoint(Ie)):(this.boundingBox.expandByPoint(nn.min),this.boundingBox.expandByPoint(nn.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Ln);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new V,1/0);return}if(t){let n=this.boundingSphere.center;if(nn.setFromBufferAttribute(t),e)for(let r=0,o=e.length;r<o;r++){let a=e[r];or.setFromBufferAttribute(a),this.morphTargetsRelative?(Ie.addVectors(nn.min,or.min),nn.expandByPoint(Ie),Ie.addVectors(nn.max,or.max),nn.expandByPoint(Ie)):(nn.expandByPoint(or.min),nn.expandByPoint(or.max))}nn.getCenter(n);let s=0;for(let r=0,o=t.count;r<o;r++)Ie.fromBufferAttribute(t,r),s=Math.max(s,n.distanceToSquared(Ie));if(e)for(let r=0,o=e.length;r<o;r++){let a=e[r],l=this.morphTargetsRelative;for(let c=0,h=a.count;c<h;c++)Ie.fromBufferAttribute(a,c),l&&(Ms.fromBufferAttribute(t,c),Ie.add(Ms)),s=Math.max(s,n.distanceToSquared(Ie))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let n=e.position,s=e.normal,r=e.uv;this.hasAttribute("tangent")===!1&&this.setAttribute("tangent",new Se(new Float32Array(4*n.count),4));let o=this.getAttribute("tangent"),a=[],l=[];for(let C=0;C<n.count;C++)a[C]=new V,l[C]=new V;let c=new V,h=new V,u=new V,f=new qt,d=new qt,g=new qt,v=new V,m=new V;function p(C,M,b){c.fromBufferAttribute(n,C),h.fromBufferAttribute(n,M),u.fromBufferAttribute(n,b),f.fromBufferAttribute(r,C),d.fromBufferAttribute(r,M),g.fromBufferAttribute(r,b),h.sub(c),u.sub(c),d.sub(f),g.sub(f);let R=1/(d.x*g.y-g.x*d.y);isFinite(R)&&(v.copy(h).multiplyScalar(g.y).addScaledVector(u,-d.y).multiplyScalar(R),m.copy(u).multiplyScalar(d.x).addScaledVector(h,-g.x).multiplyScalar(R),a[C].add(v),a[M].add(v),a[b].add(v),l[C].add(m),l[M].add(m),l[b].add(m))}let y=this.groups;y.length===0&&(y=[{start:0,count:t.count}]);for(let C=0,M=y.length;C<M;++C){let b=y[C],R=b.start,L=b.count;for(let D=R,z=R+L;D<z;D+=3)p(t.getX(D+0),t.getX(D+1),t.getX(D+2))}let x=new V,_=new V,S=new V,T=new V;function A(C){S.fromBufferAttribute(s,C),T.copy(S);let M=a[C];x.copy(M),x.sub(S.multiplyScalar(S.dot(M))).normalize(),_.crossVectors(T,M);let R=_.dot(l[C])<0?-1:1;o.setXYZW(C,x.x,x.y,x.z,R)}for(let C=0,M=y.length;C<M;++C){let b=y[C],R=b.start,L=b.count;for(let D=R,z=R+L;D<z;D+=3)A(t.getX(D+0)),A(t.getX(D+1)),A(t.getX(D+2))}}computeVertexNormals(){let t=this.index,e=this.getAttribute("position");if(e!==void 0){let n=this.getAttribute("normal");if(n===void 0)n=new Se(new Float32Array(e.count*3),3),this.setAttribute("normal",n);else for(let f=0,d=n.count;f<d;f++)n.setXYZ(f,0,0,0);let s=new V,r=new V,o=new V,a=new V,l=new V,c=new V,h=new V,u=new V;if(t)for(let f=0,d=t.count;f<d;f+=3){let g=t.getX(f+0),v=t.getX(f+1),m=t.getX(f+2);s.fromBufferAttribute(e,g),r.fromBufferAttribute(e,v),o.fromBufferAttribute(e,m),h.subVectors(o,r),u.subVectors(s,r),h.cross(u),a.fromBufferAttribute(n,g),l.fromBufferAttribute(n,v),c.fromBufferAttribute(n,m),a.add(h),l.add(h),c.add(h),n.setXYZ(g,a.x,a.y,a.z),n.setXYZ(v,l.x,l.y,l.z),n.setXYZ(m,c.x,c.y,c.z)}else for(let f=0,d=e.count;f<d;f+=3)s.fromBufferAttribute(e,f+0),r.fromBufferAttribute(e,f+1),o.fromBufferAttribute(e,f+2),h.subVectors(o,r),u.subVectors(s,r),h.cross(u),n.setXYZ(f+0,h.x,h.y,h.z),n.setXYZ(f+1,h.x,h.y,h.z),n.setXYZ(f+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let t=this.attributes.normal;for(let e=0,n=t.count;e<n;e++)Ie.fromBufferAttribute(t,e),Ie.normalize(),t.setXYZ(e,Ie.x,Ie.y,Ie.z)}toNonIndexed(){function t(a,l){let c=a.array,h=a.itemSize,u=a.normalized,f=new c.constructor(l.length*h),d=0,g=0;for(let v=0,m=l.length;v<m;v++){a.isInterleavedBufferAttribute?d=l[v]*a.data.stride+a.offset:d=l[v]*h;for(let p=0;p<h;p++)f[g++]=c[d++]}return new Se(f,h,u)}if(this.index===null)return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let e=new i,n=this.index.array,s=this.attributes;for(let a in s){let l=s[a],c=t(l,n);e.setAttribute(a,c)}let r=this.morphAttributes;for(let a in r){let l=[],c=r[a];for(let h=0,u=c.length;h<u;h++){let f=c[h],d=t(f,n);l.push(d)}e.morphAttributes[a]=l}e.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let a=0,l=o.length;a<l;a++){let c=o[a];e.addGroup(c.start,c.count,c.materialIndex)}return e}toJSON(){let t={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.type,this.name!==""&&(t.name=this.name),Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0){let l=this.parameters;for(let c in l)l[c]!==void 0&&(t[c]=l[c]);return t}t.data={attributes:{}};let e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});let n=this.attributes;for(let l in n){let c=n[l];t.data.attributes[l]=c.toJSON(t.data)}let s={},r=!1;for(let l in this.morphAttributes){let c=this.morphAttributes[l],h=[];for(let u=0,f=c.length;u<f;u++){let d=c[u];h.push(d.toJSON(t.data))}h.length>0&&(s[l]=h,r=!0)}r&&(t.data.morphAttributes=s,t.data.morphTargetsRelative=this.morphTargetsRelative);let o=this.groups;o.length>0&&(t.data.groups=JSON.parse(JSON.stringify(o)));let a=this.boundingSphere;return a!==null&&(t.data.boundingSphere=a.toJSON()),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let e={};this.name=t.name;let n=t.index;n!==null&&this.setIndex(n.clone());let s=t.attributes;for(let c in s){let h=s[c];this.setAttribute(c,h.clone(e))}let r=t.morphAttributes;for(let c in r){let h=[],u=r[c];for(let f=0,d=u.length;f<d;f++)h.push(u[f].clone(e));this.morphAttributes[c]=h}this.morphTargetsRelative=t.morphTargetsRelative;let o=t.groups;for(let c=0,h=o.length;c<h;c++){let u=o[c];this.addGroup(u.start,u.count,u.materialIndex)}let a=t.boundingBox;a!==null&&(this.boundingBox=a.clone());let l=t.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this}dispose(){this.dispatchEvent({type:"dispose"})}},wu=new we,Ni=new Uo,mo=new Ln,Tu=new V,go=new V,vo=new V,xo=new V,ic=new V,yo=new V,Eu=new V,_o=new V,ve=class extends pn{constructor(t=new Te,e=new dr){super(),this.isMesh=!0,this.type="Mesh",this.geometry=t,this.material=e,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),t.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=t.morphTargetInfluences.slice()),t.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary)),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}updateMorphTargets(){let e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){let s=e[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){let a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}getVertexPosition(t,e){let n=this.geometry,s=n.attributes.position,r=n.morphAttributes.position,o=n.morphTargetsRelative;e.fromBufferAttribute(s,t);let a=this.morphTargetInfluences;if(r&&a){yo.set(0,0,0);for(let l=0,c=r.length;l<c;l++){let h=a[l],u=r[l];h!==0&&(ic.fromBufferAttribute(u,t),o?yo.addScaledVector(ic,h):yo.addScaledVector(ic.sub(e),h))}e.add(yo)}return e}raycast(t,e){let n=this.geometry,s=this.material,r=this.matrixWorld;s!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),mo.copy(n.boundingSphere),mo.applyMatrix4(r),Ni.copy(t.ray).recast(t.near),!(mo.containsPoint(Ni.origin)===!1&&(Ni.intersectSphere(mo,Tu)===null||Ni.origin.distanceToSquared(Tu)>(t.far-t.near)**2))&&(wu.copy(r).invert(),Ni.copy(t.ray).applyMatrix4(wu),!(n.boundingBox!==null&&Ni.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(t,e,Ni)))}_computeIntersections(t,e,n){let s,r=this.geometry,o=this.material,a=r.index,l=r.attributes.position,c=r.attributes.uv,h=r.attributes.uv1,u=r.attributes.normal,f=r.groups,d=r.drawRange;if(a!==null)if(Array.isArray(o))for(let g=0,v=f.length;g<v;g++){let m=f[g],p=o[m.materialIndex],y=Math.max(m.start,d.start),x=Math.min(a.count,Math.min(m.start+m.count,d.start+d.count));for(let _=y,S=x;_<S;_+=3){let T=a.getX(_),A=a.getX(_+1),C=a.getX(_+2);s=Mo(this,p,t,n,c,h,u,T,A,C),s&&(s.faceIndex=Math.floor(_/3),s.face.materialIndex=m.materialIndex,e.push(s))}}else{let g=Math.max(0,d.start),v=Math.min(a.count,d.start+d.count);for(let m=g,p=v;m<p;m+=3){let y=a.getX(m),x=a.getX(m+1),_=a.getX(m+2);s=Mo(this,o,t,n,c,h,u,y,x,_),s&&(s.faceIndex=Math.floor(m/3),e.push(s))}}else if(l!==void 0)if(Array.isArray(o))for(let g=0,v=f.length;g<v;g++){let m=f[g],p=o[m.materialIndex],y=Math.max(m.start,d.start),x=Math.min(l.count,Math.min(m.start+m.count,d.start+d.count));for(let _=y,S=x;_<S;_+=3){let T=_,A=_+1,C=_+2;s=Mo(this,p,t,n,c,h,u,T,A,C),s&&(s.faceIndex=Math.floor(_/3),s.face.materialIndex=m.materialIndex,e.push(s))}}else{let g=Math.max(0,d.start),v=Math.min(l.count,d.start+d.count);for(let m=g,p=v;m<p;m+=3){let y=m,x=m+1,_=m+2;s=Mo(this,o,t,n,c,h,u,y,x,_),s&&(s.faceIndex=Math.floor(m/3),e.push(s))}}}};function Jp(i,t,e,n,s,r,o,a){let l;if(t.side===Ge?l=n.intersectTriangle(o,r,s,!0,a):l=n.intersectTriangle(s,r,o,t.side===$n,a),l===null)return null;_o.copy(a),_o.applyMatrix4(i.matrixWorld);let c=e.ray.origin.distanceTo(_o);return c<e.near||c>e.far?null:{distance:c,point:_o.clone(),object:i}}function Mo(i,t,e,n,s,r,o,a,l,c){i.getVertexPosition(a,go),i.getVertexPosition(l,vo),i.getVertexPosition(c,xo);let h=Jp(i,t,e,n,go,vo,xo,Eu);if(h){let u=new V;mi.getBarycoord(Eu,go,vo,xo,u),s&&(h.uv=mi.getInterpolatedAttribute(s,a,l,c,u,new qt)),r&&(h.uv1=mi.getInterpolatedAttribute(r,a,l,c,u,new qt)),o&&(h.normal=mi.getInterpolatedAttribute(o,a,l,c,u,new V),h.normal.dot(n.direction)>0&&h.normal.multiplyScalar(-1));let f={a,b:l,c,normal:new V,materialIndex:0};mi.getNormal(go,vo,xo,f.normal),h.face=f,h.barycoord=u}return h}var Rs=class i extends Te{constructor(t=1,e=1,n=1,s=1,r=1,o=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:e,depth:n,widthSegments:s,heightSegments:r,depthSegments:o};let a=this;s=Math.floor(s),r=Math.floor(r),o=Math.floor(o);let l=[],c=[],h=[],u=[],f=0,d=0;g("z","y","x",-1,-1,n,e,t,o,r,0),g("z","y","x",1,-1,n,e,-t,o,r,1),g("x","z","y",1,1,t,n,e,s,o,2),g("x","z","y",1,-1,t,n,-e,s,o,3),g("x","y","z",1,-1,t,e,n,s,r,4),g("x","y","z",-1,-1,t,e,-n,s,r,5),this.setIndex(l),this.setAttribute("position",new ce(c,3)),this.setAttribute("normal",new ce(h,3)),this.setAttribute("uv",new ce(u,2));function g(v,m,p,y,x,_,S,T,A,C,M){let b=_/A,R=S/C,L=_/2,D=S/2,z=T/2,F=A+1,k=C+1,q=0,N=0,J=new V;for(let tt=0;tt<k;tt++){let lt=tt*R-D;for(let mt=0;mt<F;mt++){let Et=mt*b-L;J[v]=Et*y,J[m]=lt*x,J[p]=z,c.push(J.x,J.y,J.z),J[v]=0,J[m]=0,J[p]=T>0?1:-1,h.push(J.x,J.y,J.z),u.push(mt/A),u.push(1-tt/C),q+=1}}for(let tt=0;tt<C;tt++)for(let lt=0;lt<A;lt++){let mt=f+lt+F*tt,Et=f+lt+F*(tt+1),kt=f+(lt+1)+F*(tt+1),Ut=f+(lt+1)+F*tt;l.push(mt,Et,Ut),l.push(Et,kt,Ut),N+=6}a.addGroup(d,N,M),d+=N,f+=q}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}};function qi(i){let t={};for(let e in i){t[e]={};for(let n in i[e]){let s=i[e][n];s&&(s.isColor||s.isMatrix3||s.isMatrix4||s.isVector2||s.isVector3||s.isVector4||s.isTexture||s.isQuaternion)?s.isRenderTargetTexture?(console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][n]=null):t[e][n]=s.clone():Array.isArray(s)?t[e][n]=s.slice():t[e][n]=s}}return t}function ke(i){let t={};for(let e=0;e<i.length;e++){let n=qi(i[e]);for(let s in n)t[s]=n[s]}return t}function $p(i){let t=[];for(let e=0;e<i.length;e++)t.push(i[e].clone());return t}function Rc(i){let t=i.getRenderTarget();return t===null?i.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:$t.workingColorSpace}var Mf={clone:qi,merge:ke},Kp=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,jp=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,ye=class extends Hi{constructor(t){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=Kp,this.fragmentShader=jp,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,t!==void 0&&this.setValues(t)}copy(t){return super.copy(t),this.fragmentShader=t.fragmentShader,this.vertexShader=t.vertexShader,this.uniforms=qi(t.uniforms),this.uniformsGroups=$p(t.uniformsGroups),this.defines=Object.assign({},t.defines),this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.fog=t.fog,this.lights=t.lights,this.clipping=t.clipping,this.extensions=Object.assign({},t.extensions),this.glslVersion=t.glslVersion,this}toJSON(t){let e=super.toJSON(t);e.glslVersion=this.glslVersion,e.uniforms={};for(let s in this.uniforms){let o=this.uniforms[s].value;o&&o.isTexture?e.uniforms[s]={type:"t",value:o.toJSON(t).uuid}:o&&o.isColor?e.uniforms[s]={type:"c",value:o.getHex()}:o&&o.isVector2?e.uniforms[s]={type:"v2",value:o.toArray()}:o&&o.isVector3?e.uniforms[s]={type:"v3",value:o.toArray()}:o&&o.isVector4?e.uniforms[s]={type:"v4",value:o.toArray()}:o&&o.isMatrix3?e.uniforms[s]={type:"m3",value:o.toArray()}:o&&o.isMatrix4?e.uniforms[s]={type:"m4",value:o.toArray()}:e.uniforms[s]={value:o}}Object.keys(this.defines).length>0&&(e.defines=this.defines),e.vertexShader=this.vertexShader,e.fragmentShader=this.fragmentShader,e.lights=this.lights,e.clipping=this.clipping;let n={};for(let s in this.extensions)this.extensions[s]===!0&&(n[s]=!0);return Object.keys(n).length>0&&(e.extensions=n),e}},gr=class extends pn{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new we,this.projectionMatrix=new we,this.projectionMatrixInverse=new we,this.coordinateSystem=_n,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(t,e){return super.copy(t,e),this.matrixWorldInverse.copy(t.matrixWorldInverse),this.projectionMatrix.copy(t.projectionMatrix),this.projectionMatrixInverse.copy(t.projectionMatrixInverse),this.coordinateSystem=t.coordinateSystem,this}getWorldDirection(t){return super.getWorldDirection(t).negate()}updateMatrixWorld(t){super.updateMatrixWorld(t),this.matrixWorldInverse.copy(this.matrixWorld).invert()}updateWorldMatrix(t,e){super.updateWorldMatrix(t,e),this.matrixWorldInverse.copy(this.matrixWorld).invert()}clone(){return new this.constructor().copy(this)}},pi=new V,Au=new qt,Cu=new qt,Ne=class extends gr{constructor(t=50,e=1,n=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=t,this.zoom=1,this.near=n,this.far=s,this.focus=10,this.aspect=e,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.fov=t.fov,this.zoom=t.zoom,this.near=t.near,this.far=t.far,this.focus=t.focus,this.aspect=t.aspect,this.view=t.view===null?null:Object.assign({},t.view),this.filmGauge=t.filmGauge,this.filmOffset=t.filmOffset,this}setFocalLength(t){let e=.5*this.getFilmHeight()/t;this.fov=Io*2*Math.atan(e),this.updateProjectionMatrix()}getFocalLength(){let t=Math.tan(Nl*.5*this.fov);return .5*this.getFilmHeight()/t}getEffectiveFOV(){return Io*2*Math.atan(Math.tan(Nl*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(t,e,n){pi.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),e.set(pi.x,pi.y).multiplyScalar(-t/pi.z),pi.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(pi.x,pi.y).multiplyScalar(-t/pi.z)}getViewSize(t,e){return this.getViewBounds(t,Au,Cu),e.subVectors(Cu,Au)}setViewOffset(t,e,n,s,r,o){this.aspect=t/e,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=this.near,e=t*Math.tan(Nl*.5*this.fov)/this.zoom,n=2*e,s=this.aspect*n,r=-.5*s,o=this.view;if(this.view!==null&&this.view.enabled){let l=o.fullWidth,c=o.fullHeight;r+=o.offsetX*s/l,e-=o.offsetY*n/c,s*=o.width/l,n*=o.height/c}let a=this.filmOffset;a!==0&&(r+=t*a/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,e,e-n,t,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.fov=this.fov,e.object.zoom=this.zoom,e.object.near=this.near,e.object.far=this.far,e.object.focus=this.focus,e.object.aspect=this.aspect,this.view!==null&&(e.object.view=Object.assign({},this.view)),e.object.filmGauge=this.filmGauge,e.object.filmOffset=this.filmOffset,e}},bs=-90,Ss=1,Fo=class extends pn{constructor(t,e,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let s=new Ne(bs,Ss,t,e);s.layers=this.layers,this.add(s);let r=new Ne(bs,Ss,t,e);r.layers=this.layers,this.add(r);let o=new Ne(bs,Ss,t,e);o.layers=this.layers,this.add(o);let a=new Ne(bs,Ss,t,e);a.layers=this.layers,this.add(a);let l=new Ne(bs,Ss,t,e);l.layers=this.layers,this.add(l);let c=new Ne(bs,Ss,t,e);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let t=this.coordinateSystem,e=this.children.concat(),[n,s,r,o,a,l]=e;for(let c of e)this.remove(c);if(t===_n)n.up.set(0,1,0),n.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),o.up.set(0,0,1),o.lookAt(0,-1,0),a.up.set(0,1,0),a.lookAt(0,0,1),l.up.set(0,1,0),l.lookAt(0,0,-1);else if(t===cr)n.up.set(0,-1,0),n.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),o.up.set(0,0,-1),o.lookAt(0,-1,0),a.up.set(0,-1,0),a.lookAt(0,0,1),l.up.set(0,-1,0),l.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+t);for(let c of e)this.add(c),c.updateMatrixWorld()}update(t,e){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:s}=this;this.coordinateSystem!==t.coordinateSystem&&(this.coordinateSystem=t.coordinateSystem,this.updateCoordinateSystem());let[r,o,a,l,c,h]=this.children,u=t.getRenderTarget(),f=t.getActiveCubeFace(),d=t.getActiveMipmapLevel(),g=t.xr.enabled;t.xr.enabled=!1;let v=n.texture.generateMipmaps;n.texture.generateMipmaps=!1,t.setRenderTarget(n,0,s),t.render(e,r),t.setRenderTarget(n,1,s),t.render(e,o),t.setRenderTarget(n,2,s),t.render(e,a),t.setRenderTarget(n,3,s),t.render(e,l),t.setRenderTarget(n,4,s),t.render(e,c),n.texture.generateMipmaps=v,t.setRenderTarget(n,5,s),t.render(e,h),t.setRenderTarget(u,f,d),t.xr.enabled=g,n.texture.needsPMREMUpdate=!0}},vr=class extends ze{constructor(t=[],e=Wi,n,s,r,o,a,l,c,h){super(t,e,n,s,r,o,a,l,c,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(t){this.image=t}},No=class extends Pn{constructor(t=1,e={}){super(t,t,e),this.isWebGLCubeRenderTarget=!0;let n={width:t,height:t,depth:1},s=[n,n,n,n,n,n];this.texture=new vr(s),this._setTextureOptions(e),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(t,e){this.texture.type=e.type,this.texture.colorSpace=e.colorSpace,this.texture.generateMipmaps=e.generateMipmaps,this.texture.minFilter=e.minFilter,this.texture.magFilter=e.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},s=new Rs(5,5,5),r=new ye({name:"CubemapFromEquirect",uniforms:qi(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:Ge,blending:Qn});r.uniforms.tEquirect.value=e;let o=new ve(s,r),a=e.minFilter;return e.minFilter===Un&&(e.minFilter=He),new Fo(1,10,this).update(t,o),e.minFilter=a,o.geometry.dispose(),o.material.dispose(),this}clear(t,e=!0,n=!0,s=!0){let r=t.getRenderTarget();for(let o=0;o<6;o++)t.setRenderTarget(this,o),t.clear(e,n,s);t.setRenderTarget(r)}},Mn=class extends pn{constructor(){super(),this.isGroup=!0,this.type="Group"}},Qp={type:"move"},Is=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Mn,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Mn,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new V,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new V),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Mn,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new V,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new V),this._grip}dispatchEvent(t){return this._targetRay!==null&&this._targetRay.dispatchEvent(t),this._grip!==null&&this._grip.dispatchEvent(t),this._hand!==null&&this._hand.dispatchEvent(t),this}connect(t){if(t&&t.hand){let e=this._hand;if(e)for(let n of t.hand.values())this._getHandJoint(e,n)}return this.dispatchEvent({type:"connected",data:t}),this}disconnect(t){return this.dispatchEvent({type:"disconnected",data:t}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(t,e,n){let s=null,r=null,o=null,a=this._targetRay,l=this._grip,c=this._hand;if(t&&e.session.visibilityState!=="visible-blurred"){if(c&&t.hand){o=!0;for(let v of t.hand.values()){let m=e.getJointPose(v,n),p=this._getHandJoint(c,v);m!==null&&(p.matrix.fromArray(m.transform.matrix),p.matrix.decompose(p.position,p.rotation,p.scale),p.matrixWorldNeedsUpdate=!0,p.jointRadius=m.radius),p.visible=m!==null}let h=c.joints["index-finger-tip"],u=c.joints["thumb-tip"],f=h.position.distanceTo(u.position),d=.02,g=.005;c.inputState.pinching&&f>d+g?(c.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:t.handedness,target:this})):!c.inputState.pinching&&f<=d-g&&(c.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:t.handedness,target:this}))}else l!==null&&t.gripSpace&&(r=e.getPose(t.gripSpace,n),r!==null&&(l.matrix.fromArray(r.transform.matrix),l.matrix.decompose(l.position,l.rotation,l.scale),l.matrixWorldNeedsUpdate=!0,r.linearVelocity?(l.hasLinearVelocity=!0,l.linearVelocity.copy(r.linearVelocity)):l.hasLinearVelocity=!1,r.angularVelocity?(l.hasAngularVelocity=!0,l.angularVelocity.copy(r.angularVelocity)):l.hasAngularVelocity=!1));a!==null&&(s=e.getPose(t.targetRaySpace,n),s===null&&r!==null&&(s=r),s!==null&&(a.matrix.fromArray(s.transform.matrix),a.matrix.decompose(a.position,a.rotation,a.scale),a.matrixWorldNeedsUpdate=!0,s.linearVelocity?(a.hasLinearVelocity=!0,a.linearVelocity.copy(s.linearVelocity)):a.hasLinearVelocity=!1,s.angularVelocity?(a.hasAngularVelocity=!0,a.angularVelocity.copy(s.angularVelocity)):a.hasAngularVelocity=!1,this.dispatchEvent(Qp)))}return a!==null&&(a.visible=s!==null),l!==null&&(l.visible=r!==null),c!==null&&(c.visible=o!==null),this}_getHandJoint(t,e){if(t.joints[e.jointName]===void 0){let n=new Mn;n.matrixAutoUpdate=!1,n.visible=!1,t.joints[e.jointName]=n,t.add(n)}return t.joints[e.jointName]}};var xr=class extends pn{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new dn,this.environmentIntensity=1,this.environmentRotation=new dn,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(t,e){return super.copy(t,e),t.background!==null&&(this.background=t.background.clone()),t.environment!==null&&(this.environment=t.environment.clone()),t.fog!==null&&(this.fog=t.fog.clone()),this.backgroundBlurriness=t.backgroundBlurriness,this.backgroundIntensity=t.backgroundIntensity,this.backgroundRotation.copy(t.backgroundRotation),this.environmentIntensity=t.environmentIntensity,this.environmentRotation.copy(t.environmentRotation),t.overrideMaterial!==null&&(this.overrideMaterial=t.overrideMaterial.clone()),this.matrixAutoUpdate=t.matrixAutoUpdate,this}toJSON(t){let e=super.toJSON(t);return this.fog!==null&&(e.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(e.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(e.object.backgroundIntensity=this.backgroundIntensity),e.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(e.object.environmentIntensity=this.environmentIntensity),e.object.environmentRotation=this.environmentRotation.toArray(),e}},zo=class{constructor(t,e){this.isInterleavedBuffer=!0,this.array=t,this.stride=e,this.count=t!==void 0?t.length/e:0,this.usage=Ro,this.updateRanges=[],this.version=0,this.uuid=vi()}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.array=new t.array.constructor(t.array),this.count=t.count,this.stride=t.stride,this.usage=t.usage,this}copyAt(t,e,n){t*=this.stride,n*=e.stride;for(let s=0,r=this.stride;s<r;s++)this.array[t+s]=e.array[n+s];return this}set(t,e=0){return this.array.set(t,e),this}clone(t){t.arrayBuffers===void 0&&(t.arrayBuffers={}),this.array.buffer._uuid===void 0&&(this.array.buffer._uuid=vi()),t.arrayBuffers[this.array.buffer._uuid]===void 0&&(t.arrayBuffers[this.array.buffer._uuid]=this.array.slice(0).buffer);let e=new this.array.constructor(t.arrayBuffers[this.array.buffer._uuid]),n=new this.constructor(e,this.stride);return n.setUsage(this.usage),n}onUpload(t){return this.onUploadCallback=t,this}toJSON(t){return t.arrayBuffers===void 0&&(t.arrayBuffers={}),this.array.buffer._uuid===void 0&&(this.array.buffer._uuid=vi()),t.arrayBuffers[this.array.buffer._uuid]===void 0&&(t.arrayBuffers[this.array.buffer._uuid]=Array.from(new Uint32Array(this.array.buffer))),{uuid:this.uuid,buffer:this.array.buffer._uuid,type:this.array.constructor.name,stride:this.stride}}},Ve=new V,Ps=class i{constructor(t,e,n,s=!1){this.isInterleavedBufferAttribute=!0,this.name="",this.data=t,this.itemSize=e,this.offset=n,this.normalized=s}get count(){return this.data.count}get array(){return this.data.array}set needsUpdate(t){this.data.needsUpdate=t}applyMatrix4(t){for(let e=0,n=this.data.count;e<n;e++)Ve.fromBufferAttribute(this,e),Ve.applyMatrix4(t),this.setXYZ(e,Ve.x,Ve.y,Ve.z);return this}applyNormalMatrix(t){for(let e=0,n=this.count;e<n;e++)Ve.fromBufferAttribute(this,e),Ve.applyNormalMatrix(t),this.setXYZ(e,Ve.x,Ve.y,Ve.z);return this}transformDirection(t){for(let e=0,n=this.count;e<n;e++)Ve.fromBufferAttribute(this,e),Ve.transformDirection(t),this.setXYZ(e,Ve.x,Ve.y,Ve.z);return this}getComponent(t,e){let n=this.array[t*this.data.stride+this.offset+e];return this.normalized&&(n=In(n,this.array)),n}setComponent(t,e,n){return this.normalized&&(n=oe(n,this.array)),this.data.array[t*this.data.stride+this.offset+e]=n,this}setX(t,e){return this.normalized&&(e=oe(e,this.array)),this.data.array[t*this.data.stride+this.offset]=e,this}setY(t,e){return this.normalized&&(e=oe(e,this.array)),this.data.array[t*this.data.stride+this.offset+1]=e,this}setZ(t,e){return this.normalized&&(e=oe(e,this.array)),this.data.array[t*this.data.stride+this.offset+2]=e,this}setW(t,e){return this.normalized&&(e=oe(e,this.array)),this.data.array[t*this.data.stride+this.offset+3]=e,this}getX(t){let e=this.data.array[t*this.data.stride+this.offset];return this.normalized&&(e=In(e,this.array)),e}getY(t){let e=this.data.array[t*this.data.stride+this.offset+1];return this.normalized&&(e=In(e,this.array)),e}getZ(t){let e=this.data.array[t*this.data.stride+this.offset+2];return this.normalized&&(e=In(e,this.array)),e}getW(t){let e=this.data.array[t*this.data.stride+this.offset+3];return this.normalized&&(e=In(e,this.array)),e}setXY(t,e,n){return t=t*this.data.stride+this.offset,this.normalized&&(e=oe(e,this.array),n=oe(n,this.array)),this.data.array[t+0]=e,this.data.array[t+1]=n,this}setXYZ(t,e,n,s){return t=t*this.data.stride+this.offset,this.normalized&&(e=oe(e,this.array),n=oe(n,this.array),s=oe(s,this.array)),this.data.array[t+0]=e,this.data.array[t+1]=n,this.data.array[t+2]=s,this}setXYZW(t,e,n,s,r){return t=t*this.data.stride+this.offset,this.normalized&&(e=oe(e,this.array),n=oe(n,this.array),s=oe(s,this.array),r=oe(r,this.array)),this.data.array[t+0]=e,this.data.array[t+1]=n,this.data.array[t+2]=s,this.data.array[t+3]=r,this}clone(t){if(t===void 0){console.log("THREE.InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.");let e=[];for(let n=0;n<this.count;n++){let s=n*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)e.push(this.data.array[s+r])}return new Se(new this.array.constructor(e),this.itemSize,this.normalized)}else return t.interleavedBuffers===void 0&&(t.interleavedBuffers={}),t.interleavedBuffers[this.data.uuid]===void 0&&(t.interleavedBuffers[this.data.uuid]=this.data.clone(t)),new i(t.interleavedBuffers[this.data.uuid],this.itemSize,this.offset,this.normalized)}toJSON(t){if(t===void 0){console.log("THREE.InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.");let e=[];for(let n=0;n<this.count;n++){let s=n*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)e.push(this.data.array[s+r])}return{itemSize:this.itemSize,type:this.array.constructor.name,array:e,normalized:this.normalized}}else return t.interleavedBuffers===void 0&&(t.interleavedBuffers={}),t.interleavedBuffers[this.data.uuid]===void 0&&(t.interleavedBuffers[this.data.uuid]=this.data.toJSON(t)),{isInterleavedBufferAttribute:!0,itemSize:this.itemSize,data:this.data.uuid,offset:this.offset,normalized:this.normalized}}};var yr=class extends ze{constructor(t=null,e=1,n=1,s,r,o,a,l,c=$e,h=$e,u,f){super(null,o,a,l,c,h,s,r,u,f),this.isDataTexture=!0,this.image={data:t,width:e,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var sc=new V,t0=new V,e0=new Ht,Rn=class{constructor(t=new V(1,0,0),e=0){this.isPlane=!0,this.normal=t,this.constant=e}set(t,e){return this.normal.copy(t),this.constant=e,this}setComponents(t,e,n,s){return this.normal.set(t,e,n),this.constant=s,this}setFromNormalAndCoplanarPoint(t,e){return this.normal.copy(t),this.constant=-e.dot(this.normal),this}setFromCoplanarPoints(t,e,n){let s=sc.subVectors(n,e).cross(t0.subVectors(t,e)).normalize();return this.setFromNormalAndCoplanarPoint(s,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){let t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,e){return e.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,e){let n=t.delta(sc),s=this.normal.dot(n);if(s===0)return this.distanceToPoint(t.start)===0?e.copy(t.start):null;let r=-(t.start.dot(this.normal)+this.constant)/s;return r<0||r>1?null:e.copy(t.start).addScaledVector(n,r)}intersectsLine(t){let e=this.distanceToPoint(t.start),n=this.distanceToPoint(t.end);return e<0&&n>0||n<0&&e>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,e){let n=e||e0.getNormalMatrix(t),s=this.coplanarPoint(sc).applyMatrix4(t),r=this.normal.applyMatrix3(n).normalize();return this.constant=-s.dot(r),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}},zi=new Ln,n0=new qt(.5,.5),bo=new V,_r=class{constructor(t=new Rn,e=new Rn,n=new Rn,s=new Rn,r=new Rn,o=new Rn){this.planes=[t,e,n,s,r,o]}set(t,e,n,s,r,o){let a=this.planes;return a[0].copy(t),a[1].copy(e),a[2].copy(n),a[3].copy(s),a[4].copy(r),a[5].copy(o),this}copy(t){let e=this.planes;for(let n=0;n<6;n++)e[n].copy(t.planes[n]);return this}setFromProjectionMatrix(t,e=_n,n=!1){let s=this.planes,r=t.elements,o=r[0],a=r[1],l=r[2],c=r[3],h=r[4],u=r[5],f=r[6],d=r[7],g=r[8],v=r[9],m=r[10],p=r[11],y=r[12],x=r[13],_=r[14],S=r[15];if(s[0].setComponents(c-o,d-h,p-g,S-y).normalize(),s[1].setComponents(c+o,d+h,p+g,S+y).normalize(),s[2].setComponents(c+a,d+u,p+v,S+x).normalize(),s[3].setComponents(c-a,d-u,p-v,S-x).normalize(),n)s[4].setComponents(l,f,m,_).normalize(),s[5].setComponents(c-l,d-f,p-m,S-_).normalize();else if(s[4].setComponents(c-l,d-f,p-m,S-_).normalize(),e===_n)s[5].setComponents(c+l,d+f,p+m,S+_).normalize();else if(e===cr)s[5].setComponents(l,f,m,_).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+e);return this}intersectsObject(t){if(t.boundingSphere!==void 0)t.boundingSphere===null&&t.computeBoundingSphere(),zi.copy(t.boundingSphere).applyMatrix4(t.matrixWorld);else{let e=t.geometry;e.boundingSphere===null&&e.computeBoundingSphere(),zi.copy(e.boundingSphere).applyMatrix4(t.matrixWorld)}return this.intersectsSphere(zi)}intersectsSprite(t){zi.center.set(0,0,0);let e=n0.distanceTo(t.center);return zi.radius=.7071067811865476+e,zi.applyMatrix4(t.matrixWorld),this.intersectsSphere(zi)}intersectsSphere(t){let e=this.planes,n=t.center,s=-t.radius;for(let r=0;r<6;r++)if(e[r].distanceToPoint(n)<s)return!1;return!0}intersectsBox(t){let e=this.planes;for(let n=0;n<6;n++){let s=e[n];if(bo.x=s.normal.x>0?t.max.x:t.min.x,bo.y=s.normal.y>0?t.max.y:t.min.y,bo.z=s.normal.z>0?t.max.z:t.min.z,s.distanceToPoint(bo)<0)return!1}return!0}containsPoint(t){let e=this.planes;for(let n=0;n<6;n++)if(e[n].distanceToPoint(t)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}};var Mr=class extends ze{constructor(t,e,n=bi,s,r,o,a=$e,l=$e,c,h=Es,u=1){if(h!==Es&&h!==Fs)throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");let f={width:t,height:e,depth:u};super(f,s,r,o,a,l,h,n,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(t){return super.copy(t),this.source=new Cs(Object.assign({},t.image)),this.compareFunction=t.compareFunction,this}toJSON(t){let e=super.toJSON(t);return this.compareFunction!==null&&(e.compareFunction=this.compareFunction),e}},br=class extends ze{constructor(t=null){super(),this.sourceTexture=t,this.isExternalTexture=!0}copy(t){return super.copy(t),this.sourceTexture=t.sourceTexture,this}};var ko=class i extends Te{constructor(t=[],e=[],n=1,s=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:t,indices:e,radius:n,detail:s};let r=[],o=[];a(s),c(n),h(),this.setAttribute("position",new ce(r,3)),this.setAttribute("normal",new ce(r.slice(),3)),this.setAttribute("uv",new ce(o,2)),s===0?this.computeVertexNormals():this.normalizeNormals();function a(y){let x=new V,_=new V,S=new V;for(let T=0;T<e.length;T+=3)d(e[T+0],x),d(e[T+1],_),d(e[T+2],S),l(x,_,S,y)}function l(y,x,_,S){let T=S+1,A=[];for(let C=0;C<=T;C++){A[C]=[];let M=y.clone().lerp(_,C/T),b=x.clone().lerp(_,C/T),R=T-C;for(let L=0;L<=R;L++)L===0&&C===T?A[C][L]=M:A[C][L]=M.clone().lerp(b,L/R)}for(let C=0;C<T;C++)for(let M=0;M<2*(T-C)-1;M++){let b=Math.floor(M/2);M%2===0?(f(A[C][b+1]),f(A[C+1][b]),f(A[C][b])):(f(A[C][b+1]),f(A[C+1][b+1]),f(A[C+1][b]))}}function c(y){let x=new V;for(let _=0;_<r.length;_+=3)x.x=r[_+0],x.y=r[_+1],x.z=r[_+2],x.normalize().multiplyScalar(y),r[_+0]=x.x,r[_+1]=x.y,r[_+2]=x.z}function h(){let y=new V;for(let x=0;x<r.length;x+=3){y.x=r[x+0],y.y=r[x+1],y.z=r[x+2];let _=m(y)/2/Math.PI+.5,S=p(y)/Math.PI+.5;o.push(_,1-S)}g(),u()}function u(){for(let y=0;y<o.length;y+=6){let x=o[y+0],_=o[y+2],S=o[y+4],T=Math.max(x,_,S),A=Math.min(x,_,S);T>.9&&A<.1&&(x<.2&&(o[y+0]+=1),_<.2&&(o[y+2]+=1),S<.2&&(o[y+4]+=1))}}function f(y){r.push(y.x,y.y,y.z)}function d(y,x){let _=y*3;x.x=t[_+0],x.y=t[_+1],x.z=t[_+2]}function g(){let y=new V,x=new V,_=new V,S=new V,T=new qt,A=new qt,C=new qt;for(let M=0,b=0;M<r.length;M+=9,b+=6){y.set(r[M+0],r[M+1],r[M+2]),x.set(r[M+3],r[M+4],r[M+5]),_.set(r[M+6],r[M+7],r[M+8]),T.set(o[b+0],o[b+1]),A.set(o[b+2],o[b+3]),C.set(o[b+4],o[b+5]),S.copy(y).add(x).add(_).divideScalar(3);let R=m(S);v(T,b+0,y,R),v(A,b+2,x,R),v(C,b+4,_,R)}}function v(y,x,_,S){S<0&&y.x===1&&(o[x]=y.x-1),_.x===0&&_.z===0&&(o[x]=S/2/Math.PI+.5)}function m(y){return Math.atan2(y.z,-y.x)}function p(y){return Math.atan2(-y.y,Math.sqrt(y.x*y.x+y.z*y.z))}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.vertices,t.indices,t.radius,t.details)}},Sr=class i extends ko{constructor(t=1,e=0){let n=(1+Math.sqrt(5))/2,s=1/n,r=[-1,-1,-1,-1,-1,1,-1,1,-1,-1,1,1,1,-1,-1,1,-1,1,1,1,-1,1,1,1,0,-s,-n,0,-s,n,0,s,-n,0,s,n,-s,-n,0,-s,n,0,s,-n,0,s,n,0,-n,0,-s,n,0,-s,-n,0,s,n,0,s],o=[3,11,7,3,7,15,3,15,13,7,19,17,7,17,6,7,6,15,17,4,8,17,8,10,17,10,6,8,0,16,8,16,2,8,2,10,0,12,1,0,1,18,0,18,16,6,10,2,6,2,13,6,13,15,2,16,18,2,18,3,2,3,13,18,1,9,18,9,11,18,11,3,4,14,12,4,12,0,4,0,8,11,9,5,11,5,19,11,19,7,19,5,14,19,14,4,19,4,17,1,12,14,1,14,5,1,5,9];super(r,o,t,e),this.type="DodecahedronGeometry",this.parameters={radius:t,detail:e}}static fromJSON(t){return new i(t.radius,t.detail)}};var jn=class i extends Te{constructor(t=1,e=1,n=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:t,height:e,widthSegments:n,heightSegments:s};let r=t/2,o=e/2,a=Math.floor(n),l=Math.floor(s),c=a+1,h=l+1,u=t/a,f=e/l,d=[],g=[],v=[],m=[];for(let p=0;p<h;p++){let y=p*f-o;for(let x=0;x<c;x++){let _=x*u-r;g.push(_,-y,0),v.push(0,0,1),m.push(x/a),m.push(1-p/l)}}for(let p=0;p<l;p++)for(let y=0;y<a;y++){let x=y+c*p,_=y+c*(p+1),S=y+1+c*(p+1),T=y+1+c*p;d.push(x,_,T),d.push(_,S,T)}this.setIndex(d),this.setAttribute("position",new ce(g,3)),this.setAttribute("normal",new ce(v,3)),this.setAttribute("uv",new ce(m,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.width,t.height,t.widthSegments,t.heightSegments)}};var Oo=class extends Hi{constructor(t){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=af,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(t)}copy(t){return super.copy(t),this.depthPacking=t.depthPacking,this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this}},Bo=class extends Hi{constructor(t){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(t)}copy(t){return super.copy(t),this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this}};function So(i,t){return!i||i.constructor===t?i:typeof t.BYTES_PER_ELEMENT=="number"?new t(i):Array.prototype.slice.call(i)}function i0(i){return ArrayBuffer.isView(i)&&!(i instanceof DataView)}var Gi=class{constructor(t,e,n,s){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=s!==void 0?s:new e.constructor(n),this.sampleValues=e,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(t){let e=this.parameterPositions,n=this._cachedIndex,s=e[n],r=e[n-1];n:{t:{let o;e:{i:if(!(t<s)){for(let a=n+2;;){if(s===void 0){if(t<r)break i;return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(r=s,s=e[++n],t<s)break t}o=e.length;break e}if(!(t>=r)){let a=e[1];t<a&&(n=2,r=a);for(let l=n-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===l)break;if(s=r,r=e[--n-1],t>=r)break t}o=n,n=0;break e}break n}for(;n<o;){let a=n+o>>>1;t<e[a]?o=a:n=a+1}if(s=e[n],r=e[n-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(s===void 0)return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,r,s)}return this.interpolate_(n,r,t,s)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){let e=this.resultBuffer,n=this.sampleValues,s=this.valueSize,r=t*s;for(let o=0;o!==s;++o)e[o]=n[r+o];return e}interpolate_(){throw new Error("call to abstract method")}intervalChanged_(){}},Vo=class extends Gi{constructor(t,e,n,s){super(t,e,n,s),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:rc,endingEnd:rc}}intervalChanged_(t,e,n){let s=this.parameterPositions,r=t-2,o=t+1,a=s[r],l=s[o];if(a===void 0)switch(this.getSettings_().endingStart){case oc:r=t,a=2*e-n;break;case ac:r=s.length-2,a=e+s[r]-s[r+1];break;default:r=t,a=n}if(l===void 0)switch(this.getSettings_().endingEnd){case oc:o=t,l=2*n-e;break;case ac:o=1,l=n+s[1]-s[0];break;default:o=t-1,l=e}let c=(n-e)*.5,h=this.valueSize;this._weightPrev=c/(e-a),this._weightNext=c/(l-n),this._offsetPrev=r*h,this._offsetNext=o*h}interpolate_(t,e,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=t*a,c=l-a,h=this._offsetPrev,u=this._offsetNext,f=this._weightPrev,d=this._weightNext,g=(n-e)/(s-e),v=g*g,m=v*g,p=-f*m+2*f*v-f*g,y=(1+f)*m+(-1.5-2*f)*v+(-.5+f)*g+1,x=(-1-d)*m+(1.5+d)*v+.5*g,_=d*m-d*v;for(let S=0;S!==a;++S)r[S]=p*o[h+S]+y*o[c+S]+x*o[l+S]+_*o[u+S];return r}},Ho=class extends Gi{constructor(t,e,n,s){super(t,e,n,s)}interpolate_(t,e,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=t*a,c=l-a,h=(n-e)/(s-e),u=1-h;for(let f=0;f!==a;++f)r[f]=o[c+f]*u+o[l+f]*h;return r}},Go=class extends Gi{constructor(t,e,n,s){super(t,e,n,s)}interpolate_(t){return this.copySampleValue_(t-1)}},rn=class{constructor(t,e,n,s){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=So(e,this.TimeBufferType),this.values=So(n,this.ValueBufferType),this.setInterpolation(s||this.DefaultInterpolation)}static toJSON(t){let e=t.constructor,n;if(e.toJSON!==this.toJSON)n=e.toJSON(t);else{n={name:t.name,times:So(t.times,Array),values:So(t.values,Array)};let s=t.getInterpolation();s!==t.DefaultInterpolation&&(n.interpolation=s)}return n.type=t.ValueTypeName,n}InterpolantFactoryMethodDiscrete(t){return new Go(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new Ho(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new Vo(this.times,this.values,this.getValueSize(),t)}setInterpolation(t){let e;switch(t){case ar:e=this.InterpolantFactoryMethodDiscrete;break;case Co:e=this.InterpolantFactoryMethodLinear;break;case wo:e=this.InterpolantFactoryMethodSmooth;break}if(e===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return console.warn("THREE.KeyframeTrack:",n),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return ar;case this.InterpolantFactoryMethodLinear:return Co;case this.InterpolantFactoryMethodSmooth:return wo}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){let e=this.times;for(let n=0,s=e.length;n!==s;++n)e[n]+=t}return this}scale(t){if(t!==1){let e=this.times;for(let n=0,s=e.length;n!==s;++n)e[n]*=t}return this}trim(t,e){let n=this.times,s=n.length,r=0,o=s-1;for(;r!==s&&n[r]<t;)++r;for(;o!==-1&&n[o]>e;)--o;if(++o,r!==0||o!==s){r>=o&&(o=Math.max(o,1),r=o-1);let a=this.getValueSize();this.times=n.slice(r,o),this.values=this.values.slice(r*a,o*a)}return this}validate(){let t=!0,e=this.getValueSize();e-Math.floor(e)!==0&&(console.error("THREE.KeyframeTrack: Invalid value size in track.",this),t=!1);let n=this.times,s=this.values,r=n.length;r===0&&(console.error("THREE.KeyframeTrack: Track is empty.",this),t=!1);let o=null;for(let a=0;a!==r;a++){let l=n[a];if(typeof l=="number"&&isNaN(l)){console.error("THREE.KeyframeTrack: Time is not a valid number.",this,a,l),t=!1;break}if(o!==null&&o>l){console.error("THREE.KeyframeTrack: Out of order keys.",this,a,l,o),t=!1;break}o=l}if(s!==void 0&&i0(s))for(let a=0,l=s.length;a!==l;++a){let c=s[a];if(isNaN(c)){console.error("THREE.KeyframeTrack: Value is not a valid number.",this,a,c),t=!1;break}}return t}optimize(){let t=this.times.slice(),e=this.values.slice(),n=this.getValueSize(),s=this.getInterpolation()===wo,r=t.length-1,o=1;for(let a=1;a<r;++a){let l=!1,c=t[a],h=t[a+1];if(c!==h&&(a!==1||c!==t[0]))if(s)l=!0;else{let u=a*n,f=u-n,d=u+n;for(let g=0;g!==n;++g){let v=e[u+g];if(v!==e[f+g]||v!==e[d+g]){l=!0;break}}}if(l){if(a!==o){t[o]=t[a];let u=a*n,f=o*n;for(let d=0;d!==n;++d)e[f+d]=e[u+d]}++o}}if(r>0){t[o]=t[r];for(let a=r*n,l=o*n,c=0;c!==n;++c)e[l+c]=e[a+c];++o}return o!==t.length?(this.times=t.slice(0,o),this.values=e.slice(0,o*n)):(this.times=t,this.values=e),this}clone(){let t=this.times.slice(),e=this.values.slice(),n=this.constructor,s=new n(this.name,t,e);return s.createInterpolant=this.createInterpolant,s}};rn.prototype.ValueTypeName="";rn.prototype.TimeBufferType=Float32Array;rn.prototype.ValueBufferType=Float32Array;rn.prototype.DefaultInterpolation=Co;var _i=class extends rn{constructor(t,e,n){super(t,e,n)}};_i.prototype.ValueTypeName="bool";_i.prototype.ValueBufferType=Array;_i.prototype.DefaultInterpolation=ar;_i.prototype.InterpolantFactoryMethodLinear=void 0;_i.prototype.InterpolantFactoryMethodSmooth=void 0;var Wo=class extends rn{constructor(t,e,n,s){super(t,e,n,s)}};Wo.prototype.ValueTypeName="color";var Xo=class extends rn{constructor(t,e,n,s){super(t,e,n,s)}};Xo.prototype.ValueTypeName="number";var qo=class extends Gi{constructor(t,e,n,s){super(t,e,n,s)}interpolate_(t,e,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=(n-e)/(s-e),c=t*a;for(let h=c+a;c!==h;c+=4)bn.slerpFlat(r,0,o,c-a,o,c,l);return r}},wr=class extends rn{constructor(t,e,n,s){super(t,e,n,s)}InterpolantFactoryMethodLinear(t){return new qo(this.times,this.values,this.getValueSize(),t)}};wr.prototype.ValueTypeName="quaternion";wr.prototype.InterpolantFactoryMethodSmooth=void 0;var Mi=class extends rn{constructor(t,e,n){super(t,e,n)}};Mi.prototype.ValueTypeName="string";Mi.prototype.ValueBufferType=Array;Mi.prototype.DefaultInterpolation=ar;Mi.prototype.InterpolantFactoryMethodLinear=void 0;Mi.prototype.InterpolantFactoryMethodSmooth=void 0;var Yo=class extends rn{constructor(t,e,n,s){super(t,e,n,s)}};Yo.prototype.ValueTypeName="vector";var Zo=class{constructor(t,e,n){let s=this,r=!1,o=0,a=0,l,c=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=n,this.abortController=new AbortController,this.itemStart=function(h){a++,r===!1&&s.onStart!==void 0&&s.onStart(h,o,a),r=!0},this.itemEnd=function(h){o++,s.onProgress!==void 0&&s.onProgress(h,o,a),o===a&&(r=!1,s.onLoad!==void 0&&s.onLoad())},this.itemError=function(h){s.onError!==void 0&&s.onError(h)},this.resolveURL=function(h){return l?l(h):h},this.setURLModifier=function(h){return l=h,this},this.addHandler=function(h,u){return c.push(h,u),this},this.removeHandler=function(h){let u=c.indexOf(h);return u!==-1&&c.splice(u,2),this},this.getHandler=function(h){for(let u=0,f=c.length;u<f;u+=2){let d=c[u],g=c[u+1];if(d.global&&(d.lastIndex=0),d.test(h))return g}return null},this.abort=function(){return this.abortController.abort(),this.abortController=new AbortController,this}}},bf=new Zo,Jo=class{constructor(t){this.manager=t!==void 0?t:bf,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={}}load(){}loadAsync(t,e){let n=this;return new Promise(function(s,r){n.load(t,s,e,r)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}abort(){return this}};Jo.DEFAULT_MATERIAL_NAME="__DEFAULT";var $o=class extends gr{constructor(t=-1,e=1,n=1,s=-1,r=.1,o=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=t,this.right=e,this.top=n,this.bottom=s,this.near=r,this.far=o,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.left=t.left,this.right=t.right,this.top=t.top,this.bottom=t.bottom,this.near=t.near,this.far=t.far,this.zoom=t.zoom,this.view=t.view===null?null:Object.assign({},t.view),this}setViewOffset(t,e,n,s,r,o){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=(this.right-this.left)/(2*this.zoom),e=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,s=(this.top+this.bottom)/2,r=n-t,o=n+t,a=s+e,l=s-e;if(this.view!==null&&this.view.enabled){let c=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=c*this.view.offsetX,o=r+c*this.view.width,a-=h*this.view.offsetY,l=a-h*this.view.height}this.projectionMatrix.makeOrthographic(r,o,a,l,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.zoom=this.zoom,e.object.left=this.left,e.object.right=this.right,e.object.top=this.top,e.object.bottom=this.bottom,e.object.near=this.near,e.object.far=this.far,this.view!==null&&(e.object.view=Object.assign({},this.view)),e}};var Tr=class extends Te{constructor(){super(),this.isInstancedBufferGeometry=!0,this.type="InstancedBufferGeometry",this.instanceCount=1/0}copy(t){return super.copy(t),this.instanceCount=t.instanceCount,this}toJSON(){let t=super.toJSON();return t.instanceCount=this.instanceCount,t.isInstancedBufferGeometry=!0,t}};var Ko=class extends Ne{constructor(t=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=t}};var Ic="\\[\\]\\.:\\/",s0=new RegExp("["+Ic+"]","g"),Pc="[^"+Ic+"]",r0="[^"+Ic.replace("\\.","")+"]",o0=/((?:WC+[\/:])*)/.source.replace("WC",Pc),a0=/(WCOD+)?/.source.replace("WCOD",r0),l0=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",Pc),c0=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",Pc),h0=new RegExp("^"+o0+a0+l0+c0+"$"),u0=["material","materials","bones","map"],cc=class{constructor(t,e,n){let s=n||fe.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,s)}getValue(t,e){this.bind();let n=this._targetGroup.nCachedObjects_,s=this._bindings[n];s!==void 0&&s.getValue(t,e)}setValue(t,e){let n=this._bindings;for(let s=this._targetGroup.nCachedObjects_,r=n.length;s!==r;++s)n[s].setValue(t,e)}bind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].bind()}unbind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].unbind()}},fe=class i{constructor(t,e,n){this.path=e,this.parsedPath=n||i.parseTrackName(e),this.node=i.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,n){return t&&t.isAnimationObjectGroup?new i.Composite(t,e,n):new i(t,e,n)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(s0,"")}static parseTrackName(t){let e=h0.exec(t);if(e===null)throw new Error("PropertyBinding: Cannot parse trackName: "+t);let n={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},s=n.nodeName&&n.nodeName.lastIndexOf(".");if(s!==void 0&&s!==-1){let r=n.nodeName.substring(s+1);u0.indexOf(r)!==-1&&(n.nodeName=n.nodeName.substring(0,s),n.objectName=r)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("PropertyBinding: can not parse propertyName from trackName: "+t);return n}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){let n=t.skeleton.getBoneByName(e);if(n!==void 0)return n}if(t.children){let n=function(r){for(let o=0;o<r.length;o++){let a=r[o];if(a.name===e||a.uuid===e)return a;let l=n(a.children);if(l)return l}return null},s=n(t.children);if(s)return s}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)t[e++]=n[s]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=t[e++]}_setValue_array_setNeedsUpdate(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node,e=this.parsedPath,n=e.objectName,s=e.propertyName,r=e.propertyIndex;if(t||(t=i.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){console.warn("THREE.PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let c=e.objectIndex;switch(n){case"materials":if(!t.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){console.error("THREE.PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){console.error("THREE.PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let h=0;h<t.length;h++)if(t[h].name===c){c=h;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){console.error("THREE.PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[n]===void 0){console.error("THREE.PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[n]}if(c!==void 0){if(t[c]===void 0){console.error("THREE.PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[c]}}let o=t[s];if(o===void 0){let c=e.nodeName;console.error("THREE.PropertyBinding: Trying to update property for track: "+c+"."+s+" but it wasn't found.",t);return}let a=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?a=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(a=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(r!==void 0){if(s==="morphTargetInfluences"){if(!t.geometry){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[r]!==void 0&&(r=t.morphTargetDictionary[r])}l=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=r}else o.fromArray!==void 0&&o.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(l=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=s;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][a]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};fe.Composite=cc;fe.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};fe.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};fe.prototype.GetterByBindingType=[fe.prototype._getValue_direct,fe.prototype._getValue_array,fe.prototype._getValue_arrayElement,fe.prototype._getValue_toArray];fe.prototype.SetterByBindingTypeAndVersioning=[[fe.prototype._setValue_direct,fe.prototype._setValue_direct_setNeedsUpdate,fe.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[fe.prototype._setValue_array,fe.prototype._setValue_array_setNeedsUpdate,fe.prototype._setValue_array_setMatrixWorldNeedsUpdate],[fe.prototype._setValue_arrayElement,fe.prototype._setValue_arrayElement_setNeedsUpdate,fe.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[fe.prototype._setValue_fromArray,fe.prototype._setValue_fromArray_setNeedsUpdate,fe.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var n_=new Float32Array(1);var Er=class extends zo{constructor(t,e,n=1){super(t,e),this.isInstancedInterleavedBuffer=!0,this.meshPerAttribute=n}copy(t){return super.copy(t),this.meshPerAttribute=t.meshPerAttribute,this}clone(t){let e=super.clone(t);return e.meshPerAttribute=this.meshPerAttribute,e}toJSON(t){let e=super.toJSON(t);return e.isInstancedInterleavedBuffer=!0,e.meshPerAttribute=this.meshPerAttribute,e}};function Lc(i,t,e,n){let s=f0(n);switch(e){case bc:return i*t;case wc:return i*t/s.components*s.byteLength;case ua:return i*t/s.components*s.byteLength;case Tc:return i*t*2/s.components*s.byteLength;case fa:return i*t*2/s.components*s.byteLength;case Sc:return i*t*3/s.components*s.byteLength;case je:return i*t*4/s.components*s.byteLength;case da:return i*t*4/s.components*s.byteLength;case Rr:case Ir:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*8;case Pr:case Lr:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case ma:case va:return Math.max(i,16)*Math.max(t,8)/4;case pa:case ga:return Math.max(i,8)*Math.max(t,8)/2;case xa:case ya:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*8;case _a:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case Ma:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case ba:return Math.floor((i+4)/5)*Math.floor((t+3)/4)*16;case Sa:return Math.floor((i+4)/5)*Math.floor((t+4)/5)*16;case wa:return Math.floor((i+5)/6)*Math.floor((t+4)/5)*16;case Ta:return Math.floor((i+5)/6)*Math.floor((t+5)/6)*16;case Ea:return Math.floor((i+7)/8)*Math.floor((t+4)/5)*16;case Aa:return Math.floor((i+7)/8)*Math.floor((t+5)/6)*16;case Ca:return Math.floor((i+7)/8)*Math.floor((t+7)/8)*16;case Ra:return Math.floor((i+9)/10)*Math.floor((t+4)/5)*16;case Ia:return Math.floor((i+9)/10)*Math.floor((t+5)/6)*16;case Pa:return Math.floor((i+9)/10)*Math.floor((t+7)/8)*16;case La:return Math.floor((i+9)/10)*Math.floor((t+9)/10)*16;case Da:return Math.floor((i+11)/12)*Math.floor((t+9)/10)*16;case Ua:return Math.floor((i+11)/12)*Math.floor((t+11)/12)*16;case Fa:case Na:case za:return Math.ceil(i/4)*Math.ceil(t/4)*16;case ka:case Oa:return Math.ceil(i/4)*Math.ceil(t/4)*8;case Ba:case Va:return Math.ceil(i/4)*Math.ceil(t/4)*16}throw new Error(`Unable to determine texture byte length for ${e} format.`)}function f0(i){switch(i){case mn:case xc:return{byteLength:1,components:1};case Ls:case yc:case Ds:return{byteLength:2,components:1};case ca:case ha:return{byteLength:2,components:4};case bi:case la:case Fn:return{byteLength:4,components:1};case _c:case Mc:return{byteLength:4,components:3}}throw new Error(`Unknown texture type ${i}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"180"}}));typeof window<"u"&&(window.__THREE__?console.warn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="180");/**
 * @license
 * Copyright 2010-2025 Three.js Authors
 * SPDX-License-Identifier: MIT
 */function qf(){let i=null,t=!1,e=null,n=null;function s(r,o){e(r,o),n=i.requestAnimationFrame(s)}return{start:function(){t!==!0&&e!==null&&(n=i.requestAnimationFrame(s),t=!0)},stop:function(){i.cancelAnimationFrame(n),t=!1},setAnimationLoop:function(r){e=r},setContext:function(r){i=r}}}function p0(i){let t=new WeakMap;function e(a,l){let c=a.array,h=a.usage,u=c.byteLength,f=i.createBuffer();i.bindBuffer(l,f),i.bufferData(l,c,h),a.onUploadCallback();let d;if(c instanceof Float32Array)d=i.FLOAT;else if(typeof Float16Array<"u"&&c instanceof Float16Array)d=i.HALF_FLOAT;else if(c instanceof Uint16Array)a.isFloat16BufferAttribute?d=i.HALF_FLOAT:d=i.UNSIGNED_SHORT;else if(c instanceof Int16Array)d=i.SHORT;else if(c instanceof Uint32Array)d=i.UNSIGNED_INT;else if(c instanceof Int32Array)d=i.INT;else if(c instanceof Int8Array)d=i.BYTE;else if(c instanceof Uint8Array)d=i.UNSIGNED_BYTE;else if(c instanceof Uint8ClampedArray)d=i.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+c);return{buffer:f,type:d,bytesPerElement:c.BYTES_PER_ELEMENT,version:a.version,size:u}}function n(a,l,c){let h=l.array,u=l.updateRanges;if(i.bindBuffer(c,a),u.length===0)i.bufferSubData(c,0,h);else{u.sort((d,g)=>d.start-g.start);let f=0;for(let d=1;d<u.length;d++){let g=u[f],v=u[d];v.start<=g.start+g.count+1?g.count=Math.max(g.count,v.start+v.count-g.start):(++f,u[f]=v)}u.length=f+1;for(let d=0,g=u.length;d<g;d++){let v=u[d];i.bufferSubData(c,v.start*h.BYTES_PER_ELEMENT,h,v.start,v.count)}l.clearUpdateRanges()}l.onUploadCallback()}function s(a){return a.isInterleavedBufferAttribute&&(a=a.data),t.get(a)}function r(a){a.isInterleavedBufferAttribute&&(a=a.data);let l=t.get(a);l&&(i.deleteBuffer(l.buffer),t.delete(a))}function o(a,l){if(a.isInterleavedBufferAttribute&&(a=a.data),a.isGLBufferAttribute){let h=t.get(a);(!h||h.version<a.version)&&t.set(a,{buffer:a.buffer,type:a.type,bytesPerElement:a.elementSize,version:a.version});return}let c=t.get(a);if(c===void 0)t.set(a,e(a,l));else if(c.version<a.version){if(c.size!==a.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(c.buffer,a,l),c.version=a.version}}return{get:s,remove:r,update:o}}var m0=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,g0=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,v0=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,x0=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,y0=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,_0=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,M0=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,b0=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,S0=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec3 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 ).rgb;
	}
#endif`,w0=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,T0=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,E0=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,A0=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,C0=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,R0=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,I0=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,P0=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,L0=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,D0=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,U0=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,F0=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,N0=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,z0=`#if defined( USE_COLOR_ALPHA )
	vColor = vec4( 1.0 );
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec3( 1.0 );
#endif
#ifdef USE_COLOR
	vColor *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.xyz *= instanceColor.xyz;
#endif
#ifdef USE_BATCHING_COLOR
	vec3 batchingColor = getBatchingColor( getIndirectIndex( gl_DrawID ) );
	vColor.xyz *= batchingColor.xyz;
#endif`,k0=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
vec3 inverseTransformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( vec4( dir, 0.0 ) * matrix ).xyz );
}
mat3 transposeMat3( const in mat3 m ) {
	mat3 tmp;
	tmp[ 0 ] = vec3( m[ 0 ].x, m[ 1 ].x, m[ 2 ].x );
	tmp[ 1 ] = vec3( m[ 0 ].y, m[ 1 ].y, m[ 2 ].y );
	tmp[ 2 ] = vec3( m[ 0 ].z, m[ 1 ].z, m[ 2 ].z );
	return tmp;
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,O0=`#ifdef ENVMAP_TYPE_CUBE_UV
	#define cubeUV_minMipLevel 4.0
	#define cubeUV_minTileSize 16.0
	float getFace( vec3 direction ) {
		vec3 absDirection = abs( direction );
		float face = - 1.0;
		if ( absDirection.x > absDirection.z ) {
			if ( absDirection.x > absDirection.y )
				face = direction.x > 0.0 ? 0.0 : 3.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		} else {
			if ( absDirection.z > absDirection.y )
				face = direction.z > 0.0 ? 2.0 : 5.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		}
		return face;
	}
	vec2 getUV( vec3 direction, float face ) {
		vec2 uv;
		if ( face == 0.0 ) {
			uv = vec2( direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 1.0 ) {
			uv = vec2( - direction.x, - direction.z ) / abs( direction.y );
		} else if ( face == 2.0 ) {
			uv = vec2( - direction.x, direction.y ) / abs( direction.z );
		} else if ( face == 3.0 ) {
			uv = vec2( - direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 4.0 ) {
			uv = vec2( - direction.x, direction.z ) / abs( direction.y );
		} else {
			uv = vec2( direction.x, direction.y ) / abs( direction.z );
		}
		return 0.5 * ( uv + 1.0 );
	}
	vec3 bilinearCubeUV( sampler2D envMap, vec3 direction, float mipInt ) {
		float face = getFace( direction );
		float filterInt = max( cubeUV_minMipLevel - mipInt, 0.0 );
		mipInt = max( mipInt, cubeUV_minMipLevel );
		float faceSize = exp2( mipInt );
		highp vec2 uv = getUV( direction, face ) * ( faceSize - 2.0 ) + 1.0;
		if ( face > 2.0 ) {
			uv.y += faceSize;
			face -= 3.0;
		}
		uv.x += face * faceSize;
		uv.x += filterInt * 3.0 * cubeUV_minTileSize;
		uv.y += 4.0 * ( exp2( CUBEUV_MAX_MIP ) - faceSize );
		uv.x *= CUBEUV_TEXEL_WIDTH;
		uv.y *= CUBEUV_TEXEL_HEIGHT;
		#ifdef texture2DGradEXT
			return texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) ).rgb;
		#else
			return texture2D( envMap, uv ).rgb;
		#endif
	}
	#define cubeUV_r0 1.0
	#define cubeUV_m0 - 2.0
	#define cubeUV_r1 0.8
	#define cubeUV_m1 - 1.0
	#define cubeUV_r4 0.4
	#define cubeUV_m4 2.0
	#define cubeUV_r5 0.305
	#define cubeUV_m5 3.0
	#define cubeUV_r6 0.21
	#define cubeUV_m6 4.0
	float roughnessToMip( float roughness ) {
		float mip = 0.0;
		if ( roughness >= cubeUV_r1 ) {
			mip = ( cubeUV_r0 - roughness ) * ( cubeUV_m1 - cubeUV_m0 ) / ( cubeUV_r0 - cubeUV_r1 ) + cubeUV_m0;
		} else if ( roughness >= cubeUV_r4 ) {
			mip = ( cubeUV_r1 - roughness ) * ( cubeUV_m4 - cubeUV_m1 ) / ( cubeUV_r1 - cubeUV_r4 ) + cubeUV_m1;
		} else if ( roughness >= cubeUV_r5 ) {
			mip = ( cubeUV_r4 - roughness ) * ( cubeUV_m5 - cubeUV_m4 ) / ( cubeUV_r4 - cubeUV_r5 ) + cubeUV_m4;
		} else if ( roughness >= cubeUV_r6 ) {
			mip = ( cubeUV_r5 - roughness ) * ( cubeUV_m6 - cubeUV_m5 ) / ( cubeUV_r5 - cubeUV_r6 ) + cubeUV_m5;
		} else {
			mip = - 2.0 * log2( 1.16 * roughness );		}
		return mip;
	}
	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );
		float mipF = fract( mip );
		float mipInt = floor( mip );
		vec3 color0 = bilinearCubeUV( envMap, sampleDir, mipInt );
		if ( mipF == 0.0 ) {
			return vec4( color0, 1.0 );
		} else {
			vec3 color1 = bilinearCubeUV( envMap, sampleDir, mipInt + 1.0 );
			return vec4( mix( color0, color1, mipF ), 1.0 );
		}
	}
#endif`,B0=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
	#ifdef FLIP_SIDED
		transformedTangent = - transformedTangent;
	#endif
#endif`,V0=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,H0=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,G0=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,W0=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,X0="gl_FragColor = linearToOutputTexel( gl_FragColor );",q0=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,Y0=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * vec3( flipEnvMap * reflectVec.x, reflectVec.yz ) );
	#else
		vec4 envColor = vec4( 0.0 );
	#endif
	#ifdef ENVMAP_BLENDING_MULTIPLY
		outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_MIX )
		outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_ADD )
		outgoingLight += envColor.xyz * specularStrength * reflectivity;
	#endif
#endif`,Z0=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`,J0=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,$0=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,K0=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,j0=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,Q0=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,tm=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,em=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,nm=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,im=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,sm=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,rm=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,om=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif`,am=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, roughness * roughness) );
			reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
#endif`,lm=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,cm=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,hm=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,um=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,fm=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb * ( 1.0 - metalnessFactor );
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.0525 );material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = mix( min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = mix( vec3( 0.04 ), diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.0525 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.07, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,dm=`struct PhysicalMaterial {
	vec3 diffuseColor;
	float roughness;
	vec3 specularColor;
	float specularF90;
	float dispersion;
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		float v = 0.5 / ( gv + gl );
		return saturate(v);
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = material.clearcoatRoughness;
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColor;
	float f90 = material.specularF90;
	float roughness = material.roughness;
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float V = V_GGX_SmithCorrelated_Anisotropic( material.alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( material.alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transposeMat3( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float a = roughness < 0.25 ? -339.2 * r2 + 161.4 * roughness - 25.9 : -8.48 * r2 + 14.3 * roughness - 9.95;
	float b = roughness < 0.25 ? 44.0 * r2 - 23.7 * roughness + 3.26 : 1.97 * r2 - 3.27 * roughness + 0.72;
	float DG = exp( a * dotNV + b ) + ( roughness < 0.25 ? 0.0 : 0.1 * ( roughness - 0.25 ) );
	return saturate( DG * RECIPROCAL_PI );
}
vec2 DFGApprox( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	const vec4 c0 = vec4( - 1, - 0.0275, - 0.572, 0.022 );
	const vec4 c1 = vec4( 1, 0.0425, 1.04, - 0.04 );
	vec4 r = roughness * c0 + c1;
	float a004 = min( r.x * r.x, exp2( - 9.28 * dotNV ) ) * r.x + r.y;
	vec2 fab = vec2( - 1.04, 1.04 ) * a004 + r.zw;
	return fab;
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColor * t2.x + ( vec3( 1.0 ) - material.specularColor ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseColor * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
	#endif
	reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
	#endif
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.iridescence, material.iridescenceFresnel, material.roughness, singleScattering, multiScattering );
	#else
		computeMultiscattering( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.roughness, singleScattering, multiScattering );
	#endif
	vec3 totalScattering = singleScattering + multiScattering;
	vec3 diffuse = material.diffuseColor * ( 1.0 - max( max( totalScattering.r, totalScattering.g ), totalScattering.b ) );
	reflectedLight.indirectSpecular += radiance * singleScattering;
	reflectedLight.indirectSpecular += multiScattering * cosineWeightedIrradiance;
	reflectedLight.indirectDiffuse += diffuse * cosineWeightedIrradiance;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,pm=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		material.iridescenceFresnel = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		material.iridescenceF0 = Schlick_to_F0( material.iridescenceFresnel, 1.0, dotNVi );
	}
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,mm=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )
		iblIrradiance += getIBLIrradiance( geometryNormal );
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		radiance += getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,gm=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,vm=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,xm=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,ym=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,_m=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,Mm=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,bm=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,Sm=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,wm=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Tm=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,Em=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Am=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,Cm=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,Rm=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Im=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,Pm=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Lm=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,Dm=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,Um=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Fm=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Nm=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,zm=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,km=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,Om=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,Bm=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,Vm=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Hm=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,Gm=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return depth * ( near - far ) - near;
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return ( near * far ) / ( ( far - near ) * depth - far );
}`,Wm=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,Xm=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,qm=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,Ym=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,Zm=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,Jm=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,$m=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform sampler2D pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	float texture2DCompare( sampler2D depths, vec2 uv, float compare ) {
		float depth = unpackRGBAToDepth( texture2D( depths, uv ) );
		#ifdef USE_REVERSED_DEPTH_BUFFER
			return step( depth, compare );
		#else
			return step( compare, depth );
		#endif
	}
	vec2 texture2DDistribution( sampler2D shadow, vec2 uv ) {
		return unpackRGBATo2Half( texture2D( shadow, uv ) );
	}
	float VSMShadow( sampler2D shadow, vec2 uv, float compare ) {
		float occlusion = 1.0;
		vec2 distribution = texture2DDistribution( shadow, uv );
		#ifdef USE_REVERSED_DEPTH_BUFFER
			float hard_shadow = step( distribution.x, compare );
		#else
			float hard_shadow = step( compare, distribution.x );
		#endif
		if ( hard_shadow != 1.0 ) {
			float distance = compare - distribution.x;
			float variance = max( 0.00000, distribution.y * distribution.y );
			float softness_probability = variance / (variance + distance * distance );			softness_probability = clamp( ( softness_probability - 0.3 ) / ( 0.95 - 0.3 ), 0.0, 1.0 );			occlusion = clamp( max( hard_shadow, softness_probability ), 0.0, 1.0 );
		}
		return occlusion;
	}
	float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		float shadow = 1.0;
		shadowCoord.xyz /= shadowCoord.w;
		shadowCoord.z += shadowBias;
		bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
		bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
		if ( frustumTest ) {
		#if defined( SHADOWMAP_TYPE_PCF )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx0 = - texelSize.x * shadowRadius;
			float dy0 = - texelSize.y * shadowRadius;
			float dx1 = + texelSize.x * shadowRadius;
			float dy1 = + texelSize.y * shadowRadius;
			float dx2 = dx0 / 2.0;
			float dy2 = dy0 / 2.0;
			float dx3 = dx1 / 2.0;
			float dy3 = dy1 / 2.0;
			shadow = (
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy1 ), shadowCoord.z )
			) * ( 1.0 / 17.0 );
		#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx = texelSize.x;
			float dy = texelSize.y;
			vec2 uv = shadowCoord.xy;
			vec2 f = fract( uv * shadowMapSize + 0.5 );
			uv -= f * texelSize;
			shadow = (
				texture2DCompare( shadowMap, uv, shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( dx, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( 0.0, dy ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + texelSize, shadowCoord.z ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, 0.0 ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 0.0 ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, dy ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( 0.0, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 0.0, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( texture2DCompare( shadowMap, uv + vec2( dx, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( dx, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( mix( texture2DCompare( shadowMap, uv + vec2( -dx, -dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, -dy ), shadowCoord.z ),
						  f.x ),
					 mix( texture2DCompare( shadowMap, uv + vec2( -dx, 2.0 * dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 2.0 * dy ), shadowCoord.z ),
						  f.x ),
					 f.y )
			) * ( 1.0 / 9.0 );
		#elif defined( SHADOWMAP_TYPE_VSM )
			shadow = VSMShadow( shadowMap, shadowCoord.xy, shadowCoord.z );
		#else
			shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );
		#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	vec2 cubeToUV( vec3 v, float texelSizeY ) {
		vec3 absV = abs( v );
		float scaleToCube = 1.0 / max( absV.x, max( absV.y, absV.z ) );
		absV *= scaleToCube;
		v *= scaleToCube * ( 1.0 - 2.0 * texelSizeY );
		vec2 planar = v.xy;
		float almostATexel = 1.5 * texelSizeY;
		float almostOne = 1.0 - almostATexel;
		if ( absV.z >= almostOne ) {
			if ( v.z > 0.0 )
				planar.x = 4.0 - v.x;
		} else if ( absV.x >= almostOne ) {
			float signX = sign( v.x );
			planar.x = v.z * signX + 2.0 * signX;
		} else if ( absV.y >= almostOne ) {
			float signY = sign( v.y );
			planar.x = v.x + 2.0 * signY + 2.0;
			planar.y = v.z * signY - 2.0;
		}
		return vec2( 0.125, 0.25 ) * planar + vec2( 0.375, 0.75 );
	}
	float getPointShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		
		float lightToPositionLength = length( lightToPosition );
		if ( lightToPositionLength - shadowCameraFar <= 0.0 && lightToPositionLength - shadowCameraNear >= 0.0 ) {
			float dp = ( lightToPositionLength - shadowCameraNear ) / ( shadowCameraFar - shadowCameraNear );			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			vec2 texelSize = vec2( 1.0 ) / ( shadowMapSize * vec2( 4.0, 2.0 ) );
			#if defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_PCF_SOFT ) || defined( SHADOWMAP_TYPE_VSM )
				vec2 offset = vec2( - 1, 1 ) * shadowRadius * texelSize.y;
				shadow = (
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxx, texelSize.y ), dp )
				) * ( 1.0 / 9.0 );
			#else
				shadow = texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp );
			#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
#endif`,Km=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,jm=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	vec3 shadowWorldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,Qm=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,tg=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,eg=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,ng=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,ig=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,sg=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,rg=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,og=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,ag=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,lg=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = inverseTransformDirection( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseColor, material.specularColor, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,cg=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,hg=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,ug=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,fg=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,dg=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,pg=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,mg=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,gg=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,vg=`#ifdef ENVMAP_TYPE_CUBE
	uniform samplerCube envMap;
#elif defined( ENVMAP_TYPE_CUBE_UV )
	uniform sampler2D envMap;
#endif
uniform float flipEnvMap;
uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <cube_uv_reflection_fragment>
void main() {
	#ifdef ENVMAP_TYPE_CUBE
		vec4 texColor = textureCube( envMap, backgroundRotation * vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) );
	#elif defined( ENVMAP_TYPE_CUBE_UV )
		vec4 texColor = textureCubeUV( envMap, backgroundRotation * vWorldDirection, backgroundBlurriness );
	#else
		vec4 texColor = vec4( 0.0, 0.0, 0.0, 1.0 );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,xg=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,yg=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,_g=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,Mg=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,bg=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,Sg=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main () {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = packDepthToRGBA( dist );
}`,wg=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,Tg=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Eg=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Ag=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Cg=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,Rg=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Ig=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Pg=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Lg=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,Dg=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Ug=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,Fg=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <packing>
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( packNormalToRGB( normal ), diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,Ng=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,zg=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,kg=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,Og=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
		float sheenEnergyComp = 1.0 - 0.157 * max3( material.sheenColor );
		outgoingLight = outgoingLight * sheenEnergyComp + sheenSpecularDirect + sheenSpecularIndirect;
	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Bg=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Vg=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Hg=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,Gg=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Wg=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Xg=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,qg=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Yg=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,Wt={alphahash_fragment:m0,alphahash_pars_fragment:g0,alphamap_fragment:v0,alphamap_pars_fragment:x0,alphatest_fragment:y0,alphatest_pars_fragment:_0,aomap_fragment:M0,aomap_pars_fragment:b0,batching_pars_vertex:S0,batching_vertex:w0,begin_vertex:T0,beginnormal_vertex:E0,bsdfs:A0,iridescence_fragment:C0,bumpmap_pars_fragment:R0,clipping_planes_fragment:I0,clipping_planes_pars_fragment:P0,clipping_planes_pars_vertex:L0,clipping_planes_vertex:D0,color_fragment:U0,color_pars_fragment:F0,color_pars_vertex:N0,color_vertex:z0,common:k0,cube_uv_reflection_fragment:O0,defaultnormal_vertex:B0,displacementmap_pars_vertex:V0,displacementmap_vertex:H0,emissivemap_fragment:G0,emissivemap_pars_fragment:W0,colorspace_fragment:X0,colorspace_pars_fragment:q0,envmap_fragment:Y0,envmap_common_pars_fragment:Z0,envmap_pars_fragment:J0,envmap_pars_vertex:$0,envmap_physical_pars_fragment:am,envmap_vertex:K0,fog_vertex:j0,fog_pars_vertex:Q0,fog_fragment:tm,fog_pars_fragment:em,gradientmap_pars_fragment:nm,lightmap_pars_fragment:im,lights_lambert_fragment:sm,lights_lambert_pars_fragment:rm,lights_pars_begin:om,lights_toon_fragment:lm,lights_toon_pars_fragment:cm,lights_phong_fragment:hm,lights_phong_pars_fragment:um,lights_physical_fragment:fm,lights_physical_pars_fragment:dm,lights_fragment_begin:pm,lights_fragment_maps:mm,lights_fragment_end:gm,logdepthbuf_fragment:vm,logdepthbuf_pars_fragment:xm,logdepthbuf_pars_vertex:ym,logdepthbuf_vertex:_m,map_fragment:Mm,map_pars_fragment:bm,map_particle_fragment:Sm,map_particle_pars_fragment:wm,metalnessmap_fragment:Tm,metalnessmap_pars_fragment:Em,morphinstance_vertex:Am,morphcolor_vertex:Cm,morphnormal_vertex:Rm,morphtarget_pars_vertex:Im,morphtarget_vertex:Pm,normal_fragment_begin:Lm,normal_fragment_maps:Dm,normal_pars_fragment:Um,normal_pars_vertex:Fm,normal_vertex:Nm,normalmap_pars_fragment:zm,clearcoat_normal_fragment_begin:km,clearcoat_normal_fragment_maps:Om,clearcoat_pars_fragment:Bm,iridescence_pars_fragment:Vm,opaque_fragment:Hm,packing:Gm,premultiplied_alpha_fragment:Wm,project_vertex:Xm,dithering_fragment:qm,dithering_pars_fragment:Ym,roughnessmap_fragment:Zm,roughnessmap_pars_fragment:Jm,shadowmap_pars_fragment:$m,shadowmap_pars_vertex:Km,shadowmap_vertex:jm,shadowmask_pars_fragment:Qm,skinbase_vertex:tg,skinning_pars_vertex:eg,skinning_vertex:ng,skinnormal_vertex:ig,specularmap_fragment:sg,specularmap_pars_fragment:rg,tonemapping_fragment:og,tonemapping_pars_fragment:ag,transmission_fragment:lg,transmission_pars_fragment:cg,uv_pars_fragment:hg,uv_pars_vertex:ug,uv_vertex:fg,worldpos_vertex:dg,background_vert:pg,background_frag:mg,backgroundCube_vert:gg,backgroundCube_frag:vg,cube_vert:xg,cube_frag:yg,depth_vert:_g,depth_frag:Mg,distanceRGBA_vert:bg,distanceRGBA_frag:Sg,equirect_vert:wg,equirect_frag:Tg,linedashed_vert:Eg,linedashed_frag:Ag,meshbasic_vert:Cg,meshbasic_frag:Rg,meshlambert_vert:Ig,meshlambert_frag:Pg,meshmatcap_vert:Lg,meshmatcap_frag:Dg,meshnormal_vert:Ug,meshnormal_frag:Fg,meshphong_vert:Ng,meshphong_frag:zg,meshphysical_vert:kg,meshphysical_frag:Og,meshtoon_vert:Bg,meshtoon_frag:Vg,points_vert:Hg,points_frag:Gg,shadow_vert:Wg,shadow_frag:Xg,sprite_vert:qg,sprite_frag:Yg},ct={common:{diffuse:{value:new Jt(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Ht},alphaMap:{value:null},alphaMapTransform:{value:new Ht},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Ht}},envmap:{envMap:{value:null},envMapRotation:{value:new Ht},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Ht}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Ht}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Ht},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Ht},normalScale:{value:new qt(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Ht},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Ht}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Ht}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Ht}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Jt(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new Jt(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Ht},alphaTest:{value:0},uvTransform:{value:new Ht}},sprite:{diffuse:{value:new Jt(16777215)},opacity:{value:1},center:{value:new qt(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Ht},alphaMap:{value:null},alphaMapTransform:{value:new Ht},alphaTest:{value:0}}},Nn={basic:{uniforms:ke([ct.common,ct.specularmap,ct.envmap,ct.aomap,ct.lightmap,ct.fog]),vertexShader:Wt.meshbasic_vert,fragmentShader:Wt.meshbasic_frag},lambert:{uniforms:ke([ct.common,ct.specularmap,ct.envmap,ct.aomap,ct.lightmap,ct.emissivemap,ct.bumpmap,ct.normalmap,ct.displacementmap,ct.fog,ct.lights,{emissive:{value:new Jt(0)}}]),vertexShader:Wt.meshlambert_vert,fragmentShader:Wt.meshlambert_frag},phong:{uniforms:ke([ct.common,ct.specularmap,ct.envmap,ct.aomap,ct.lightmap,ct.emissivemap,ct.bumpmap,ct.normalmap,ct.displacementmap,ct.fog,ct.lights,{emissive:{value:new Jt(0)},specular:{value:new Jt(1118481)},shininess:{value:30}}]),vertexShader:Wt.meshphong_vert,fragmentShader:Wt.meshphong_frag},standard:{uniforms:ke([ct.common,ct.envmap,ct.aomap,ct.lightmap,ct.emissivemap,ct.bumpmap,ct.normalmap,ct.displacementmap,ct.roughnessmap,ct.metalnessmap,ct.fog,ct.lights,{emissive:{value:new Jt(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Wt.meshphysical_vert,fragmentShader:Wt.meshphysical_frag},toon:{uniforms:ke([ct.common,ct.aomap,ct.lightmap,ct.emissivemap,ct.bumpmap,ct.normalmap,ct.displacementmap,ct.gradientmap,ct.fog,ct.lights,{emissive:{value:new Jt(0)}}]),vertexShader:Wt.meshtoon_vert,fragmentShader:Wt.meshtoon_frag},matcap:{uniforms:ke([ct.common,ct.bumpmap,ct.normalmap,ct.displacementmap,ct.fog,{matcap:{value:null}}]),vertexShader:Wt.meshmatcap_vert,fragmentShader:Wt.meshmatcap_frag},points:{uniforms:ke([ct.points,ct.fog]),vertexShader:Wt.points_vert,fragmentShader:Wt.points_frag},dashed:{uniforms:ke([ct.common,ct.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Wt.linedashed_vert,fragmentShader:Wt.linedashed_frag},depth:{uniforms:ke([ct.common,ct.displacementmap]),vertexShader:Wt.depth_vert,fragmentShader:Wt.depth_frag},normal:{uniforms:ke([ct.common,ct.bumpmap,ct.normalmap,ct.displacementmap,{opacity:{value:1}}]),vertexShader:Wt.meshnormal_vert,fragmentShader:Wt.meshnormal_frag},sprite:{uniforms:ke([ct.sprite,ct.fog]),vertexShader:Wt.sprite_vert,fragmentShader:Wt.sprite_frag},background:{uniforms:{uvTransform:{value:new Ht},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Wt.background_vert,fragmentShader:Wt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Ht}},vertexShader:Wt.backgroundCube_vert,fragmentShader:Wt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Wt.cube_vert,fragmentShader:Wt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Wt.equirect_vert,fragmentShader:Wt.equirect_frag},distanceRGBA:{uniforms:ke([ct.common,ct.displacementmap,{referencePosition:{value:new V},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Wt.distanceRGBA_vert,fragmentShader:Wt.distanceRGBA_frag},shadow:{uniforms:ke([ct.lights,ct.fog,{color:{value:new Jt(0)},opacity:{value:1}}]),vertexShader:Wt.shadow_vert,fragmentShader:Wt.shadow_frag}};Nn.physical={uniforms:ke([Nn.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Ht},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Ht},clearcoatNormalScale:{value:new qt(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Ht},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Ht},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Ht},sheen:{value:0},sheenColor:{value:new Jt(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Ht},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Ht},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Ht},transmissionSamplerSize:{value:new qt},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Ht},attenuationDistance:{value:0},attenuationColor:{value:new Jt(0)},specularColor:{value:new Jt(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Ht},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Ht},anisotropyVector:{value:new qt},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Ht}}]),vertexShader:Wt.meshphysical_vert,fragmentShader:Wt.meshphysical_frag};var Ha={r:0,b:0,g:0},Yi=new dn,Zg=new we;function Jg(i,t,e,n,s,r,o){let a=new Jt(0),l=r===!0?0:1,c,h,u=null,f=0,d=null;function g(x){let _=x.isScene===!0?x.background:null;return _&&_.isTexture&&(_=(x.backgroundBlurriness>0?e:t).get(_)),_}function v(x){let _=!1,S=g(x);S===null?p(a,l):S&&S.isColor&&(p(S,1),_=!0);let T=i.xr.getEnvironmentBlendMode();T==="additive"?n.buffers.color.setClear(0,0,0,1,o):T==="alpha-blend"&&n.buffers.color.setClear(0,0,0,0,o),(i.autoClear||_)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),i.clear(i.autoClearColor,i.autoClearDepth,i.autoClearStencil))}function m(x,_){let S=g(_);S&&(S.isCubeTexture||S.mapping===Ar)?(h===void 0&&(h=new ve(new Rs(1,1,1),new ye({name:"BackgroundCubeMaterial",uniforms:qi(Nn.backgroundCube.uniforms),vertexShader:Nn.backgroundCube.vertexShader,fragmentShader:Nn.backgroundCube.fragmentShader,side:Ge,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),h.geometry.deleteAttribute("normal"),h.geometry.deleteAttribute("uv"),h.onBeforeRender=function(T,A,C){this.matrixWorld.copyPosition(C.matrixWorld)},Object.defineProperty(h.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),s.update(h)),Yi.copy(_.backgroundRotation),Yi.x*=-1,Yi.y*=-1,Yi.z*=-1,S.isCubeTexture&&S.isRenderTargetTexture===!1&&(Yi.y*=-1,Yi.z*=-1),h.material.uniforms.envMap.value=S,h.material.uniforms.flipEnvMap.value=S.isCubeTexture&&S.isRenderTargetTexture===!1?-1:1,h.material.uniforms.backgroundBlurriness.value=_.backgroundBlurriness,h.material.uniforms.backgroundIntensity.value=_.backgroundIntensity,h.material.uniforms.backgroundRotation.value.setFromMatrix4(Zg.makeRotationFromEuler(Yi)),h.material.toneMapped=$t.getTransfer(S.colorSpace)!==se,(u!==S||f!==S.version||d!==i.toneMapping)&&(h.material.needsUpdate=!0,u=S,f=S.version,d=i.toneMapping),h.layers.enableAll(),x.unshift(h,h.geometry,h.material,0,0,null)):S&&S.isTexture&&(c===void 0&&(c=new ve(new jn(2,2),new ye({name:"BackgroundMaterial",uniforms:qi(Nn.background.uniforms),vertexShader:Nn.background.vertexShader,fragmentShader:Nn.background.fragmentShader,side:$n,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute("normal"),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),s.update(c)),c.material.uniforms.t2D.value=S,c.material.uniforms.backgroundIntensity.value=_.backgroundIntensity,c.material.toneMapped=$t.getTransfer(S.colorSpace)!==se,S.matrixAutoUpdate===!0&&S.updateMatrix(),c.material.uniforms.uvTransform.value.copy(S.matrix),(u!==S||f!==S.version||d!==i.toneMapping)&&(c.material.needsUpdate=!0,u=S,f=S.version,d=i.toneMapping),c.layers.enableAll(),x.unshift(c,c.geometry,c.material,0,0,null))}function p(x,_){x.getRGB(Ha,Rc(i)),n.buffers.color.setClear(Ha.r,Ha.g,Ha.b,_,o)}function y(){h!==void 0&&(h.geometry.dispose(),h.material.dispose(),h=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0)}return{getClearColor:function(){return a},setClearColor:function(x,_=1){a.set(x),l=_,p(a,l)},getClearAlpha:function(){return l},setClearAlpha:function(x){l=x,p(a,l)},render:v,addToRenderList:m,dispose:y}}function $g(i,t){let e=i.getParameter(i.MAX_VERTEX_ATTRIBS),n={},s=f(null),r=s,o=!1;function a(b,R,L,D,z){let F=!1,k=u(D,L,R);r!==k&&(r=k,c(r.object)),F=d(b,D,L,z),F&&g(b,D,L,z),z!==null&&t.update(z,i.ELEMENT_ARRAY_BUFFER),(F||o)&&(o=!1,_(b,R,L,D),z!==null&&i.bindBuffer(i.ELEMENT_ARRAY_BUFFER,t.get(z).buffer))}function l(){return i.createVertexArray()}function c(b){return i.bindVertexArray(b)}function h(b){return i.deleteVertexArray(b)}function u(b,R,L){let D=L.wireframe===!0,z=n[b.id];z===void 0&&(z={},n[b.id]=z);let F=z[R.id];F===void 0&&(F={},z[R.id]=F);let k=F[D];return k===void 0&&(k=f(l()),F[D]=k),k}function f(b){let R=[],L=[],D=[];for(let z=0;z<e;z++)R[z]=0,L[z]=0,D[z]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:R,enabledAttributes:L,attributeDivisors:D,object:b,attributes:{},index:null}}function d(b,R,L,D){let z=r.attributes,F=R.attributes,k=0,q=L.getAttributes();for(let N in q)if(q[N].location>=0){let tt=z[N],lt=F[N];if(lt===void 0&&(N==="instanceMatrix"&&b.instanceMatrix&&(lt=b.instanceMatrix),N==="instanceColor"&&b.instanceColor&&(lt=b.instanceColor)),tt===void 0||tt.attribute!==lt||lt&&tt.data!==lt.data)return!0;k++}return r.attributesNum!==k||r.index!==D}function g(b,R,L,D){let z={},F=R.attributes,k=0,q=L.getAttributes();for(let N in q)if(q[N].location>=0){let tt=F[N];tt===void 0&&(N==="instanceMatrix"&&b.instanceMatrix&&(tt=b.instanceMatrix),N==="instanceColor"&&b.instanceColor&&(tt=b.instanceColor));let lt={};lt.attribute=tt,tt&&tt.data&&(lt.data=tt.data),z[N]=lt,k++}r.attributes=z,r.attributesNum=k,r.index=D}function v(){let b=r.newAttributes;for(let R=0,L=b.length;R<L;R++)b[R]=0}function m(b){p(b,0)}function p(b,R){let L=r.newAttributes,D=r.enabledAttributes,z=r.attributeDivisors;L[b]=1,D[b]===0&&(i.enableVertexAttribArray(b),D[b]=1),z[b]!==R&&(i.vertexAttribDivisor(b,R),z[b]=R)}function y(){let b=r.newAttributes,R=r.enabledAttributes;for(let L=0,D=R.length;L<D;L++)R[L]!==b[L]&&(i.disableVertexAttribArray(L),R[L]=0)}function x(b,R,L,D,z,F,k){k===!0?i.vertexAttribIPointer(b,R,L,z,F):i.vertexAttribPointer(b,R,L,D,z,F)}function _(b,R,L,D){v();let z=D.attributes,F=L.getAttributes(),k=R.defaultAttributeValues;for(let q in F){let N=F[q];if(N.location>=0){let J=z[q];if(J===void 0&&(q==="instanceMatrix"&&b.instanceMatrix&&(J=b.instanceMatrix),q==="instanceColor"&&b.instanceColor&&(J=b.instanceColor)),J!==void 0){let tt=J.normalized,lt=J.itemSize,mt=t.get(J);if(mt===void 0)continue;let Et=mt.buffer,kt=mt.type,Ut=mt.bytesPerElement,Y=kt===i.INT||kt===i.UNSIGNED_INT||J.gpuType===la;if(J.isInterleavedBufferAttribute){let K=J.data,pt=K.stride,Ct=J.offset;if(K.isInstancedInterleavedBuffer){for(let xt=0;xt<N.locationSize;xt++)p(N.location+xt,K.meshPerAttribute);b.isInstancedMesh!==!0&&D._maxInstanceCount===void 0&&(D._maxInstanceCount=K.meshPerAttribute*K.count)}else for(let xt=0;xt<N.locationSize;xt++)m(N.location+xt);i.bindBuffer(i.ARRAY_BUFFER,Et);for(let xt=0;xt<N.locationSize;xt++)x(N.location+xt,lt/N.locationSize,kt,tt,pt*Ut,(Ct+lt/N.locationSize*xt)*Ut,Y)}else{if(J.isInstancedBufferAttribute){for(let K=0;K<N.locationSize;K++)p(N.location+K,J.meshPerAttribute);b.isInstancedMesh!==!0&&D._maxInstanceCount===void 0&&(D._maxInstanceCount=J.meshPerAttribute*J.count)}else for(let K=0;K<N.locationSize;K++)m(N.location+K);i.bindBuffer(i.ARRAY_BUFFER,Et);for(let K=0;K<N.locationSize;K++)x(N.location+K,lt/N.locationSize,kt,tt,lt*Ut,lt/N.locationSize*K*Ut,Y)}}else if(k!==void 0){let tt=k[q];if(tt!==void 0)switch(tt.length){case 2:i.vertexAttrib2fv(N.location,tt);break;case 3:i.vertexAttrib3fv(N.location,tt);break;case 4:i.vertexAttrib4fv(N.location,tt);break;default:i.vertexAttrib1fv(N.location,tt)}}}}y()}function S(){C();for(let b in n){let R=n[b];for(let L in R){let D=R[L];for(let z in D)h(D[z].object),delete D[z];delete R[L]}delete n[b]}}function T(b){if(n[b.id]===void 0)return;let R=n[b.id];for(let L in R){let D=R[L];for(let z in D)h(D[z].object),delete D[z];delete R[L]}delete n[b.id]}function A(b){for(let R in n){let L=n[R];if(L[b.id]===void 0)continue;let D=L[b.id];for(let z in D)h(D[z].object),delete D[z];delete L[b.id]}}function C(){M(),o=!0,r!==s&&(r=s,c(r.object))}function M(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:a,reset:C,resetDefaultState:M,dispose:S,releaseStatesOfGeometry:T,releaseStatesOfProgram:A,initAttributes:v,enableAttribute:m,disableUnusedAttributes:y}}function Kg(i,t,e){let n;function s(c){n=c}function r(c,h){i.drawArrays(n,c,h),e.update(h,n,1)}function o(c,h,u){u!==0&&(i.drawArraysInstanced(n,c,h,u),e.update(h,n,u))}function a(c,h,u){if(u===0)return;t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,c,0,h,0,u);let d=0;for(let g=0;g<u;g++)d+=h[g];e.update(d,n,1)}function l(c,h,u,f){if(u===0)return;let d=t.get("WEBGL_multi_draw");if(d===null)for(let g=0;g<c.length;g++)o(c[g],h[g],f[g]);else{d.multiDrawArraysInstancedWEBGL(n,c,0,h,0,f,0,u);let g=0;for(let v=0;v<u;v++)g+=h[v]*f[v];e.update(g,n,1)}}this.setMode=s,this.render=r,this.renderInstances=o,this.renderMultiDraw=a,this.renderMultiDrawInstances=l}function jg(i,t,e,n){let s;function r(){if(s!==void 0)return s;if(t.has("EXT_texture_filter_anisotropic")===!0){let A=t.get("EXT_texture_filter_anisotropic");s=i.getParameter(A.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function o(A){return!(A!==je&&n.convert(A)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_FORMAT))}function a(A){let C=A===Ds&&(t.has("EXT_color_buffer_half_float")||t.has("EXT_color_buffer_float"));return!(A!==mn&&n.convert(A)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_TYPE)&&A!==Fn&&!C)}function l(A){if(A==="highp"){if(i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.HIGH_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.HIGH_FLOAT).precision>0)return"highp";A="mediump"}return A==="mediump"&&i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.MEDIUM_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let c=e.precision!==void 0?e.precision:"highp",h=l(c);h!==c&&(console.warn("THREE.WebGLRenderer:",c,"not supported, using",h,"instead."),c=h);let u=e.logarithmicDepthBuffer===!0,f=e.reversedDepthBuffer===!0&&t.has("EXT_clip_control"),d=i.getParameter(i.MAX_TEXTURE_IMAGE_UNITS),g=i.getParameter(i.MAX_VERTEX_TEXTURE_IMAGE_UNITS),v=i.getParameter(i.MAX_TEXTURE_SIZE),m=i.getParameter(i.MAX_CUBE_MAP_TEXTURE_SIZE),p=i.getParameter(i.MAX_VERTEX_ATTRIBS),y=i.getParameter(i.MAX_VERTEX_UNIFORM_VECTORS),x=i.getParameter(i.MAX_VARYING_VECTORS),_=i.getParameter(i.MAX_FRAGMENT_UNIFORM_VECTORS),S=g>0,T=i.getParameter(i.MAX_SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:l,textureFormatReadable:o,textureTypeReadable:a,precision:c,logarithmicDepthBuffer:u,reversedDepthBuffer:f,maxTextures:d,maxVertexTextures:g,maxTextureSize:v,maxCubemapSize:m,maxAttributes:p,maxVertexUniforms:y,maxVaryings:x,maxFragmentUniforms:_,vertexTextures:S,maxSamples:T}}function Qg(i){let t=this,e=null,n=0,s=!1,r=!1,o=new Rn,a=new Ht,l={value:null,needsUpdate:!1};this.uniform=l,this.numPlanes=0,this.numIntersection=0,this.init=function(u,f){let d=u.length!==0||f||n!==0||s;return s=f,n=u.length,d},this.beginShadows=function(){r=!0,h(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(u,f){e=h(u,f,0)},this.setState=function(u,f,d){let g=u.clippingPlanes,v=u.clipIntersection,m=u.clipShadows,p=i.get(u);if(!s||g===null||g.length===0||r&&!m)r?h(null):c();else{let y=r?0:n,x=y*4,_=p.clippingState||null;l.value=_,_=h(g,f,x,d);for(let S=0;S!==x;++S)_[S]=e[S];p.clippingState=_,this.numIntersection=v?this.numPlanes:0,this.numPlanes+=y}};function c(){l.value!==e&&(l.value=e,l.needsUpdate=n>0),t.numPlanes=n,t.numIntersection=0}function h(u,f,d,g){let v=u!==null?u.length:0,m=null;if(v!==0){if(m=l.value,g!==!0||m===null){let p=d+v*4,y=f.matrixWorldInverse;a.getNormalMatrix(y),(m===null||m.length<p)&&(m=new Float32Array(p));for(let x=0,_=d;x!==v;++x,_+=4)o.copy(u[x]).applyMatrix4(y,a),o.normal.toArray(m,_),m[_+3]=o.constant}l.value=m,l.needsUpdate=!0}return t.numPlanes=v,t.numIntersection=0,m}}function t1(i){let t=new WeakMap;function e(o,a){return a===ra?o.mapping=Wi:a===oa&&(o.mapping=Xi),o}function n(o){if(o&&o.isTexture){let a=o.mapping;if(a===ra||a===oa)if(t.has(o)){let l=t.get(o).texture;return e(l,o.mapping)}else{let l=o.image;if(l&&l.height>0){let c=new No(l.height);return c.fromEquirectangularTexture(i,o),t.set(o,c),o.addEventListener("dispose",s),e(c.texture,o.mapping)}else return null}}return o}function s(o){let a=o.target;a.removeEventListener("dispose",s);let l=t.get(a);l!==void 0&&(t.delete(a),l.dispose())}function r(){t=new WeakMap}return{get:n,dispose:r}}var zs=4,Sf=[.125,.215,.35,.446,.526,.582],$i=20,Dc=new $o,wf=new Jt,Uc=null,Fc=0,Nc=0,zc=!1,Ji=(1+Math.sqrt(5))/2,Ns=1/Ji,Tf=[new V(-Ji,Ns,0),new V(Ji,Ns,0),new V(-Ns,0,Ji),new V(Ns,0,Ji),new V(0,Ji,-Ns),new V(0,Ji,Ns),new V(-1,1,-1),new V(1,1,-1),new V(-1,1,1),new V(1,1,1)],e1=new V,Xa=class{constructor(t){this._renderer=t,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(t,e=0,n=.1,s=100,r={}){let{size:o=256,position:a=e1}=r;Uc=this._renderer.getRenderTarget(),Fc=this._renderer.getActiveCubeFace(),Nc=this._renderer.getActiveMipmapLevel(),zc=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(o);let l=this._allocateTargets();return l.depthBuffer=!0,this._sceneToCubeUV(t,n,s,l,a),e>0&&this._blur(l,0,0,e),this._applyPMREM(l),this._cleanup(l),l}fromEquirectangular(t,e=null){return this._fromTexture(t,e)}fromCubemap(t,e=null){return this._fromTexture(t,e)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Cf(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Af(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(t){this._lodMax=Math.floor(Math.log2(t)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let t=0;t<this._lodPlanes.length;t++)this._lodPlanes[t].dispose()}_cleanup(t){this._renderer.setRenderTarget(Uc,Fc,Nc),this._renderer.xr.enabled=zc,t.scissorTest=!1,Ga(t,0,0,t.width,t.height)}_fromTexture(t,e){t.mapping===Wi||t.mapping===Xi?this._setSize(t.image.length===0?16:t.image[0].width||t.image[0].image.width):this._setSize(t.image.width/4),Uc=this._renderer.getRenderTarget(),Fc=this._renderer.getActiveCubeFace(),Nc=this._renderer.getActiveMipmapLevel(),zc=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;let n=e||this._allocateTargets();return this._textureToCubeUV(t,n),this._applyPMREM(n),this._cleanup(n),n}_allocateTargets(){let t=3*Math.max(this._cubeSize,112),e=4*this._cubeSize,n={magFilter:He,minFilter:He,generateMipmaps:!1,type:Ds,format:je,colorSpace:Vi,depthBuffer:!1},s=Ef(t,e,n);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==t||this._pingPongRenderTarget.height!==e){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=Ef(t,e,n);let{_lodMax:r}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=n1(r)),this._blurMaterial=i1(r,t,e)}return s}_compileMaterial(t){let e=new ve(this._lodPlanes[0],t);this._renderer.compile(e,Dc)}_sceneToCubeUV(t,e,n,s,r){let l=new Ne(90,1,e,n),c=[1,-1,1,1,1,1],h=[1,1,1,-1,-1,-1],u=this._renderer,f=u.autoClear,d=u.toneMapping;u.getClearColor(wf),u.toneMapping=ti,u.autoClear=!1,u.state.buffers.depth.getReversed()&&(u.setRenderTarget(s),u.clearDepth(),u.setRenderTarget(null));let v=new dr({name:"PMREM.Background",side:Ge,depthWrite:!1,depthTest:!1}),m=new ve(new Rs,v),p=!1,y=t.background;y?y.isColor&&(v.color.copy(y),t.background=null,p=!0):(v.color.copy(wf),p=!0);for(let x=0;x<6;x++){let _=x%3;_===0?(l.up.set(0,c[x],0),l.position.set(r.x,r.y,r.z),l.lookAt(r.x+h[x],r.y,r.z)):_===1?(l.up.set(0,0,c[x]),l.position.set(r.x,r.y,r.z),l.lookAt(r.x,r.y+h[x],r.z)):(l.up.set(0,c[x],0),l.position.set(r.x,r.y,r.z),l.lookAt(r.x,r.y,r.z+h[x]));let S=this._cubeSize;Ga(s,_*S,x>2?S:0,S,S),u.setRenderTarget(s),p&&u.render(m,l),u.render(t,l)}m.geometry.dispose(),m.material.dispose(),u.toneMapping=d,u.autoClear=f,t.background=y}_textureToCubeUV(t,e){let n=this._renderer,s=t.mapping===Wi||t.mapping===Xi;s?(this._cubemapMaterial===null&&(this._cubemapMaterial=Cf()),this._cubemapMaterial.uniforms.flipEnvMap.value=t.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=Af());let r=s?this._cubemapMaterial:this._equirectMaterial,o=new ve(this._lodPlanes[0],r),a=r.uniforms;a.envMap.value=t;let l=this._cubeSize;Ga(e,0,0,3*l,2*l),n.setRenderTarget(e),n.render(o,Dc)}_applyPMREM(t){let e=this._renderer,n=e.autoClear;e.autoClear=!1;let s=this._lodPlanes.length;for(let r=1;r<s;r++){let o=Math.sqrt(this._sigmas[r]*this._sigmas[r]-this._sigmas[r-1]*this._sigmas[r-1]),a=Tf[(s-r-1)%Tf.length];this._blur(t,r-1,r,o,a)}e.autoClear=n}_blur(t,e,n,s,r){let o=this._pingPongRenderTarget;this._halfBlur(t,o,e,n,s,"latitudinal",r),this._halfBlur(o,t,n,n,s,"longitudinal",r)}_halfBlur(t,e,n,s,r,o,a){let l=this._renderer,c=this._blurMaterial;o!=="latitudinal"&&o!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");let h=3,u=new ve(this._lodPlanes[s],c),f=c.uniforms,d=this._sizeLods[n]-1,g=isFinite(r)?Math.PI/(2*d):2*Math.PI/(2*$i-1),v=r/g,m=isFinite(r)?1+Math.floor(h*v):$i;m>$i&&console.warn(`sigmaRadians, ${r}, is too large and will clip, as it requested ${m} samples when the maximum is set to ${$i}`);let p=[],y=0;for(let A=0;A<$i;++A){let C=A/v,M=Math.exp(-C*C/2);p.push(M),A===0?y+=M:A<m&&(y+=2*M)}for(let A=0;A<p.length;A++)p[A]=p[A]/y;f.envMap.value=t.texture,f.samples.value=m,f.weights.value=p,f.latitudinal.value=o==="latitudinal",a&&(f.poleAxis.value=a);let{_lodMax:x}=this;f.dTheta.value=g,f.mipInt.value=x-n;let _=this._sizeLods[s],S=3*_*(s>x-zs?s-x+zs:0),T=4*(this._cubeSize-_);Ga(e,S,T,3*_,2*_),l.setRenderTarget(e),l.render(u,Dc)}};function n1(i){let t=[],e=[],n=[],s=i,r=i-zs+1+Sf.length;for(let o=0;o<r;o++){let a=Math.pow(2,s);e.push(a);let l=1/a;o>i-zs?l=Sf[o-i+zs-1]:o===0&&(l=0),n.push(l);let c=1/(a-2),h=-c,u=1+c,f=[h,h,u,h,u,u,h,h,u,u,h,u],d=6,g=6,v=3,m=2,p=1,y=new Float32Array(v*g*d),x=new Float32Array(m*g*d),_=new Float32Array(p*g*d);for(let T=0;T<d;T++){let A=T%3*2/3-1,C=T>2?0:-1,M=[A,C,0,A+2/3,C,0,A+2/3,C+1,0,A,C,0,A+2/3,C+1,0,A,C+1,0];y.set(M,v*g*T),x.set(f,m*g*T);let b=[T,T,T,T,T,T];_.set(b,p*g*T)}let S=new Te;S.setAttribute("position",new Se(y,v)),S.setAttribute("uv",new Se(x,m)),S.setAttribute("faceIndex",new Se(_,p)),t.push(S),s>zs&&s--}return{lodPlanes:t,sizeLods:e,sigmas:n}}function Ef(i,t,e){let n=new Pn(i,t,e);return n.texture.mapping=Ar,n.texture.name="PMREM.cubeUv",n.scissorTest=!0,n}function Ga(i,t,e,n,s){i.viewport.set(t,e,n,s),i.scissor.set(t,e,n,s)}function i1(i,t,e){let n=new Float32Array($i),s=new V(0,1,0);return new ye({name:"SphericalGaussianBlur",defines:{n:$i,CUBEUV_TEXEL_WIDTH:1/t,CUBEUV_TEXEL_HEIGHT:1/e,CUBEUV_MAX_MIP:`${i}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:n},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:s}},vertexShader:Yc(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform int samples;
			uniform float weights[ n ];
			uniform bool latitudinal;
			uniform float dTheta;
			uniform float mipInt;
			uniform vec3 poleAxis;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			vec3 getSample( float theta, vec3 axis ) {

				float cosTheta = cos( theta );
				// Rodrigues' axis-angle rotation
				vec3 sampleDirection = vOutputDirection * cosTheta
					+ cross( axis, vOutputDirection ) * sin( theta )
					+ axis * dot( axis, vOutputDirection ) * ( 1.0 - cosTheta );

				return bilinearCubeUV( envMap, sampleDirection, mipInt );

			}

			void main() {

				vec3 axis = latitudinal ? poleAxis : cross( poleAxis, vOutputDirection );

				if ( all( equal( axis, vec3( 0.0 ) ) ) ) {

					axis = vec3( vOutputDirection.z, 0.0, - vOutputDirection.x );

				}

				axis = normalize( axis );

				gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 );
				gl_FragColor.rgb += weights[ 0 ] * getSample( 0.0, axis );

				for ( int i = 1; i < n; i++ ) {

					if ( i >= samples ) {

						break;

					}

					float theta = dTheta * float( i );
					gl_FragColor.rgb += weights[ i ] * getSample( -1.0 * theta, axis );
					gl_FragColor.rgb += weights[ i ] * getSample( theta, axis );

				}

			}
		`,blending:Qn,depthTest:!1,depthWrite:!1})}function Af(){return new ye({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:Yc(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;

			#include <common>

			void main() {

				vec3 outputDirection = normalize( vOutputDirection );
				vec2 uv = equirectUv( outputDirection );

				gl_FragColor = vec4( texture2D ( envMap, uv ).rgb, 1.0 );

			}
		`,blending:Qn,depthTest:!1,depthWrite:!1})}function Cf(){return new ye({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:Yc(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:Qn,depthTest:!1,depthWrite:!1})}function Yc(){return`

		precision mediump float;
		precision mediump int;

		attribute float faceIndex;

		varying vec3 vOutputDirection;

		// RH coordinate system; PMREM face-indexing convention
		vec3 getDirection( vec2 uv, float face ) {

			uv = 2.0 * uv - 1.0;

			vec3 direction = vec3( uv, 1.0 );

			if ( face == 0.0 ) {

				direction = direction.zyx; // ( 1, v, u ) pos x

			} else if ( face == 1.0 ) {

				direction = direction.xzy;
				direction.xz *= -1.0; // ( -u, 1, -v ) pos y

			} else if ( face == 2.0 ) {

				direction.x *= -1.0; // ( -u, v, 1 ) pos z

			} else if ( face == 3.0 ) {

				direction = direction.zyx;
				direction.xz *= -1.0; // ( -1, v, -u ) neg x

			} else if ( face == 4.0 ) {

				direction = direction.xzy;
				direction.xy *= -1.0; // ( -u, -1, v ) neg y

			} else if ( face == 5.0 ) {

				direction.z *= -1.0; // ( u, v, -1 ) neg z

			}

			return direction;

		}

		void main() {

			vOutputDirection = getDirection( uv, faceIndex );
			gl_Position = vec4( position, 1.0 );

		}
	`}function s1(i){let t=new WeakMap,e=null;function n(a){if(a&&a.isTexture){let l=a.mapping,c=l===ra||l===oa,h=l===Wi||l===Xi;if(c||h){let u=t.get(a),f=u!==void 0?u.texture.pmremVersion:0;if(a.isRenderTargetTexture&&a.pmremVersion!==f)return e===null&&(e=new Xa(i)),u=c?e.fromEquirectangular(a,u):e.fromCubemap(a,u),u.texture.pmremVersion=a.pmremVersion,t.set(a,u),u.texture;if(u!==void 0)return u.texture;{let d=a.image;return c&&d&&d.height>0||h&&d&&s(d)?(e===null&&(e=new Xa(i)),u=c?e.fromEquirectangular(a):e.fromCubemap(a),u.texture.pmremVersion=a.pmremVersion,t.set(a,u),a.addEventListener("dispose",r),u.texture):null}}}return a}function s(a){let l=0,c=6;for(let h=0;h<c;h++)a[h]!==void 0&&l++;return l===c}function r(a){let l=a.target;l.removeEventListener("dispose",r);let c=t.get(l);c!==void 0&&(t.delete(l),c.dispose())}function o(){t=new WeakMap,e!==null&&(e.dispose(),e=null)}return{get:n,dispose:o}}function r1(i){let t={};function e(n){if(t[n]!==void 0)return t[n];let s;switch(n){case"WEBGL_depth_texture":s=i.getExtension("WEBGL_depth_texture")||i.getExtension("MOZ_WEBGL_depth_texture")||i.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":s=i.getExtension("EXT_texture_filter_anisotropic")||i.getExtension("MOZ_EXT_texture_filter_anisotropic")||i.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":s=i.getExtension("WEBGL_compressed_texture_s3tc")||i.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||i.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":s=i.getExtension("WEBGL_compressed_texture_pvrtc")||i.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:s=i.getExtension(n)}return t[n]=s,s}return{has:function(n){return e(n)!==null},init:function(){e("EXT_color_buffer_float"),e("WEBGL_clip_cull_distance"),e("OES_texture_float_linear"),e("EXT_color_buffer_half_float"),e("WEBGL_multisampled_render_to_texture"),e("WEBGL_render_shared_exponent")},get:function(n){let s=e(n);return s===null&&As("THREE.WebGLRenderer: "+n+" extension not supported."),s}}}function o1(i,t,e,n){let s={},r=new WeakMap;function o(u){let f=u.target;f.index!==null&&t.remove(f.index);for(let g in f.attributes)t.remove(f.attributes[g]);f.removeEventListener("dispose",o),delete s[f.id];let d=r.get(f);d&&(t.remove(d),r.delete(f)),n.releaseStatesOfGeometry(f),f.isInstancedBufferGeometry===!0&&delete f._maxInstanceCount,e.memory.geometries--}function a(u,f){return s[f.id]===!0||(f.addEventListener("dispose",o),s[f.id]=!0,e.memory.geometries++),f}function l(u){let f=u.attributes;for(let d in f)t.update(f[d],i.ARRAY_BUFFER)}function c(u){let f=[],d=u.index,g=u.attributes.position,v=0;if(d!==null){let y=d.array;v=d.version;for(let x=0,_=y.length;x<_;x+=3){let S=y[x+0],T=y[x+1],A=y[x+2];f.push(S,T,T,A,A,S)}}else if(g!==void 0){let y=g.array;v=g.version;for(let x=0,_=y.length/3-1;x<_;x+=3){let S=x+0,T=x+1,A=x+2;f.push(S,T,T,A,A,S)}}else return;let m=new(Cc(f)?mr:pr)(f,1);m.version=v;let p=r.get(u);p&&t.remove(p),r.set(u,m)}function h(u){let f=r.get(u);if(f){let d=u.index;d!==null&&f.version<d.version&&c(u)}else c(u);return r.get(u)}return{get:a,update:l,getWireframeAttribute:h}}function a1(i,t,e){let n;function s(f){n=f}let r,o;function a(f){r=f.type,o=f.bytesPerElement}function l(f,d){i.drawElements(n,d,r,f*o),e.update(d,n,1)}function c(f,d,g){g!==0&&(i.drawElementsInstanced(n,d,r,f*o,g),e.update(d,n,g))}function h(f,d,g){if(g===0)return;t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,d,0,r,f,0,g);let m=0;for(let p=0;p<g;p++)m+=d[p];e.update(m,n,1)}function u(f,d,g,v){if(g===0)return;let m=t.get("WEBGL_multi_draw");if(m===null)for(let p=0;p<f.length;p++)c(f[p]/o,d[p],v[p]);else{m.multiDrawElementsInstancedWEBGL(n,d,0,r,f,0,v,0,g);let p=0;for(let y=0;y<g;y++)p+=d[y]*v[y];e.update(p,n,1)}}this.setMode=s,this.setIndex=a,this.render=l,this.renderInstances=c,this.renderMultiDraw=h,this.renderMultiDrawInstances=u}function l1(i){let t={geometries:0,textures:0},e={frame:0,calls:0,triangles:0,points:0,lines:0};function n(r,o,a){switch(e.calls++,o){case i.TRIANGLES:e.triangles+=a*(r/3);break;case i.LINES:e.lines+=a*(r/2);break;case i.LINE_STRIP:e.lines+=a*(r-1);break;case i.LINE_LOOP:e.lines+=a*r;break;case i.POINTS:e.points+=a*r;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",o);break}}function s(){e.calls=0,e.triangles=0,e.points=0,e.lines=0}return{memory:t,render:e,programs:null,autoReset:!0,reset:s,update:n}}function c1(i,t,e){let n=new WeakMap,s=new Zt;function r(o,a,l){let c=o.morphTargetInfluences,h=a.morphAttributes.position||a.morphAttributes.normal||a.morphAttributes.color,u=h!==void 0?h.length:0,f=n.get(a);if(f===void 0||f.count!==u){let M=function(){A.dispose(),n.delete(a),a.removeEventListener("dispose",M)};f!==void 0&&f.texture.dispose();let d=a.morphAttributes.position!==void 0,g=a.morphAttributes.normal!==void 0,v=a.morphAttributes.color!==void 0,m=a.morphAttributes.position||[],p=a.morphAttributes.normal||[],y=a.morphAttributes.color||[],x=0;d===!0&&(x=1),g===!0&&(x=2),v===!0&&(x=3);let _=a.attributes.position.count*x,S=1;_>t.maxTextureSize&&(S=Math.ceil(_/t.maxTextureSize),_=t.maxTextureSize);let T=new Float32Array(_*S*4*u),A=new ur(T,_,S,u);A.type=Fn,A.needsUpdate=!0;let C=x*4;for(let b=0;b<u;b++){let R=m[b],L=p[b],D=y[b],z=_*S*4*b;for(let F=0;F<R.count;F++){let k=F*C;d===!0&&(s.fromBufferAttribute(R,F),T[z+k+0]=s.x,T[z+k+1]=s.y,T[z+k+2]=s.z,T[z+k+3]=0),g===!0&&(s.fromBufferAttribute(L,F),T[z+k+4]=s.x,T[z+k+5]=s.y,T[z+k+6]=s.z,T[z+k+7]=0),v===!0&&(s.fromBufferAttribute(D,F),T[z+k+8]=s.x,T[z+k+9]=s.y,T[z+k+10]=s.z,T[z+k+11]=D.itemSize===4?s.w:1)}}f={count:u,texture:A,size:new qt(_,S)},n.set(a,f),a.addEventListener("dispose",M)}if(o.isInstancedMesh===!0&&o.morphTexture!==null)l.getUniforms().setValue(i,"morphTexture",o.morphTexture,e);else{let d=0;for(let v=0;v<c.length;v++)d+=c[v];let g=a.morphTargetsRelative?1:1-d;l.getUniforms().setValue(i,"morphTargetBaseInfluence",g),l.getUniforms().setValue(i,"morphTargetInfluences",c)}l.getUniforms().setValue(i,"morphTargetsTexture",f.texture,e),l.getUniforms().setValue(i,"morphTargetsTextureSize",f.size)}return{update:r}}function h1(i,t,e,n){let s=new WeakMap;function r(l){let c=n.render.frame,h=l.geometry,u=t.get(l,h);if(s.get(u)!==c&&(t.update(u),s.set(u,c)),l.isInstancedMesh&&(l.hasEventListener("dispose",a)===!1&&l.addEventListener("dispose",a),s.get(l)!==c&&(e.update(l.instanceMatrix,i.ARRAY_BUFFER),l.instanceColor!==null&&e.update(l.instanceColor,i.ARRAY_BUFFER),s.set(l,c))),l.isSkinnedMesh){let f=l.skeleton;s.get(f)!==c&&(f.update(),s.set(f,c))}return u}function o(){s=new WeakMap}function a(l){let c=l.target;c.removeEventListener("dispose",a),e.remove(c.instanceMatrix),c.instanceColor!==null&&e.remove(c.instanceColor)}return{update:r,dispose:o}}var Yf=new ze,Rf=new Mr(1,1),Zf=new ur,Jf=new Do,$f=new vr,If=[],Pf=[],Lf=new Float32Array(16),Df=new Float32Array(9),Uf=new Float32Array(4);function Os(i,t,e){let n=i[0];if(n<=0||n>0)return i;let s=t*e,r=If[s];if(r===void 0&&(r=new Float32Array(s),If[s]=r),t!==0){n.toArray(r,0);for(let o=1,a=0;o!==t;++o)a+=e,i[o].toArray(r,a)}return r}function Ee(i,t){if(i.length!==t.length)return!1;for(let e=0,n=i.length;e<n;e++)if(i[e]!==t[e])return!1;return!0}function Ae(i,t){for(let e=0,n=t.length;e<n;e++)i[e]=t[e]}function Ya(i,t){let e=Pf[t];e===void 0&&(e=new Int32Array(t),Pf[t]=e);for(let n=0;n!==t;++n)e[n]=i.allocateTextureUnit();return e}function u1(i,t){let e=this.cache;e[0]!==t&&(i.uniform1f(this.addr,t),e[0]=t)}function f1(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2f(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Ee(e,t))return;i.uniform2fv(this.addr,t),Ae(e,t)}}function d1(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3f(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else if(t.r!==void 0)(e[0]!==t.r||e[1]!==t.g||e[2]!==t.b)&&(i.uniform3f(this.addr,t.r,t.g,t.b),e[0]=t.r,e[1]=t.g,e[2]=t.b);else{if(Ee(e,t))return;i.uniform3fv(this.addr,t),Ae(e,t)}}function p1(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4f(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Ee(e,t))return;i.uniform4fv(this.addr,t),Ae(e,t)}}function m1(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(Ee(e,t))return;i.uniformMatrix2fv(this.addr,!1,t),Ae(e,t)}else{if(Ee(e,n))return;Uf.set(n),i.uniformMatrix2fv(this.addr,!1,Uf),Ae(e,n)}}function g1(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(Ee(e,t))return;i.uniformMatrix3fv(this.addr,!1,t),Ae(e,t)}else{if(Ee(e,n))return;Df.set(n),i.uniformMatrix3fv(this.addr,!1,Df),Ae(e,n)}}function v1(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(Ee(e,t))return;i.uniformMatrix4fv(this.addr,!1,t),Ae(e,t)}else{if(Ee(e,n))return;Lf.set(n),i.uniformMatrix4fv(this.addr,!1,Lf),Ae(e,n)}}function x1(i,t){let e=this.cache;e[0]!==t&&(i.uniform1i(this.addr,t),e[0]=t)}function y1(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2i(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Ee(e,t))return;i.uniform2iv(this.addr,t),Ae(e,t)}}function _1(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3i(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(Ee(e,t))return;i.uniform3iv(this.addr,t),Ae(e,t)}}function M1(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4i(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Ee(e,t))return;i.uniform4iv(this.addr,t),Ae(e,t)}}function b1(i,t){let e=this.cache;e[0]!==t&&(i.uniform1ui(this.addr,t),e[0]=t)}function S1(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2ui(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Ee(e,t))return;i.uniform2uiv(this.addr,t),Ae(e,t)}}function w1(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3ui(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(Ee(e,t))return;i.uniform3uiv(this.addr,t),Ae(e,t)}}function T1(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4ui(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Ee(e,t))return;i.uniform4uiv(this.addr,t),Ae(e,t)}}function E1(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_2D_SHADOW?(Rf.compareFunction=Ec,r=Rf):r=Yf,e.setTexture2D(t||r,s)}function A1(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),e.setTexture3D(t||Jf,s)}function C1(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),e.setTextureCube(t||$f,s)}function R1(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),e.setTexture2DArray(t||Zf,s)}function I1(i){switch(i){case 5126:return u1;case 35664:return f1;case 35665:return d1;case 35666:return p1;case 35674:return m1;case 35675:return g1;case 35676:return v1;case 5124:case 35670:return x1;case 35667:case 35671:return y1;case 35668:case 35672:return _1;case 35669:case 35673:return M1;case 5125:return b1;case 36294:return S1;case 36295:return w1;case 36296:return T1;case 35678:case 36198:case 36298:case 36306:case 35682:return E1;case 35679:case 36299:case 36307:return A1;case 35680:case 36300:case 36308:case 36293:return C1;case 36289:case 36303:case 36311:case 36292:return R1}}function P1(i,t){i.uniform1fv(this.addr,t)}function L1(i,t){let e=Os(t,this.size,2);i.uniform2fv(this.addr,e)}function D1(i,t){let e=Os(t,this.size,3);i.uniform3fv(this.addr,e)}function U1(i,t){let e=Os(t,this.size,4);i.uniform4fv(this.addr,e)}function F1(i,t){let e=Os(t,this.size,4);i.uniformMatrix2fv(this.addr,!1,e)}function N1(i,t){let e=Os(t,this.size,9);i.uniformMatrix3fv(this.addr,!1,e)}function z1(i,t){let e=Os(t,this.size,16);i.uniformMatrix4fv(this.addr,!1,e)}function k1(i,t){i.uniform1iv(this.addr,t)}function O1(i,t){i.uniform2iv(this.addr,t)}function B1(i,t){i.uniform3iv(this.addr,t)}function V1(i,t){i.uniform4iv(this.addr,t)}function H1(i,t){i.uniform1uiv(this.addr,t)}function G1(i,t){i.uniform2uiv(this.addr,t)}function W1(i,t){i.uniform3uiv(this.addr,t)}function X1(i,t){i.uniform4uiv(this.addr,t)}function q1(i,t,e){let n=this.cache,s=t.length,r=Ya(e,s);Ee(n,r)||(i.uniform1iv(this.addr,r),Ae(n,r));for(let o=0;o!==s;++o)e.setTexture2D(t[o]||Yf,r[o])}function Y1(i,t,e){let n=this.cache,s=t.length,r=Ya(e,s);Ee(n,r)||(i.uniform1iv(this.addr,r),Ae(n,r));for(let o=0;o!==s;++o)e.setTexture3D(t[o]||Jf,r[o])}function Z1(i,t,e){let n=this.cache,s=t.length,r=Ya(e,s);Ee(n,r)||(i.uniform1iv(this.addr,r),Ae(n,r));for(let o=0;o!==s;++o)e.setTextureCube(t[o]||$f,r[o])}function J1(i,t,e){let n=this.cache,s=t.length,r=Ya(e,s);Ee(n,r)||(i.uniform1iv(this.addr,r),Ae(n,r));for(let o=0;o!==s;++o)e.setTexture2DArray(t[o]||Zf,r[o])}function $1(i){switch(i){case 5126:return P1;case 35664:return L1;case 35665:return D1;case 35666:return U1;case 35674:return F1;case 35675:return N1;case 35676:return z1;case 5124:case 35670:return k1;case 35667:case 35671:return O1;case 35668:case 35672:return B1;case 35669:case 35673:return V1;case 5125:return H1;case 36294:return G1;case 36295:return W1;case 36296:return X1;case 35678:case 36198:case 36298:case 36306:case 35682:return q1;case 35679:case 36299:case 36307:return Y1;case 35680:case 36300:case 36308:case 36293:return Z1;case 36289:case 36303:case 36311:case 36292:return J1}}var Oc=class{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.setValue=I1(e.type)}},Bc=class{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.size=e.size,this.setValue=$1(e.type)}},Vc=class{constructor(t){this.id=t,this.seq=[],this.map={}}setValue(t,e,n){let s=this.seq;for(let r=0,o=s.length;r!==o;++r){let a=s[r];a.setValue(t,e[a.id],n)}}},kc=/(\w+)(\])?(\[|\.)?/g;function Ff(i,t){i.seq.push(t),i.map[t.id]=t}function K1(i,t,e){let n=i.name,s=n.length;for(kc.lastIndex=0;;){let r=kc.exec(n),o=kc.lastIndex,a=r[1],l=r[2]==="]",c=r[3];if(l&&(a=a|0),c===void 0||c==="["&&o+2===s){Ff(e,c===void 0?new Oc(a,i,t):new Bc(a,i,t));break}else{let u=e.map[a];u===void 0&&(u=new Vc(a),Ff(e,u)),e=u}}}var ks=class{constructor(t,e){this.seq=[],this.map={};let n=t.getProgramParameter(e,t.ACTIVE_UNIFORMS);for(let s=0;s<n;++s){let r=t.getActiveUniform(e,s),o=t.getUniformLocation(e,r.name);K1(r,o,this)}}setValue(t,e,n,s){let r=this.map[e];r!==void 0&&r.setValue(t,n,s)}setOptional(t,e,n){let s=e[n];s!==void 0&&this.setValue(t,n,s)}static upload(t,e,n,s){for(let r=0,o=e.length;r!==o;++r){let a=e[r],l=n[a.id];l.needsUpdate!==!1&&a.setValue(t,l.value,s)}}static seqWithValue(t,e){let n=[];for(let s=0,r=t.length;s!==r;++s){let o=t[s];o.id in e&&n.push(o)}return n}};function Nf(i,t,e){let n=i.createShader(t);return i.shaderSource(n,e),i.compileShader(n),n}var j1=37297,Q1=0;function tv(i,t){let e=i.split(`
`),n=[],s=Math.max(t-6,0),r=Math.min(t+6,e.length);for(let o=s;o<r;o++){let a=o+1;n.push(`${a===t?">":" "} ${a}: ${e[o]}`)}return n.join(`
`)}var zf=new Ht;function ev(i){$t._getMatrix(zf,$t.workingColorSpace,i);let t=`mat3( ${zf.elements.map(e=>e.toFixed(4))} )`;switch($t.getTransfer(i)){case lr:return[t,"LinearTransferOETF"];case se:return[t,"sRGBTransferOETF"];default:return console.warn("THREE.WebGLProgram: Unsupported color space: ",i),[t,"LinearTransferOETF"]}}function kf(i,t,e){let n=i.getShaderParameter(t,i.COMPILE_STATUS),r=(i.getShaderInfoLog(t)||"").trim();if(n&&r==="")return"";let o=/ERROR: 0:(\d+)/.exec(r);if(o){let a=parseInt(o[1]);return e.toUpperCase()+`

`+r+`

`+tv(i.getShaderSource(t),a)}else return r}function nv(i,t){let e=ev(t);return[`vec4 ${i}( vec4 value ) {`,`	return ${e[1]}( vec4( value.rgb * ${e[0]}, value.a ) );`,"}"].join(`
`)}function iv(i,t){let e;switch(t){case ju:e="Linear";break;case Qu:e="Reinhard";break;case tf:e="Cineon";break;case ef:e="ACESFilmic";break;case sf:e="AgX";break;case rf:e="Neutral";break;case nf:e="Custom";break;default:console.warn("THREE.WebGLProgram: Unsupported toneMapping:",t),e="Linear"}return"vec3 "+i+"( vec3 color ) { return "+e+"ToneMapping( color ); }"}var Wa=new V;function sv(){$t.getLuminanceCoefficients(Wa);let i=Wa.x.toFixed(4),t=Wa.y.toFixed(4),e=Wa.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${i}, ${t}, ${e} );`,"	return dot( weights, rgb );","}"].join(`
`)}function rv(i){return[i.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",i.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(Ur).join(`
`)}function ov(i){let t=[];for(let e in i){let n=i[e];n!==!1&&t.push("#define "+e+" "+n)}return t.join(`
`)}function av(i,t){let e={},n=i.getProgramParameter(t,i.ACTIVE_ATTRIBUTES);for(let s=0;s<n;s++){let r=i.getActiveAttrib(t,s),o=r.name,a=1;r.type===i.FLOAT_MAT2&&(a=2),r.type===i.FLOAT_MAT3&&(a=3),r.type===i.FLOAT_MAT4&&(a=4),e[o]={type:r.type,location:i.getAttribLocation(t,o),locationSize:a}}return e}function Ur(i){return i!==""}function Of(i,t){let e=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return i.replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,e).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows)}function Bf(i,t){return i.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var lv=/^[ \t]*#include +<([\w\d./]+)>/gm;function Hc(i){return i.replace(lv,hv)}var cv=new Map;function hv(i,t){let e=Wt[t];if(e===void 0){let n=cv.get(t);if(n!==void 0)e=Wt[n],console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',t,n);else throw new Error("Can not resolve #include <"+t+">")}return Hc(e)}var uv=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Vf(i){return i.replace(uv,fv)}function fv(i,t,e,n){let s="";for(let r=parseInt(t);r<parseInt(e);r++)s+=n.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return s}function Hf(i){let t=`precision ${i.precision} float;
	precision ${i.precision} int;
	precision ${i.precision} sampler2D;
	precision ${i.precision} samplerCube;
	precision ${i.precision} sampler3D;
	precision ${i.precision} sampler2DArray;
	precision ${i.precision} sampler2DShadow;
	precision ${i.precision} samplerCubeShadow;
	precision ${i.precision} sampler2DArrayShadow;
	precision ${i.precision} isampler2D;
	precision ${i.precision} isampler3D;
	precision ${i.precision} isamplerCube;
	precision ${i.precision} isampler2DArray;
	precision ${i.precision} usampler2D;
	precision ${i.precision} usampler3D;
	precision ${i.precision} usamplerCube;
	precision ${i.precision} usampler2DArray;
	`;return i.precision==="highp"?t+=`
#define HIGH_PRECISION`:i.precision==="mediump"?t+=`
#define MEDIUM_PRECISION`:i.precision==="lowp"&&(t+=`
#define LOW_PRECISION`),t}function dv(i){let t="SHADOWMAP_TYPE_BASIC";return i.shadowMapType===uc?t="SHADOWMAP_TYPE_PCF":i.shadowMapType===Pu?t="SHADOWMAP_TYPE_PCF_SOFT":i.shadowMapType===Dn&&(t="SHADOWMAP_TYPE_VSM"),t}function pv(i){let t="ENVMAP_TYPE_CUBE";if(i.envMap)switch(i.envMapMode){case Wi:case Xi:t="ENVMAP_TYPE_CUBE";break;case Ar:t="ENVMAP_TYPE_CUBE_UV";break}return t}function mv(i){let t="ENVMAP_MODE_REFLECTION";if(i.envMap)switch(i.envMapMode){case Xi:t="ENVMAP_MODE_REFRACTION";break}return t}function gv(i){let t="ENVMAP_BLENDING_NONE";if(i.envMap)switch(i.combine){case mc:t="ENVMAP_BLENDING_MULTIPLY";break;case $u:t="ENVMAP_BLENDING_MIX";break;case Ku:t="ENVMAP_BLENDING_ADD";break}return t}function vv(i){let t=i.envMapCubeUVHeight;if(t===null)return null;let e=Math.log2(t)-2,n=1/t;return{texelWidth:1/(3*Math.max(Math.pow(2,e),112)),texelHeight:n,maxMip:e}}function xv(i,t,e,n){let s=i.getContext(),r=e.defines,o=e.vertexShader,a=e.fragmentShader,l=dv(e),c=pv(e),h=mv(e),u=gv(e),f=vv(e),d=rv(e),g=ov(r),v=s.createProgram(),m,p,y=e.glslVersion?"#version "+e.glslVersion+`
`:"";e.isRawShaderMaterial?(m=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g].filter(Ur).join(`
`),m.length>0&&(m+=`
`),p=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g].filter(Ur).join(`
`),p.length>0&&(p+=`
`)):(m=[Hf(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g,e.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",e.batching?"#define USE_BATCHING":"",e.batchingColor?"#define USE_BATCHING_COLOR":"",e.instancing?"#define USE_INSTANCING":"",e.instancingColor?"#define USE_INSTANCING_COLOR":"",e.instancingMorph?"#define USE_INSTANCING_MORPH":"",e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.map?"#define USE_MAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+h:"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.displacementMap?"#define USE_DISPLACEMENTMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.mapUv?"#define MAP_UV "+e.mapUv:"",e.alphaMapUv?"#define ALPHAMAP_UV "+e.alphaMapUv:"",e.lightMapUv?"#define LIGHTMAP_UV "+e.lightMapUv:"",e.aoMapUv?"#define AOMAP_UV "+e.aoMapUv:"",e.emissiveMapUv?"#define EMISSIVEMAP_UV "+e.emissiveMapUv:"",e.bumpMapUv?"#define BUMPMAP_UV "+e.bumpMapUv:"",e.normalMapUv?"#define NORMALMAP_UV "+e.normalMapUv:"",e.displacementMapUv?"#define DISPLACEMENTMAP_UV "+e.displacementMapUv:"",e.metalnessMapUv?"#define METALNESSMAP_UV "+e.metalnessMapUv:"",e.roughnessMapUv?"#define ROUGHNESSMAP_UV "+e.roughnessMapUv:"",e.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+e.anisotropyMapUv:"",e.clearcoatMapUv?"#define CLEARCOATMAP_UV "+e.clearcoatMapUv:"",e.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+e.clearcoatNormalMapUv:"",e.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+e.clearcoatRoughnessMapUv:"",e.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+e.iridescenceMapUv:"",e.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+e.iridescenceThicknessMapUv:"",e.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+e.sheenColorMapUv:"",e.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+e.sheenRoughnessMapUv:"",e.specularMapUv?"#define SPECULARMAP_UV "+e.specularMapUv:"",e.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+e.specularColorMapUv:"",e.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+e.specularIntensityMapUv:"",e.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+e.transmissionMapUv:"",e.thicknessMapUv?"#define THICKNESSMAP_UV "+e.thicknessMapUv:"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.flatShading?"#define FLAT_SHADED":"",e.skinning?"#define USE_SKINNING":"",e.morphTargets?"#define USE_MORPHTARGETS":"",e.morphNormals&&e.flatShading===!1?"#define USE_MORPHNORMALS":"",e.morphColors?"#define USE_MORPHCOLORS":"",e.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+e.morphTextureStride:"",e.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+e.morphTargetsCount:"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+l:"",e.sizeAttenuation?"#define USE_SIZEATTENUATION":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",e.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(Ur).join(`
`),p=[Hf(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g,e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",e.map?"#define USE_MAP":"",e.matcap?"#define USE_MATCAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+c:"",e.envMap?"#define "+h:"",e.envMap?"#define "+u:"",f?"#define CUBEUV_TEXEL_WIDTH "+f.texelWidth:"",f?"#define CUBEUV_TEXEL_HEIGHT "+f.texelHeight:"",f?"#define CUBEUV_MAX_MIP "+f.maxMip+".0":"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoat?"#define USE_CLEARCOAT":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.dispersion?"#define USE_DISPERSION":"",e.iridescence?"#define USE_IRIDESCENCE":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaTest?"#define USE_ALPHATEST":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.sheen?"#define USE_SHEEN":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors||e.instancingColor||e.batchingColor?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.gradientMap?"#define USE_GRADIENTMAP":"",e.flatShading?"#define FLAT_SHADED":"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+l:"",e.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",e.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",e.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",e.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",e.toneMapping!==ti?"#define TONE_MAPPING":"",e.toneMapping!==ti?Wt.tonemapping_pars_fragment:"",e.toneMapping!==ti?iv("toneMapping",e.toneMapping):"",e.dithering?"#define DITHERING":"",e.opaque?"#define OPAQUE":"",Wt.colorspace_pars_fragment,nv("linearToOutputTexel",e.outputColorSpace),sv(),e.useDepthPacking?"#define DEPTH_PACKING "+e.depthPacking:"",`
`].filter(Ur).join(`
`)),o=Hc(o),o=Of(o,e),o=Bf(o,e),a=Hc(a),a=Of(a,e),a=Bf(a,e),o=Vf(o),a=Vf(a),e.isRawShaderMaterial!==!0&&(y=`#version 300 es
`,m=[d,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+m,p=["#define varying in",e.glslVersion===Ac?"":"layout(location = 0) out highp vec4 pc_fragColor;",e.glslVersion===Ac?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+p);let x=y+m+o,_=y+p+a,S=Nf(s,s.VERTEX_SHADER,x),T=Nf(s,s.FRAGMENT_SHADER,_);s.attachShader(v,S),s.attachShader(v,T),e.index0AttributeName!==void 0?s.bindAttribLocation(v,0,e.index0AttributeName):e.morphTargets===!0&&s.bindAttribLocation(v,0,"position"),s.linkProgram(v);function A(R){if(i.debug.checkShaderErrors){let L=s.getProgramInfoLog(v)||"",D=s.getShaderInfoLog(S)||"",z=s.getShaderInfoLog(T)||"",F=L.trim(),k=D.trim(),q=z.trim(),N=!0,J=!0;if(s.getProgramParameter(v,s.LINK_STATUS)===!1)if(N=!1,typeof i.debug.onShaderError=="function")i.debug.onShaderError(s,v,S,T);else{let tt=kf(s,S,"vertex"),lt=kf(s,T,"fragment");console.error("THREE.WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(v,s.VALIDATE_STATUS)+`

Material Name: `+R.name+`
Material Type: `+R.type+`

Program Info Log: `+F+`
`+tt+`
`+lt)}else F!==""?console.warn("THREE.WebGLProgram: Program Info Log:",F):(k===""||q==="")&&(J=!1);J&&(R.diagnostics={runnable:N,programLog:F,vertexShader:{log:k,prefix:m},fragmentShader:{log:q,prefix:p}})}s.deleteShader(S),s.deleteShader(T),C=new ks(s,v),M=av(s,v)}let C;this.getUniforms=function(){return C===void 0&&A(this),C};let M;this.getAttributes=function(){return M===void 0&&A(this),M};let b=e.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return b===!1&&(b=s.getProgramParameter(v,j1)),b},this.destroy=function(){n.releaseStatesOfProgram(this),s.deleteProgram(v),this.program=void 0},this.type=e.shaderType,this.name=e.shaderName,this.id=Q1++,this.cacheKey=t,this.usedTimes=1,this.program=v,this.vertexShader=S,this.fragmentShader=T,this}var yv=0,Gc=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(t){let e=t.vertexShader,n=t.fragmentShader,s=this._getShaderStage(e),r=this._getShaderStage(n),o=this._getShaderCacheForMaterial(t);return o.has(s)===!1&&(o.add(s),s.usedTimes++),o.has(r)===!1&&(o.add(r),r.usedTimes++),this}remove(t){let e=this.materialCache.get(t);for(let n of e)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(t),this}getVertexShaderID(t){return this._getShaderStage(t.vertexShader).id}getFragmentShaderID(t){return this._getShaderStage(t.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(t){let e=this.materialCache,n=e.get(t);return n===void 0&&(n=new Set,e.set(t,n)),n}_getShaderStage(t){let e=this.shaderCache,n=e.get(t);return n===void 0&&(n=new Wc(t),e.set(t,n)),n}},Wc=class{constructor(t){this.id=yv++,this.code=t,this.usedTimes=0}};function _v(i,t,e,n,s,r,o){let a=new fr,l=new Gc,c=new Set,h=[],u=s.logarithmicDepthBuffer,f=s.vertexTextures,d=s.precision,g={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distanceRGBA",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function v(M){return c.add(M),M===0?"uv":`uv${M}`}function m(M,b,R,L,D){let z=L.fog,F=D.geometry,k=M.isMeshStandardMaterial?L.environment:null,q=(M.isMeshStandardMaterial?e:t).get(M.envMap||k),N=q&&q.mapping===Ar?q.image.height:null,J=g[M.type];M.precision!==null&&(d=s.getMaxPrecision(M.precision),d!==M.precision&&console.warn("THREE.WebGLProgram.getParameters:",M.precision,"not supported, using",d,"instead."));let tt=F.morphAttributes.position||F.morphAttributes.normal||F.morphAttributes.color,lt=tt!==void 0?tt.length:0,mt=0;F.morphAttributes.position!==void 0&&(mt=1),F.morphAttributes.normal!==void 0&&(mt=2),F.morphAttributes.color!==void 0&&(mt=3);let Et,kt,Ut,Y;if(J){let ee=Nn[J];Et=ee.vertexShader,kt=ee.fragmentShader}else Et=M.vertexShader,kt=M.fragmentShader,l.update(M),Ut=l.getVertexShaderID(M),Y=l.getFragmentShaderID(M);let K=i.getRenderTarget(),pt=i.state.buffers.depth.getReversed(),Ct=D.isInstancedMesh===!0,xt=D.isBatchedMesh===!0,Ot=!!M.map,he=!!M.matcap,P=!!q,ie=!!M.aoMap,Nt=!!M.lightMap,Pt=!!M.bumpMap,gt=!!M.normalMap,jt=!!M.displacementMap,yt=!!M.emissiveMap,Bt=!!M.metalnessMap,xe=!!M.roughnessMap,de=M.anisotropy>0,I=M.clearcoat>0,w=M.dispersion>0,H=M.iridescence>0,$=M.sheen>0,Q=M.transmission>0,Z=de&&!!M.anisotropyMap,Tt=I&&!!M.clearcoatMap,ot=I&&!!M.clearcoatNormalMap,bt=I&&!!M.clearcoatRoughnessMap,wt=H&&!!M.iridescenceMap,it=H&&!!M.iridescenceThicknessMap,dt=$&&!!M.sheenColorMap,Ft=$&&!!M.sheenRoughnessMap,At=!!M.specularMap,ut=!!M.specularColorMap,Gt=!!M.specularIntensityMap,U=Q&&!!M.transmissionMap,rt=Q&&!!M.thicknessMap,at=!!M.gradientMap,_t=!!M.alphaMap,nt=M.alphaTest>0,j=!!M.alphaHash,St=!!M.extensions,Vt=ti;M.toneMapped&&(K===null||K.isXRRenderTarget===!0)&&(Vt=i.toneMapping);let le={shaderID:J,shaderType:M.type,shaderName:M.name,vertexShader:Et,fragmentShader:kt,defines:M.defines,customVertexShaderID:Ut,customFragmentShaderID:Y,isRawShaderMaterial:M.isRawShaderMaterial===!0,glslVersion:M.glslVersion,precision:d,batching:xt,batchingColor:xt&&D._colorsTexture!==null,instancing:Ct,instancingColor:Ct&&D.instanceColor!==null,instancingMorph:Ct&&D.morphTexture!==null,supportsVertexTextures:f,outputColorSpace:K===null?i.outputColorSpace:K.isXRRenderTarget===!0?K.texture.colorSpace:Vi,alphaToCoverage:!!M.alphaToCoverage,map:Ot,matcap:he,envMap:P,envMapMode:P&&q.mapping,envMapCubeUVHeight:N,aoMap:ie,lightMap:Nt,bumpMap:Pt,normalMap:gt,displacementMap:f&&jt,emissiveMap:yt,normalMapObjectSpace:gt&&M.normalMapType===hf,normalMapTangentSpace:gt&&M.normalMapType===cf,metalnessMap:Bt,roughnessMap:xe,anisotropy:de,anisotropyMap:Z,clearcoat:I,clearcoatMap:Tt,clearcoatNormalMap:ot,clearcoatRoughnessMap:bt,dispersion:w,iridescence:H,iridescenceMap:wt,iridescenceThicknessMap:it,sheen:$,sheenColorMap:dt,sheenRoughnessMap:Ft,specularMap:At,specularColorMap:ut,specularIntensityMap:Gt,transmission:Q,transmissionMap:U,thicknessMap:rt,gradientMap:at,opaque:M.transparent===!1&&M.blending===Oi&&M.alphaToCoverage===!1,alphaMap:_t,alphaTest:nt,alphaHash:j,combine:M.combine,mapUv:Ot&&v(M.map.channel),aoMapUv:ie&&v(M.aoMap.channel),lightMapUv:Nt&&v(M.lightMap.channel),bumpMapUv:Pt&&v(M.bumpMap.channel),normalMapUv:gt&&v(M.normalMap.channel),displacementMapUv:jt&&v(M.displacementMap.channel),emissiveMapUv:yt&&v(M.emissiveMap.channel),metalnessMapUv:Bt&&v(M.metalnessMap.channel),roughnessMapUv:xe&&v(M.roughnessMap.channel),anisotropyMapUv:Z&&v(M.anisotropyMap.channel),clearcoatMapUv:Tt&&v(M.clearcoatMap.channel),clearcoatNormalMapUv:ot&&v(M.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:bt&&v(M.clearcoatRoughnessMap.channel),iridescenceMapUv:wt&&v(M.iridescenceMap.channel),iridescenceThicknessMapUv:it&&v(M.iridescenceThicknessMap.channel),sheenColorMapUv:dt&&v(M.sheenColorMap.channel),sheenRoughnessMapUv:Ft&&v(M.sheenRoughnessMap.channel),specularMapUv:At&&v(M.specularMap.channel),specularColorMapUv:ut&&v(M.specularColorMap.channel),specularIntensityMapUv:Gt&&v(M.specularIntensityMap.channel),transmissionMapUv:U&&v(M.transmissionMap.channel),thicknessMapUv:rt&&v(M.thicknessMap.channel),alphaMapUv:_t&&v(M.alphaMap.channel),vertexTangents:!!F.attributes.tangent&&(gt||de),vertexColors:M.vertexColors,vertexAlphas:M.vertexColors===!0&&!!F.attributes.color&&F.attributes.color.itemSize===4,pointsUvs:D.isPoints===!0&&!!F.attributes.uv&&(Ot||_t),fog:!!z,useFog:M.fog===!0,fogExp2:!!z&&z.isFogExp2,flatShading:M.flatShading===!0&&M.wireframe===!1,sizeAttenuation:M.sizeAttenuation===!0,logarithmicDepthBuffer:u,reversedDepthBuffer:pt,skinning:D.isSkinnedMesh===!0,morphTargets:F.morphAttributes.position!==void 0,morphNormals:F.morphAttributes.normal!==void 0,morphColors:F.morphAttributes.color!==void 0,morphTargetsCount:lt,morphTextureStride:mt,numDirLights:b.directional.length,numPointLights:b.point.length,numSpotLights:b.spot.length,numSpotLightMaps:b.spotLightMap.length,numRectAreaLights:b.rectArea.length,numHemiLights:b.hemi.length,numDirLightShadows:b.directionalShadowMap.length,numPointLightShadows:b.pointShadowMap.length,numSpotLightShadows:b.spotShadowMap.length,numSpotLightShadowsWithMaps:b.numSpotLightShadowsWithMaps,numLightProbes:b.numLightProbes,numClippingPlanes:o.numPlanes,numClipIntersection:o.numIntersection,dithering:M.dithering,shadowMapEnabled:i.shadowMap.enabled&&R.length>0,shadowMapType:i.shadowMap.type,toneMapping:Vt,decodeVideoTexture:Ot&&M.map.isVideoTexture===!0&&$t.getTransfer(M.map.colorSpace)===se,decodeVideoTextureEmissive:yt&&M.emissiveMap.isVideoTexture===!0&&$t.getTransfer(M.emissiveMap.colorSpace)===se,premultipliedAlpha:M.premultipliedAlpha,doubleSided:M.side===Ke,flipSided:M.side===Ge,useDepthPacking:M.depthPacking>=0,depthPacking:M.depthPacking||0,index0AttributeName:M.index0AttributeName,extensionClipCullDistance:St&&M.extensions.clipCullDistance===!0&&n.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(St&&M.extensions.multiDraw===!0||xt)&&n.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:n.has("KHR_parallel_shader_compile"),customProgramCacheKey:M.customProgramCacheKey()};return le.vertexUv1s=c.has(1),le.vertexUv2s=c.has(2),le.vertexUv3s=c.has(3),c.clear(),le}function p(M){let b=[];if(M.shaderID?b.push(M.shaderID):(b.push(M.customVertexShaderID),b.push(M.customFragmentShaderID)),M.defines!==void 0)for(let R in M.defines)b.push(R),b.push(M.defines[R]);return M.isRawShaderMaterial===!1&&(y(b,M),x(b,M),b.push(i.outputColorSpace)),b.push(M.customProgramCacheKey),b.join()}function y(M,b){M.push(b.precision),M.push(b.outputColorSpace),M.push(b.envMapMode),M.push(b.envMapCubeUVHeight),M.push(b.mapUv),M.push(b.alphaMapUv),M.push(b.lightMapUv),M.push(b.aoMapUv),M.push(b.bumpMapUv),M.push(b.normalMapUv),M.push(b.displacementMapUv),M.push(b.emissiveMapUv),M.push(b.metalnessMapUv),M.push(b.roughnessMapUv),M.push(b.anisotropyMapUv),M.push(b.clearcoatMapUv),M.push(b.clearcoatNormalMapUv),M.push(b.clearcoatRoughnessMapUv),M.push(b.iridescenceMapUv),M.push(b.iridescenceThicknessMapUv),M.push(b.sheenColorMapUv),M.push(b.sheenRoughnessMapUv),M.push(b.specularMapUv),M.push(b.specularColorMapUv),M.push(b.specularIntensityMapUv),M.push(b.transmissionMapUv),M.push(b.thicknessMapUv),M.push(b.combine),M.push(b.fogExp2),M.push(b.sizeAttenuation),M.push(b.morphTargetsCount),M.push(b.morphAttributeCount),M.push(b.numDirLights),M.push(b.numPointLights),M.push(b.numSpotLights),M.push(b.numSpotLightMaps),M.push(b.numHemiLights),M.push(b.numRectAreaLights),M.push(b.numDirLightShadows),M.push(b.numPointLightShadows),M.push(b.numSpotLightShadows),M.push(b.numSpotLightShadowsWithMaps),M.push(b.numLightProbes),M.push(b.shadowMapType),M.push(b.toneMapping),M.push(b.numClippingPlanes),M.push(b.numClipIntersection),M.push(b.depthPacking)}function x(M,b){a.disableAll(),b.supportsVertexTextures&&a.enable(0),b.instancing&&a.enable(1),b.instancingColor&&a.enable(2),b.instancingMorph&&a.enable(3),b.matcap&&a.enable(4),b.envMap&&a.enable(5),b.normalMapObjectSpace&&a.enable(6),b.normalMapTangentSpace&&a.enable(7),b.clearcoat&&a.enable(8),b.iridescence&&a.enable(9),b.alphaTest&&a.enable(10),b.vertexColors&&a.enable(11),b.vertexAlphas&&a.enable(12),b.vertexUv1s&&a.enable(13),b.vertexUv2s&&a.enable(14),b.vertexUv3s&&a.enable(15),b.vertexTangents&&a.enable(16),b.anisotropy&&a.enable(17),b.alphaHash&&a.enable(18),b.batching&&a.enable(19),b.dispersion&&a.enable(20),b.batchingColor&&a.enable(21),b.gradientMap&&a.enable(22),M.push(a.mask),a.disableAll(),b.fog&&a.enable(0),b.useFog&&a.enable(1),b.flatShading&&a.enable(2),b.logarithmicDepthBuffer&&a.enable(3),b.reversedDepthBuffer&&a.enable(4),b.skinning&&a.enable(5),b.morphTargets&&a.enable(6),b.morphNormals&&a.enable(7),b.morphColors&&a.enable(8),b.premultipliedAlpha&&a.enable(9),b.shadowMapEnabled&&a.enable(10),b.doubleSided&&a.enable(11),b.flipSided&&a.enable(12),b.useDepthPacking&&a.enable(13),b.dithering&&a.enable(14),b.transmission&&a.enable(15),b.sheen&&a.enable(16),b.opaque&&a.enable(17),b.pointsUvs&&a.enable(18),b.decodeVideoTexture&&a.enable(19),b.decodeVideoTextureEmissive&&a.enable(20),b.alphaToCoverage&&a.enable(21),M.push(a.mask)}function _(M){let b=g[M.type],R;if(b){let L=Nn[b];R=Mf.clone(L.uniforms)}else R=M.uniforms;return R}function S(M,b){let R;for(let L=0,D=h.length;L<D;L++){let z=h[L];if(z.cacheKey===b){R=z,++R.usedTimes;break}}return R===void 0&&(R=new xv(i,b,M,r),h.push(R)),R}function T(M){if(--M.usedTimes===0){let b=h.indexOf(M);h[b]=h[h.length-1],h.pop(),M.destroy()}}function A(M){l.remove(M)}function C(){l.dispose()}return{getParameters:m,getProgramCacheKey:p,getUniforms:_,acquireProgram:S,releaseProgram:T,releaseShaderCache:A,programs:h,dispose:C}}function Mv(){let i=new WeakMap;function t(o){return i.has(o)}function e(o){let a=i.get(o);return a===void 0&&(a={},i.set(o,a)),a}function n(o){i.delete(o)}function s(o,a,l){i.get(o)[a]=l}function r(){i=new WeakMap}return{has:t,get:e,remove:n,update:s,dispose:r}}function bv(i,t){return i.groupOrder!==t.groupOrder?i.groupOrder-t.groupOrder:i.renderOrder!==t.renderOrder?i.renderOrder-t.renderOrder:i.material.id!==t.material.id?i.material.id-t.material.id:i.z!==t.z?i.z-t.z:i.id-t.id}function Gf(i,t){return i.groupOrder!==t.groupOrder?i.groupOrder-t.groupOrder:i.renderOrder!==t.renderOrder?i.renderOrder-t.renderOrder:i.z!==t.z?t.z-i.z:i.id-t.id}function Wf(){let i=[],t=0,e=[],n=[],s=[];function r(){t=0,e.length=0,n.length=0,s.length=0}function o(u,f,d,g,v,m){let p=i[t];return p===void 0?(p={id:u.id,object:u,geometry:f,material:d,groupOrder:g,renderOrder:u.renderOrder,z:v,group:m},i[t]=p):(p.id=u.id,p.object=u,p.geometry=f,p.material=d,p.groupOrder=g,p.renderOrder=u.renderOrder,p.z=v,p.group=m),t++,p}function a(u,f,d,g,v,m){let p=o(u,f,d,g,v,m);d.transmission>0?n.push(p):d.transparent===!0?s.push(p):e.push(p)}function l(u,f,d,g,v,m){let p=o(u,f,d,g,v,m);d.transmission>0?n.unshift(p):d.transparent===!0?s.unshift(p):e.unshift(p)}function c(u,f){e.length>1&&e.sort(u||bv),n.length>1&&n.sort(f||Gf),s.length>1&&s.sort(f||Gf)}function h(){for(let u=t,f=i.length;u<f;u++){let d=i[u];if(d.id===null)break;d.id=null,d.object=null,d.geometry=null,d.material=null,d.group=null}}return{opaque:e,transmissive:n,transparent:s,init:r,push:a,unshift:l,finish:h,sort:c}}function Sv(){let i=new WeakMap;function t(n,s){let r=i.get(n),o;return r===void 0?(o=new Wf,i.set(n,[o])):s>=r.length?(o=new Wf,r.push(o)):o=r[s],o}function e(){i=new WeakMap}return{get:t,dispose:e}}function wv(){let i={};return{get:function(t){if(i[t.id]!==void 0)return i[t.id];let e;switch(t.type){case"DirectionalLight":e={direction:new V,color:new Jt};break;case"SpotLight":e={position:new V,direction:new V,color:new Jt,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":e={position:new V,color:new Jt,distance:0,decay:0};break;case"HemisphereLight":e={direction:new V,skyColor:new Jt,groundColor:new Jt};break;case"RectAreaLight":e={color:new Jt,position:new V,halfWidth:new V,halfHeight:new V};break}return i[t.id]=e,e}}}function Tv(){let i={};return{get:function(t){if(i[t.id]!==void 0)return i[t.id];let e;switch(t.type){case"DirectionalLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new qt};break;case"SpotLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new qt};break;case"PointLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new qt,shadowCameraNear:1,shadowCameraFar:1e3};break}return i[t.id]=e,e}}}var Ev=0;function Av(i,t){return(t.castShadow?2:0)-(i.castShadow?2:0)+(t.map?1:0)-(i.map?1:0)}function Cv(i){let t=new wv,e=Tv(),n={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let c=0;c<9;c++)n.probe.push(new V);let s=new V,r=new we,o=new we;function a(c){let h=0,u=0,f=0;for(let M=0;M<9;M++)n.probe[M].set(0,0,0);let d=0,g=0,v=0,m=0,p=0,y=0,x=0,_=0,S=0,T=0,A=0;c.sort(Av);for(let M=0,b=c.length;M<b;M++){let R=c[M],L=R.color,D=R.intensity,z=R.distance,F=R.shadow&&R.shadow.map?R.shadow.map.texture:null;if(R.isAmbientLight)h+=L.r*D,u+=L.g*D,f+=L.b*D;else if(R.isLightProbe){for(let k=0;k<9;k++)n.probe[k].addScaledVector(R.sh.coefficients[k],D);A++}else if(R.isDirectionalLight){let k=t.get(R);if(k.color.copy(R.color).multiplyScalar(R.intensity),R.castShadow){let q=R.shadow,N=e.get(R);N.shadowIntensity=q.intensity,N.shadowBias=q.bias,N.shadowNormalBias=q.normalBias,N.shadowRadius=q.radius,N.shadowMapSize=q.mapSize,n.directionalShadow[d]=N,n.directionalShadowMap[d]=F,n.directionalShadowMatrix[d]=R.shadow.matrix,y++}n.directional[d]=k,d++}else if(R.isSpotLight){let k=t.get(R);k.position.setFromMatrixPosition(R.matrixWorld),k.color.copy(L).multiplyScalar(D),k.distance=z,k.coneCos=Math.cos(R.angle),k.penumbraCos=Math.cos(R.angle*(1-R.penumbra)),k.decay=R.decay,n.spot[v]=k;let q=R.shadow;if(R.map&&(n.spotLightMap[S]=R.map,S++,q.updateMatrices(R),R.castShadow&&T++),n.spotLightMatrix[v]=q.matrix,R.castShadow){let N=e.get(R);N.shadowIntensity=q.intensity,N.shadowBias=q.bias,N.shadowNormalBias=q.normalBias,N.shadowRadius=q.radius,N.shadowMapSize=q.mapSize,n.spotShadow[v]=N,n.spotShadowMap[v]=F,_++}v++}else if(R.isRectAreaLight){let k=t.get(R);k.color.copy(L).multiplyScalar(D),k.halfWidth.set(R.width*.5,0,0),k.halfHeight.set(0,R.height*.5,0),n.rectArea[m]=k,m++}else if(R.isPointLight){let k=t.get(R);if(k.color.copy(R.color).multiplyScalar(R.intensity),k.distance=R.distance,k.decay=R.decay,R.castShadow){let q=R.shadow,N=e.get(R);N.shadowIntensity=q.intensity,N.shadowBias=q.bias,N.shadowNormalBias=q.normalBias,N.shadowRadius=q.radius,N.shadowMapSize=q.mapSize,N.shadowCameraNear=q.camera.near,N.shadowCameraFar=q.camera.far,n.pointShadow[g]=N,n.pointShadowMap[g]=F,n.pointShadowMatrix[g]=R.shadow.matrix,x++}n.point[g]=k,g++}else if(R.isHemisphereLight){let k=t.get(R);k.skyColor.copy(R.color).multiplyScalar(D),k.groundColor.copy(R.groundColor).multiplyScalar(D),n.hemi[p]=k,p++}}m>0&&(i.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=ct.LTC_FLOAT_1,n.rectAreaLTC2=ct.LTC_FLOAT_2):(n.rectAreaLTC1=ct.LTC_HALF_1,n.rectAreaLTC2=ct.LTC_HALF_2)),n.ambient[0]=h,n.ambient[1]=u,n.ambient[2]=f;let C=n.hash;(C.directionalLength!==d||C.pointLength!==g||C.spotLength!==v||C.rectAreaLength!==m||C.hemiLength!==p||C.numDirectionalShadows!==y||C.numPointShadows!==x||C.numSpotShadows!==_||C.numSpotMaps!==S||C.numLightProbes!==A)&&(n.directional.length=d,n.spot.length=v,n.rectArea.length=m,n.point.length=g,n.hemi.length=p,n.directionalShadow.length=y,n.directionalShadowMap.length=y,n.pointShadow.length=x,n.pointShadowMap.length=x,n.spotShadow.length=_,n.spotShadowMap.length=_,n.directionalShadowMatrix.length=y,n.pointShadowMatrix.length=x,n.spotLightMatrix.length=_+S-T,n.spotLightMap.length=S,n.numSpotLightShadowsWithMaps=T,n.numLightProbes=A,C.directionalLength=d,C.pointLength=g,C.spotLength=v,C.rectAreaLength=m,C.hemiLength=p,C.numDirectionalShadows=y,C.numPointShadows=x,C.numSpotShadows=_,C.numSpotMaps=S,C.numLightProbes=A,n.version=Ev++)}function l(c,h){let u=0,f=0,d=0,g=0,v=0,m=h.matrixWorldInverse;for(let p=0,y=c.length;p<y;p++){let x=c[p];if(x.isDirectionalLight){let _=n.directional[u];_.direction.setFromMatrixPosition(x.matrixWorld),s.setFromMatrixPosition(x.target.matrixWorld),_.direction.sub(s),_.direction.transformDirection(m),u++}else if(x.isSpotLight){let _=n.spot[d];_.position.setFromMatrixPosition(x.matrixWorld),_.position.applyMatrix4(m),_.direction.setFromMatrixPosition(x.matrixWorld),s.setFromMatrixPosition(x.target.matrixWorld),_.direction.sub(s),_.direction.transformDirection(m),d++}else if(x.isRectAreaLight){let _=n.rectArea[g];_.position.setFromMatrixPosition(x.matrixWorld),_.position.applyMatrix4(m),o.identity(),r.copy(x.matrixWorld),r.premultiply(m),o.extractRotation(r),_.halfWidth.set(x.width*.5,0,0),_.halfHeight.set(0,x.height*.5,0),_.halfWidth.applyMatrix4(o),_.halfHeight.applyMatrix4(o),g++}else if(x.isPointLight){let _=n.point[f];_.position.setFromMatrixPosition(x.matrixWorld),_.position.applyMatrix4(m),f++}else if(x.isHemisphereLight){let _=n.hemi[v];_.direction.setFromMatrixPosition(x.matrixWorld),_.direction.transformDirection(m),v++}}}return{setup:a,setupView:l,state:n}}function Xf(i){let t=new Cv(i),e=[],n=[];function s(h){c.camera=h,e.length=0,n.length=0}function r(h){e.push(h)}function o(h){n.push(h)}function a(){t.setup(e)}function l(h){t.setupView(e,h)}let c={lightsArray:e,shadowsArray:n,camera:null,lights:t,transmissionRenderTarget:{}};return{init:s,state:c,setupLights:a,setupLightsView:l,pushLight:r,pushShadow:o}}function Rv(i){let t=new WeakMap;function e(s,r=0){let o=t.get(s),a;return o===void 0?(a=new Xf(i),t.set(s,[a])):r>=o.length?(a=new Xf(i),o.push(a)):a=o[r],a}function n(){t=new WeakMap}return{get:e,dispose:n}}var Iv=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,Pv=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
#include <packing>
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = unpackRGBATo2Half( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ) );
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = unpackRGBAToDepth( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ) );
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( squared_mean - mean * mean );
	gl_FragColor = pack2HalfToRGBA( vec2( mean, std_dev ) );
}`;function Lv(i,t,e){let n=new _r,s=new qt,r=new qt,o=new Zt,a=new Oo({depthPacking:lf}),l=new Bo,c={},h=e.maxTextureSize,u={[$n]:Ge,[Ge]:$n,[Ke]:Ke},f=new ye({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new qt},radius:{value:4}},vertexShader:Iv,fragmentShader:Pv}),d=f.clone();d.defines.HORIZONTAL_PASS=1;let g=new Te;g.setAttribute("position",new Se(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let v=new ve(g,f),m=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=uc;let p=this.type;this.render=function(T,A,C){if(m.enabled===!1||m.autoUpdate===!1&&m.needsUpdate===!1||T.length===0)return;let M=i.getRenderTarget(),b=i.getActiveCubeFace(),R=i.getActiveMipmapLevel(),L=i.state;L.setBlending(Qn),L.buffers.depth.getReversed()===!0?L.buffers.color.setClear(0,0,0,0):L.buffers.color.setClear(1,1,1,1),L.buffers.depth.setTest(!0),L.setScissorTest(!1);let D=p!==Dn&&this.type===Dn,z=p===Dn&&this.type!==Dn;for(let F=0,k=T.length;F<k;F++){let q=T[F],N=q.shadow;if(N===void 0){console.warn("THREE.WebGLShadowMap:",q,"has no shadow.");continue}if(N.autoUpdate===!1&&N.needsUpdate===!1)continue;s.copy(N.mapSize);let J=N.getFrameExtents();if(s.multiply(J),r.copy(N.mapSize),(s.x>h||s.y>h)&&(s.x>h&&(r.x=Math.floor(h/J.x),s.x=r.x*J.x,N.mapSize.x=r.x),s.y>h&&(r.y=Math.floor(h/J.y),s.y=r.y*J.y,N.mapSize.y=r.y)),N.map===null||D===!0||z===!0){let lt=this.type!==Dn?{minFilter:$e,magFilter:$e}:{};N.map!==null&&N.map.dispose(),N.map=new Pn(s.x,s.y,lt),N.map.texture.name=q.name+".shadowMap",N.camera.updateProjectionMatrix()}i.setRenderTarget(N.map),i.clear();let tt=N.getViewportCount();for(let lt=0;lt<tt;lt++){let mt=N.getViewport(lt);o.set(r.x*mt.x,r.y*mt.y,r.x*mt.z,r.y*mt.w),L.viewport(o),N.updateMatrices(q,lt),n=N.getFrustum(),_(A,C,N.camera,q,this.type)}N.isPointLightShadow!==!0&&this.type===Dn&&y(N,C),N.needsUpdate=!1}p=this.type,m.needsUpdate=!1,i.setRenderTarget(M,b,R)};function y(T,A){let C=t.update(v);f.defines.VSM_SAMPLES!==T.blurSamples&&(f.defines.VSM_SAMPLES=T.blurSamples,d.defines.VSM_SAMPLES=T.blurSamples,f.needsUpdate=!0,d.needsUpdate=!0),T.mapPass===null&&(T.mapPass=new Pn(s.x,s.y)),f.uniforms.shadow_pass.value=T.map.texture,f.uniforms.resolution.value=T.mapSize,f.uniforms.radius.value=T.radius,i.setRenderTarget(T.mapPass),i.clear(),i.renderBufferDirect(A,null,C,f,v,null),d.uniforms.shadow_pass.value=T.mapPass.texture,d.uniforms.resolution.value=T.mapSize,d.uniforms.radius.value=T.radius,i.setRenderTarget(T.map),i.clear(),i.renderBufferDirect(A,null,C,d,v,null)}function x(T,A,C,M){let b=null,R=C.isPointLight===!0?T.customDistanceMaterial:T.customDepthMaterial;if(R!==void 0)b=R;else if(b=C.isPointLight===!0?l:a,i.localClippingEnabled&&A.clipShadows===!0&&Array.isArray(A.clippingPlanes)&&A.clippingPlanes.length!==0||A.displacementMap&&A.displacementScale!==0||A.alphaMap&&A.alphaTest>0||A.map&&A.alphaTest>0||A.alphaToCoverage===!0){let L=b.uuid,D=A.uuid,z=c[L];z===void 0&&(z={},c[L]=z);let F=z[D];F===void 0&&(F=b.clone(),z[D]=F,A.addEventListener("dispose",S)),b=F}if(b.visible=A.visible,b.wireframe=A.wireframe,M===Dn?b.side=A.shadowSide!==null?A.shadowSide:A.side:b.side=A.shadowSide!==null?A.shadowSide:u[A.side],b.alphaMap=A.alphaMap,b.alphaTest=A.alphaToCoverage===!0?.5:A.alphaTest,b.map=A.map,b.clipShadows=A.clipShadows,b.clippingPlanes=A.clippingPlanes,b.clipIntersection=A.clipIntersection,b.displacementMap=A.displacementMap,b.displacementScale=A.displacementScale,b.displacementBias=A.displacementBias,b.wireframeLinewidth=A.wireframeLinewidth,b.linewidth=A.linewidth,C.isPointLight===!0&&b.isMeshDistanceMaterial===!0){let L=i.properties.get(b);L.light=C}return b}function _(T,A,C,M,b){if(T.visible===!1)return;if(T.layers.test(A.layers)&&(T.isMesh||T.isLine||T.isPoints)&&(T.castShadow||T.receiveShadow&&b===Dn)&&(!T.frustumCulled||n.intersectsObject(T))){T.modelViewMatrix.multiplyMatrices(C.matrixWorldInverse,T.matrixWorld);let D=t.update(T),z=T.material;if(Array.isArray(z)){let F=D.groups;for(let k=0,q=F.length;k<q;k++){let N=F[k],J=z[N.materialIndex];if(J&&J.visible){let tt=x(T,J,M,b);T.onBeforeShadow(i,T,A,C,D,tt,N),i.renderBufferDirect(C,null,D,tt,T,N),T.onAfterShadow(i,T,A,C,D,tt,N)}}}else if(z.visible){let F=x(T,z,M,b);T.onBeforeShadow(i,T,A,C,D,F,null),i.renderBufferDirect(C,null,D,F,T,null),T.onAfterShadow(i,T,A,C,D,F,null)}}let L=T.children;for(let D=0,z=L.length;D<z;D++)_(L[D],A,C,M,b)}function S(T){T.target.removeEventListener("dispose",S);for(let C in c){let M=c[C],b=T.target.uuid;b in M&&(M[b].dispose(),delete M[b])}}}var Dv={[jo]:Qo,[ta]:ia,[ea]:sa,[Bi]:na,[Qo]:jo,[ia]:ta,[sa]:ea,[na]:Bi};function Uv(i,t){function e(){let U=!1,rt=new Zt,at=null,_t=new Zt(0,0,0,0);return{setMask:function(nt){at!==nt&&!U&&(i.colorMask(nt,nt,nt,nt),at=nt)},setLocked:function(nt){U=nt},setClear:function(nt,j,St,Vt,le){le===!0&&(nt*=Vt,j*=Vt,St*=Vt),rt.set(nt,j,St,Vt),_t.equals(rt)===!1&&(i.clearColor(nt,j,St,Vt),_t.copy(rt))},reset:function(){U=!1,at=null,_t.set(-1,0,0,0)}}}function n(){let U=!1,rt=!1,at=null,_t=null,nt=null;return{setReversed:function(j){if(rt!==j){let St=t.get("EXT_clip_control");j?St.clipControlEXT(St.LOWER_LEFT_EXT,St.ZERO_TO_ONE_EXT):St.clipControlEXT(St.LOWER_LEFT_EXT,St.NEGATIVE_ONE_TO_ONE_EXT),rt=j;let Vt=nt;nt=null,this.setClear(Vt)}},getReversed:function(){return rt},setTest:function(j){j?K(i.DEPTH_TEST):pt(i.DEPTH_TEST)},setMask:function(j){at!==j&&!U&&(i.depthMask(j),at=j)},setFunc:function(j){if(rt&&(j=Dv[j]),_t!==j){switch(j){case jo:i.depthFunc(i.NEVER);break;case Qo:i.depthFunc(i.ALWAYS);break;case ta:i.depthFunc(i.LESS);break;case Bi:i.depthFunc(i.LEQUAL);break;case ea:i.depthFunc(i.EQUAL);break;case na:i.depthFunc(i.GEQUAL);break;case ia:i.depthFunc(i.GREATER);break;case sa:i.depthFunc(i.NOTEQUAL);break;default:i.depthFunc(i.LEQUAL)}_t=j}},setLocked:function(j){U=j},setClear:function(j){nt!==j&&(rt&&(j=1-j),i.clearDepth(j),nt=j)},reset:function(){U=!1,at=null,_t=null,nt=null,rt=!1}}}function s(){let U=!1,rt=null,at=null,_t=null,nt=null,j=null,St=null,Vt=null,le=null;return{setTest:function(ee){U||(ee?K(i.STENCIL_TEST):pt(i.STENCIL_TEST))},setMask:function(ee){rt!==ee&&!U&&(i.stencilMask(ee),rt=ee)},setFunc:function(ee,Hn,An){(at!==ee||_t!==Hn||nt!==An)&&(i.stencilFunc(ee,Hn,An),at=ee,_t=Hn,nt=An)},setOp:function(ee,Hn,An){(j!==ee||St!==Hn||Vt!==An)&&(i.stencilOp(ee,Hn,An),j=ee,St=Hn,Vt=An)},setLocked:function(ee){U=ee},setClear:function(ee){le!==ee&&(i.clearStencil(ee),le=ee)},reset:function(){U=!1,rt=null,at=null,_t=null,nt=null,j=null,St=null,Vt=null,le=null}}}let r=new e,o=new n,a=new s,l=new WeakMap,c=new WeakMap,h={},u={},f=new WeakMap,d=[],g=null,v=!1,m=null,p=null,y=null,x=null,_=null,S=null,T=null,A=new Jt(0,0,0),C=0,M=!1,b=null,R=null,L=null,D=null,z=null,F=i.getParameter(i.MAX_COMBINED_TEXTURE_IMAGE_UNITS),k=!1,q=0,N=i.getParameter(i.VERSION);N.indexOf("WebGL")!==-1?(q=parseFloat(/^WebGL (\d)/.exec(N)[1]),k=q>=1):N.indexOf("OpenGL ES")!==-1&&(q=parseFloat(/^OpenGL ES (\d)/.exec(N)[1]),k=q>=2);let J=null,tt={},lt=i.getParameter(i.SCISSOR_BOX),mt=i.getParameter(i.VIEWPORT),Et=new Zt().fromArray(lt),kt=new Zt().fromArray(mt);function Ut(U,rt,at,_t){let nt=new Uint8Array(4),j=i.createTexture();i.bindTexture(U,j),i.texParameteri(U,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(U,i.TEXTURE_MAG_FILTER,i.NEAREST);for(let St=0;St<at;St++)U===i.TEXTURE_3D||U===i.TEXTURE_2D_ARRAY?i.texImage3D(rt,0,i.RGBA,1,1,_t,0,i.RGBA,i.UNSIGNED_BYTE,nt):i.texImage2D(rt+St,0,i.RGBA,1,1,0,i.RGBA,i.UNSIGNED_BYTE,nt);return j}let Y={};Y[i.TEXTURE_2D]=Ut(i.TEXTURE_2D,i.TEXTURE_2D,1),Y[i.TEXTURE_CUBE_MAP]=Ut(i.TEXTURE_CUBE_MAP,i.TEXTURE_CUBE_MAP_POSITIVE_X,6),Y[i.TEXTURE_2D_ARRAY]=Ut(i.TEXTURE_2D_ARRAY,i.TEXTURE_2D_ARRAY,1,1),Y[i.TEXTURE_3D]=Ut(i.TEXTURE_3D,i.TEXTURE_3D,1,1),r.setClear(0,0,0,1),o.setClear(1),a.setClear(0),K(i.DEPTH_TEST),o.setFunc(Bi),Pt(!1),gt(hc),K(i.CULL_FACE),ie(Qn);function K(U){h[U]!==!0&&(i.enable(U),h[U]=!0)}function pt(U){h[U]!==!1&&(i.disable(U),h[U]=!1)}function Ct(U,rt){return u[U]!==rt?(i.bindFramebuffer(U,rt),u[U]=rt,U===i.DRAW_FRAMEBUFFER&&(u[i.FRAMEBUFFER]=rt),U===i.FRAMEBUFFER&&(u[i.DRAW_FRAMEBUFFER]=rt),!0):!1}function xt(U,rt){let at=d,_t=!1;if(U){at=f.get(rt),at===void 0&&(at=[],f.set(rt,at));let nt=U.textures;if(at.length!==nt.length||at[0]!==i.COLOR_ATTACHMENT0){for(let j=0,St=nt.length;j<St;j++)at[j]=i.COLOR_ATTACHMENT0+j;at.length=nt.length,_t=!0}}else at[0]!==i.BACK&&(at[0]=i.BACK,_t=!0);_t&&i.drawBuffers(at)}function Ot(U){return g!==U?(i.useProgram(U),g=U,!0):!1}let he={[xi]:i.FUNC_ADD,[Du]:i.FUNC_SUBTRACT,[Uu]:i.FUNC_REVERSE_SUBTRACT};he[Fu]=i.MIN,he[Nu]=i.MAX;let P={[zu]:i.ZERO,[ku]:i.ONE,[Ou]:i.SRC_COLOR,[To]:i.SRC_ALPHA,[Xu]:i.SRC_ALPHA_SATURATE,[Gu]:i.DST_COLOR,[Vu]:i.DST_ALPHA,[Bu]:i.ONE_MINUS_SRC_COLOR,[Eo]:i.ONE_MINUS_SRC_ALPHA,[Wu]:i.ONE_MINUS_DST_COLOR,[Hu]:i.ONE_MINUS_DST_ALPHA,[qu]:i.CONSTANT_COLOR,[Yu]:i.ONE_MINUS_CONSTANT_COLOR,[Zu]:i.CONSTANT_ALPHA,[Ju]:i.ONE_MINUS_CONSTANT_ALPHA};function ie(U,rt,at,_t,nt,j,St,Vt,le,ee){if(U===Qn){v===!0&&(pt(i.BLEND),v=!1);return}if(v===!1&&(K(i.BLEND),v=!0),U!==Lu){if(U!==m||ee!==M){if((p!==xi||_!==xi)&&(i.blendEquation(i.FUNC_ADD),p=xi,_=xi),ee)switch(U){case Oi:i.blendFuncSeparate(i.ONE,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case fc:i.blendFunc(i.ONE,i.ONE);break;case dc:i.blendFuncSeparate(i.ZERO,i.ONE_MINUS_SRC_COLOR,i.ZERO,i.ONE);break;case pc:i.blendFuncSeparate(i.DST_COLOR,i.ONE_MINUS_SRC_ALPHA,i.ZERO,i.ONE);break;default:console.error("THREE.WebGLState: Invalid blending: ",U);break}else switch(U){case Oi:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case fc:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE,i.ONE,i.ONE);break;case dc:console.error("THREE.WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case pc:console.error("THREE.WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:console.error("THREE.WebGLState: Invalid blending: ",U);break}y=null,x=null,S=null,T=null,A.set(0,0,0),C=0,m=U,M=ee}return}nt=nt||rt,j=j||at,St=St||_t,(rt!==p||nt!==_)&&(i.blendEquationSeparate(he[rt],he[nt]),p=rt,_=nt),(at!==y||_t!==x||j!==S||St!==T)&&(i.blendFuncSeparate(P[at],P[_t],P[j],P[St]),y=at,x=_t,S=j,T=St),(Vt.equals(A)===!1||le!==C)&&(i.blendColor(Vt.r,Vt.g,Vt.b,le),A.copy(Vt),C=le),m=U,M=!1}function Nt(U,rt){U.side===Ke?pt(i.CULL_FACE):K(i.CULL_FACE);let at=U.side===Ge;rt&&(at=!at),Pt(at),U.blending===Oi&&U.transparent===!1?ie(Qn):ie(U.blending,U.blendEquation,U.blendSrc,U.blendDst,U.blendEquationAlpha,U.blendSrcAlpha,U.blendDstAlpha,U.blendColor,U.blendAlpha,U.premultipliedAlpha),o.setFunc(U.depthFunc),o.setTest(U.depthTest),o.setMask(U.depthWrite),r.setMask(U.colorWrite);let _t=U.stencilWrite;a.setTest(_t),_t&&(a.setMask(U.stencilWriteMask),a.setFunc(U.stencilFunc,U.stencilRef,U.stencilFuncMask),a.setOp(U.stencilFail,U.stencilZFail,U.stencilZPass)),yt(U.polygonOffset,U.polygonOffsetFactor,U.polygonOffsetUnits),U.alphaToCoverage===!0?K(i.SAMPLE_ALPHA_TO_COVERAGE):pt(i.SAMPLE_ALPHA_TO_COVERAGE)}function Pt(U){b!==U&&(U?i.frontFace(i.CW):i.frontFace(i.CCW),b=U)}function gt(U){U!==Ru?(K(i.CULL_FACE),U!==R&&(U===hc?i.cullFace(i.BACK):U===Iu?i.cullFace(i.FRONT):i.cullFace(i.FRONT_AND_BACK))):pt(i.CULL_FACE),R=U}function jt(U){U!==L&&(k&&i.lineWidth(U),L=U)}function yt(U,rt,at){U?(K(i.POLYGON_OFFSET_FILL),(D!==rt||z!==at)&&(i.polygonOffset(rt,at),D=rt,z=at)):pt(i.POLYGON_OFFSET_FILL)}function Bt(U){U?K(i.SCISSOR_TEST):pt(i.SCISSOR_TEST)}function xe(U){U===void 0&&(U=i.TEXTURE0+F-1),J!==U&&(i.activeTexture(U),J=U)}function de(U,rt,at){at===void 0&&(J===null?at=i.TEXTURE0+F-1:at=J);let _t=tt[at];_t===void 0&&(_t={type:void 0,texture:void 0},tt[at]=_t),(_t.type!==U||_t.texture!==rt)&&(J!==at&&(i.activeTexture(at),J=at),i.bindTexture(U,rt||Y[U]),_t.type=U,_t.texture=rt)}function I(){let U=tt[J];U!==void 0&&U.type!==void 0&&(i.bindTexture(U.type,null),U.type=void 0,U.texture=void 0)}function w(){try{i.compressedTexImage2D(...arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function H(){try{i.compressedTexImage3D(...arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function $(){try{i.texSubImage2D(...arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function Q(){try{i.texSubImage3D(...arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function Z(){try{i.compressedTexSubImage2D(...arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function Tt(){try{i.compressedTexSubImage3D(...arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function ot(){try{i.texStorage2D(...arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function bt(){try{i.texStorage3D(...arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function wt(){try{i.texImage2D(...arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function it(){try{i.texImage3D(...arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function dt(U){Et.equals(U)===!1&&(i.scissor(U.x,U.y,U.z,U.w),Et.copy(U))}function Ft(U){kt.equals(U)===!1&&(i.viewport(U.x,U.y,U.z,U.w),kt.copy(U))}function At(U,rt){let at=c.get(rt);at===void 0&&(at=new WeakMap,c.set(rt,at));let _t=at.get(U);_t===void 0&&(_t=i.getUniformBlockIndex(rt,U.name),at.set(U,_t))}function ut(U,rt){let _t=c.get(rt).get(U);l.get(rt)!==_t&&(i.uniformBlockBinding(rt,_t,U.__bindingPointIndex),l.set(rt,_t))}function Gt(){i.disable(i.BLEND),i.disable(i.CULL_FACE),i.disable(i.DEPTH_TEST),i.disable(i.POLYGON_OFFSET_FILL),i.disable(i.SCISSOR_TEST),i.disable(i.STENCIL_TEST),i.disable(i.SAMPLE_ALPHA_TO_COVERAGE),i.blendEquation(i.FUNC_ADD),i.blendFunc(i.ONE,i.ZERO),i.blendFuncSeparate(i.ONE,i.ZERO,i.ONE,i.ZERO),i.blendColor(0,0,0,0),i.colorMask(!0,!0,!0,!0),i.clearColor(0,0,0,0),i.depthMask(!0),i.depthFunc(i.LESS),o.setReversed(!1),i.clearDepth(1),i.stencilMask(4294967295),i.stencilFunc(i.ALWAYS,0,4294967295),i.stencilOp(i.KEEP,i.KEEP,i.KEEP),i.clearStencil(0),i.cullFace(i.BACK),i.frontFace(i.CCW),i.polygonOffset(0,0),i.activeTexture(i.TEXTURE0),i.bindFramebuffer(i.FRAMEBUFFER,null),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),i.bindFramebuffer(i.READ_FRAMEBUFFER,null),i.useProgram(null),i.lineWidth(1),i.scissor(0,0,i.canvas.width,i.canvas.height),i.viewport(0,0,i.canvas.width,i.canvas.height),h={},J=null,tt={},u={},f=new WeakMap,d=[],g=null,v=!1,m=null,p=null,y=null,x=null,_=null,S=null,T=null,A=new Jt(0,0,0),C=0,M=!1,b=null,R=null,L=null,D=null,z=null,Et.set(0,0,i.canvas.width,i.canvas.height),kt.set(0,0,i.canvas.width,i.canvas.height),r.reset(),o.reset(),a.reset()}return{buffers:{color:r,depth:o,stencil:a},enable:K,disable:pt,bindFramebuffer:Ct,drawBuffers:xt,useProgram:Ot,setBlending:ie,setMaterial:Nt,setFlipSided:Pt,setCullFace:gt,setLineWidth:jt,setPolygonOffset:yt,setScissorTest:Bt,activeTexture:xe,bindTexture:de,unbindTexture:I,compressedTexImage2D:w,compressedTexImage3D:H,texImage2D:wt,texImage3D:it,updateUBOMapping:At,uniformBlockBinding:ut,texStorage2D:ot,texStorage3D:bt,texSubImage2D:$,texSubImage3D:Q,compressedTexSubImage2D:Z,compressedTexSubImage3D:Tt,scissor:dt,viewport:Ft,reset:Gt}}function Fv(i,t,e,n,s,r,o){let a=t.has("WEBGL_multisampled_render_to_texture")?t.get("WEBGL_multisampled_render_to_texture"):null,l=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),c=new qt,h=new WeakMap,u,f=new WeakMap,d=!1;try{d=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function g(I,w){return d?new OffscreenCanvas(I,w):hr("canvas")}function v(I,w,H){let $=1,Q=de(I);if((Q.width>H||Q.height>H)&&($=H/Math.max(Q.width,Q.height)),$<1)if(typeof HTMLImageElement<"u"&&I instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&I instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&I instanceof ImageBitmap||typeof VideoFrame<"u"&&I instanceof VideoFrame){let Z=Math.floor($*Q.width),Tt=Math.floor($*Q.height);u===void 0&&(u=g(Z,Tt));let ot=w?g(Z,Tt):u;return ot.width=Z,ot.height=Tt,ot.getContext("2d").drawImage(I,0,0,Z,Tt),console.warn("THREE.WebGLRenderer: Texture has been resized from ("+Q.width+"x"+Q.height+") to ("+Z+"x"+Tt+")."),ot}else return"data"in I&&console.warn("THREE.WebGLRenderer: Image in DataTexture is too big ("+Q.width+"x"+Q.height+")."),I;return I}function m(I){return I.generateMipmaps}function p(I){i.generateMipmap(I)}function y(I){return I.isWebGLCubeRenderTarget?i.TEXTURE_CUBE_MAP:I.isWebGL3DRenderTarget?i.TEXTURE_3D:I.isWebGLArrayRenderTarget||I.isCompressedArrayTexture?i.TEXTURE_2D_ARRAY:i.TEXTURE_2D}function x(I,w,H,$,Q=!1){if(I!==null){if(i[I]!==void 0)return i[I];console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '"+I+"'")}let Z=w;if(w===i.RED&&(H===i.FLOAT&&(Z=i.R32F),H===i.HALF_FLOAT&&(Z=i.R16F),H===i.UNSIGNED_BYTE&&(Z=i.R8)),w===i.RED_INTEGER&&(H===i.UNSIGNED_BYTE&&(Z=i.R8UI),H===i.UNSIGNED_SHORT&&(Z=i.R16UI),H===i.UNSIGNED_INT&&(Z=i.R32UI),H===i.BYTE&&(Z=i.R8I),H===i.SHORT&&(Z=i.R16I),H===i.INT&&(Z=i.R32I)),w===i.RG&&(H===i.FLOAT&&(Z=i.RG32F),H===i.HALF_FLOAT&&(Z=i.RG16F),H===i.UNSIGNED_BYTE&&(Z=i.RG8)),w===i.RG_INTEGER&&(H===i.UNSIGNED_BYTE&&(Z=i.RG8UI),H===i.UNSIGNED_SHORT&&(Z=i.RG16UI),H===i.UNSIGNED_INT&&(Z=i.RG32UI),H===i.BYTE&&(Z=i.RG8I),H===i.SHORT&&(Z=i.RG16I),H===i.INT&&(Z=i.RG32I)),w===i.RGB_INTEGER&&(H===i.UNSIGNED_BYTE&&(Z=i.RGB8UI),H===i.UNSIGNED_SHORT&&(Z=i.RGB16UI),H===i.UNSIGNED_INT&&(Z=i.RGB32UI),H===i.BYTE&&(Z=i.RGB8I),H===i.SHORT&&(Z=i.RGB16I),H===i.INT&&(Z=i.RGB32I)),w===i.RGBA_INTEGER&&(H===i.UNSIGNED_BYTE&&(Z=i.RGBA8UI),H===i.UNSIGNED_SHORT&&(Z=i.RGBA16UI),H===i.UNSIGNED_INT&&(Z=i.RGBA32UI),H===i.BYTE&&(Z=i.RGBA8I),H===i.SHORT&&(Z=i.RGBA16I),H===i.INT&&(Z=i.RGBA32I)),w===i.RGB&&(H===i.UNSIGNED_INT_5_9_9_9_REV&&(Z=i.RGB9_E5),H===i.UNSIGNED_INT_10F_11F_11F_REV&&(Z=i.R11F_G11F_B10F)),w===i.RGBA){let Tt=Q?lr:$t.getTransfer($);H===i.FLOAT&&(Z=i.RGBA32F),H===i.HALF_FLOAT&&(Z=i.RGBA16F),H===i.UNSIGNED_BYTE&&(Z=Tt===se?i.SRGB8_ALPHA8:i.RGBA8),H===i.UNSIGNED_SHORT_4_4_4_4&&(Z=i.RGBA4),H===i.UNSIGNED_SHORT_5_5_5_1&&(Z=i.RGB5_A1)}return(Z===i.R16F||Z===i.R32F||Z===i.RG16F||Z===i.RG32F||Z===i.RGBA16F||Z===i.RGBA32F)&&t.get("EXT_color_buffer_float"),Z}function _(I,w){let H;return I?w===null||w===bi||w===Us?H=i.DEPTH24_STENCIL8:w===Fn?H=i.DEPTH32F_STENCIL8:w===Ls&&(H=i.DEPTH24_STENCIL8,console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):w===null||w===bi||w===Us?H=i.DEPTH_COMPONENT24:w===Fn?H=i.DEPTH_COMPONENT32F:w===Ls&&(H=i.DEPTH_COMPONENT16),H}function S(I,w){return m(I)===!0||I.isFramebufferTexture&&I.minFilter!==$e&&I.minFilter!==He?Math.log2(Math.max(w.width,w.height))+1:I.mipmaps!==void 0&&I.mipmaps.length>0?I.mipmaps.length:I.isCompressedTexture&&Array.isArray(I.image)?w.mipmaps.length:1}function T(I){let w=I.target;w.removeEventListener("dispose",T),C(w),w.isVideoTexture&&h.delete(w)}function A(I){let w=I.target;w.removeEventListener("dispose",A),b(w)}function C(I){let w=n.get(I);if(w.__webglInit===void 0)return;let H=I.source,$=f.get(H);if($){let Q=$[w.__cacheKey];Q.usedTimes--,Q.usedTimes===0&&M(I),Object.keys($).length===0&&f.delete(H)}n.remove(I)}function M(I){let w=n.get(I);i.deleteTexture(w.__webglTexture);let H=I.source,$=f.get(H);delete $[w.__cacheKey],o.memory.textures--}function b(I){let w=n.get(I);if(I.depthTexture&&(I.depthTexture.dispose(),n.remove(I.depthTexture)),I.isWebGLCubeRenderTarget)for(let $=0;$<6;$++){if(Array.isArray(w.__webglFramebuffer[$]))for(let Q=0;Q<w.__webglFramebuffer[$].length;Q++)i.deleteFramebuffer(w.__webglFramebuffer[$][Q]);else i.deleteFramebuffer(w.__webglFramebuffer[$]);w.__webglDepthbuffer&&i.deleteRenderbuffer(w.__webglDepthbuffer[$])}else{if(Array.isArray(w.__webglFramebuffer))for(let $=0;$<w.__webglFramebuffer.length;$++)i.deleteFramebuffer(w.__webglFramebuffer[$]);else i.deleteFramebuffer(w.__webglFramebuffer);if(w.__webglDepthbuffer&&i.deleteRenderbuffer(w.__webglDepthbuffer),w.__webglMultisampledFramebuffer&&i.deleteFramebuffer(w.__webglMultisampledFramebuffer),w.__webglColorRenderbuffer)for(let $=0;$<w.__webglColorRenderbuffer.length;$++)w.__webglColorRenderbuffer[$]&&i.deleteRenderbuffer(w.__webglColorRenderbuffer[$]);w.__webglDepthRenderbuffer&&i.deleteRenderbuffer(w.__webglDepthRenderbuffer)}let H=I.textures;for(let $=0,Q=H.length;$<Q;$++){let Z=n.get(H[$]);Z.__webglTexture&&(i.deleteTexture(Z.__webglTexture),o.memory.textures--),n.remove(H[$])}n.remove(I)}let R=0;function L(){R=0}function D(){let I=R;return I>=s.maxTextures&&console.warn("THREE.WebGLTextures: Trying to use "+I+" texture units while this GPU supports only "+s.maxTextures),R+=1,I}function z(I){let w=[];return w.push(I.wrapS),w.push(I.wrapT),w.push(I.wrapR||0),w.push(I.magFilter),w.push(I.minFilter),w.push(I.anisotropy),w.push(I.internalFormat),w.push(I.format),w.push(I.type),w.push(I.generateMipmaps),w.push(I.premultiplyAlpha),w.push(I.flipY),w.push(I.unpackAlignment),w.push(I.colorSpace),w.join()}function F(I,w){let H=n.get(I);if(I.isVideoTexture&&Bt(I),I.isRenderTargetTexture===!1&&I.isExternalTexture!==!0&&I.version>0&&H.__version!==I.version){let $=I.image;if($===null)console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");else if($.complete===!1)console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");else{Y(H,I,w);return}}else I.isExternalTexture&&(H.__webglTexture=I.sourceTexture?I.sourceTexture:null);e.bindTexture(i.TEXTURE_2D,H.__webglTexture,i.TEXTURE0+w)}function k(I,w){let H=n.get(I);if(I.isRenderTargetTexture===!1&&I.version>0&&H.__version!==I.version){Y(H,I,w);return}e.bindTexture(i.TEXTURE_2D_ARRAY,H.__webglTexture,i.TEXTURE0+w)}function q(I,w){let H=n.get(I);if(I.isRenderTargetTexture===!1&&I.version>0&&H.__version!==I.version){Y(H,I,w);return}e.bindTexture(i.TEXTURE_3D,H.__webglTexture,i.TEXTURE0+w)}function N(I,w){let H=n.get(I);if(I.version>0&&H.__version!==I.version){K(H,I,w);return}e.bindTexture(i.TEXTURE_CUBE_MAP,H.__webglTexture,i.TEXTURE0+w)}let J={[Ts]:i.REPEAT,[gi]:i.CLAMP_TO_EDGE,[Ao]:i.MIRRORED_REPEAT},tt={[$e]:i.NEAREST,[of]:i.NEAREST_MIPMAP_NEAREST,[Cr]:i.NEAREST_MIPMAP_LINEAR,[He]:i.LINEAR,[aa]:i.LINEAR_MIPMAP_NEAREST,[Un]:i.LINEAR_MIPMAP_LINEAR},lt={[uf]:i.NEVER,[vf]:i.ALWAYS,[ff]:i.LESS,[Ec]:i.LEQUAL,[df]:i.EQUAL,[gf]:i.GEQUAL,[pf]:i.GREATER,[mf]:i.NOTEQUAL};function mt(I,w){if(w.type===Fn&&t.has("OES_texture_float_linear")===!1&&(w.magFilter===He||w.magFilter===aa||w.magFilter===Cr||w.magFilter===Un||w.minFilter===He||w.minFilter===aa||w.minFilter===Cr||w.minFilter===Un)&&console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),i.texParameteri(I,i.TEXTURE_WRAP_S,J[w.wrapS]),i.texParameteri(I,i.TEXTURE_WRAP_T,J[w.wrapT]),(I===i.TEXTURE_3D||I===i.TEXTURE_2D_ARRAY)&&i.texParameteri(I,i.TEXTURE_WRAP_R,J[w.wrapR]),i.texParameteri(I,i.TEXTURE_MAG_FILTER,tt[w.magFilter]),i.texParameteri(I,i.TEXTURE_MIN_FILTER,tt[w.minFilter]),w.compareFunction&&(i.texParameteri(I,i.TEXTURE_COMPARE_MODE,i.COMPARE_REF_TO_TEXTURE),i.texParameteri(I,i.TEXTURE_COMPARE_FUNC,lt[w.compareFunction])),t.has("EXT_texture_filter_anisotropic")===!0){if(w.magFilter===$e||w.minFilter!==Cr&&w.minFilter!==Un||w.type===Fn&&t.has("OES_texture_float_linear")===!1)return;if(w.anisotropy>1||n.get(w).__currentAnisotropy){let H=t.get("EXT_texture_filter_anisotropic");i.texParameterf(I,H.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(w.anisotropy,s.getMaxAnisotropy())),n.get(w).__currentAnisotropy=w.anisotropy}}}function Et(I,w){let H=!1;I.__webglInit===void 0&&(I.__webglInit=!0,w.addEventListener("dispose",T));let $=w.source,Q=f.get($);Q===void 0&&(Q={},f.set($,Q));let Z=z(w);if(Z!==I.__cacheKey){Q[Z]===void 0&&(Q[Z]={texture:i.createTexture(),usedTimes:0},o.memory.textures++,H=!0),Q[Z].usedTimes++;let Tt=Q[I.__cacheKey];Tt!==void 0&&(Q[I.__cacheKey].usedTimes--,Tt.usedTimes===0&&M(w)),I.__cacheKey=Z,I.__webglTexture=Q[Z].texture}return H}function kt(I,w,H){return Math.floor(Math.floor(I/H)/w)}function Ut(I,w,H,$){let Z=I.updateRanges;if(Z.length===0)e.texSubImage2D(i.TEXTURE_2D,0,0,0,w.width,w.height,H,$,w.data);else{Z.sort((it,dt)=>it.start-dt.start);let Tt=0;for(let it=1;it<Z.length;it++){let dt=Z[Tt],Ft=Z[it],At=dt.start+dt.count,ut=kt(Ft.start,w.width,4),Gt=kt(dt.start,w.width,4);Ft.start<=At+1&&ut===Gt&&kt(Ft.start+Ft.count-1,w.width,4)===ut?dt.count=Math.max(dt.count,Ft.start+Ft.count-dt.start):(++Tt,Z[Tt]=Ft)}Z.length=Tt+1;let ot=i.getParameter(i.UNPACK_ROW_LENGTH),bt=i.getParameter(i.UNPACK_SKIP_PIXELS),wt=i.getParameter(i.UNPACK_SKIP_ROWS);i.pixelStorei(i.UNPACK_ROW_LENGTH,w.width);for(let it=0,dt=Z.length;it<dt;it++){let Ft=Z[it],At=Math.floor(Ft.start/4),ut=Math.ceil(Ft.count/4),Gt=At%w.width,U=Math.floor(At/w.width),rt=ut,at=1;i.pixelStorei(i.UNPACK_SKIP_PIXELS,Gt),i.pixelStorei(i.UNPACK_SKIP_ROWS,U),e.texSubImage2D(i.TEXTURE_2D,0,Gt,U,rt,at,H,$,w.data)}I.clearUpdateRanges(),i.pixelStorei(i.UNPACK_ROW_LENGTH,ot),i.pixelStorei(i.UNPACK_SKIP_PIXELS,bt),i.pixelStorei(i.UNPACK_SKIP_ROWS,wt)}}function Y(I,w,H){let $=i.TEXTURE_2D;(w.isDataArrayTexture||w.isCompressedArrayTexture)&&($=i.TEXTURE_2D_ARRAY),w.isData3DTexture&&($=i.TEXTURE_3D);let Q=Et(I,w),Z=w.source;e.bindTexture($,I.__webglTexture,i.TEXTURE0+H);let Tt=n.get(Z);if(Z.version!==Tt.__version||Q===!0){e.activeTexture(i.TEXTURE0+H);let ot=$t.getPrimaries($t.workingColorSpace),bt=w.colorSpace===ei?null:$t.getPrimaries(w.colorSpace),wt=w.colorSpace===ei||ot===bt?i.NONE:i.BROWSER_DEFAULT_WEBGL;i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,w.flipY),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,w.premultiplyAlpha),i.pixelStorei(i.UNPACK_ALIGNMENT,w.unpackAlignment),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,wt);let it=v(w.image,!1,s.maxTextureSize);it=xe(w,it);let dt=r.convert(w.format,w.colorSpace),Ft=r.convert(w.type),At=x(w.internalFormat,dt,Ft,w.colorSpace,w.isVideoTexture);mt($,w);let ut,Gt=w.mipmaps,U=w.isVideoTexture!==!0,rt=Tt.__version===void 0||Q===!0,at=Z.dataReady,_t=S(w,it);if(w.isDepthTexture)At=_(w.format===Fs,w.type),rt&&(U?e.texStorage2D(i.TEXTURE_2D,1,At,it.width,it.height):e.texImage2D(i.TEXTURE_2D,0,At,it.width,it.height,0,dt,Ft,null));else if(w.isDataTexture)if(Gt.length>0){U&&rt&&e.texStorage2D(i.TEXTURE_2D,_t,At,Gt[0].width,Gt[0].height);for(let nt=0,j=Gt.length;nt<j;nt++)ut=Gt[nt],U?at&&e.texSubImage2D(i.TEXTURE_2D,nt,0,0,ut.width,ut.height,dt,Ft,ut.data):e.texImage2D(i.TEXTURE_2D,nt,At,ut.width,ut.height,0,dt,Ft,ut.data);w.generateMipmaps=!1}else U?(rt&&e.texStorage2D(i.TEXTURE_2D,_t,At,it.width,it.height),at&&Ut(w,it,dt,Ft)):e.texImage2D(i.TEXTURE_2D,0,At,it.width,it.height,0,dt,Ft,it.data);else if(w.isCompressedTexture)if(w.isCompressedArrayTexture){U&&rt&&e.texStorage3D(i.TEXTURE_2D_ARRAY,_t,At,Gt[0].width,Gt[0].height,it.depth);for(let nt=0,j=Gt.length;nt<j;nt++)if(ut=Gt[nt],w.format!==je)if(dt!==null)if(U){if(at)if(w.layerUpdates.size>0){let St=Lc(ut.width,ut.height,w.format,w.type);for(let Vt of w.layerUpdates){let le=ut.data.subarray(Vt*St/ut.data.BYTES_PER_ELEMENT,(Vt+1)*St/ut.data.BYTES_PER_ELEMENT);e.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,nt,0,0,Vt,ut.width,ut.height,1,dt,le)}w.clearLayerUpdates()}else e.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,nt,0,0,0,ut.width,ut.height,it.depth,dt,ut.data)}else e.compressedTexImage3D(i.TEXTURE_2D_ARRAY,nt,At,ut.width,ut.height,it.depth,0,ut.data,0,0);else console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else U?at&&e.texSubImage3D(i.TEXTURE_2D_ARRAY,nt,0,0,0,ut.width,ut.height,it.depth,dt,Ft,ut.data):e.texImage3D(i.TEXTURE_2D_ARRAY,nt,At,ut.width,ut.height,it.depth,0,dt,Ft,ut.data)}else{U&&rt&&e.texStorage2D(i.TEXTURE_2D,_t,At,Gt[0].width,Gt[0].height);for(let nt=0,j=Gt.length;nt<j;nt++)ut=Gt[nt],w.format!==je?dt!==null?U?at&&e.compressedTexSubImage2D(i.TEXTURE_2D,nt,0,0,ut.width,ut.height,dt,ut.data):e.compressedTexImage2D(i.TEXTURE_2D,nt,At,ut.width,ut.height,0,ut.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):U?at&&e.texSubImage2D(i.TEXTURE_2D,nt,0,0,ut.width,ut.height,dt,Ft,ut.data):e.texImage2D(i.TEXTURE_2D,nt,At,ut.width,ut.height,0,dt,Ft,ut.data)}else if(w.isDataArrayTexture)if(U){if(rt&&e.texStorage3D(i.TEXTURE_2D_ARRAY,_t,At,it.width,it.height,it.depth),at)if(w.layerUpdates.size>0){let nt=Lc(it.width,it.height,w.format,w.type);for(let j of w.layerUpdates){let St=it.data.subarray(j*nt/it.data.BYTES_PER_ELEMENT,(j+1)*nt/it.data.BYTES_PER_ELEMENT);e.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,j,it.width,it.height,1,dt,Ft,St)}w.clearLayerUpdates()}else e.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,0,it.width,it.height,it.depth,dt,Ft,it.data)}else e.texImage3D(i.TEXTURE_2D_ARRAY,0,At,it.width,it.height,it.depth,0,dt,Ft,it.data);else if(w.isData3DTexture)U?(rt&&e.texStorage3D(i.TEXTURE_3D,_t,At,it.width,it.height,it.depth),at&&e.texSubImage3D(i.TEXTURE_3D,0,0,0,0,it.width,it.height,it.depth,dt,Ft,it.data)):e.texImage3D(i.TEXTURE_3D,0,At,it.width,it.height,it.depth,0,dt,Ft,it.data);else if(w.isFramebufferTexture){if(rt)if(U)e.texStorage2D(i.TEXTURE_2D,_t,At,it.width,it.height);else{let nt=it.width,j=it.height;for(let St=0;St<_t;St++)e.texImage2D(i.TEXTURE_2D,St,At,nt,j,0,dt,Ft,null),nt>>=1,j>>=1}}else if(Gt.length>0){if(U&&rt){let nt=de(Gt[0]);e.texStorage2D(i.TEXTURE_2D,_t,At,nt.width,nt.height)}for(let nt=0,j=Gt.length;nt<j;nt++)ut=Gt[nt],U?at&&e.texSubImage2D(i.TEXTURE_2D,nt,0,0,dt,Ft,ut):e.texImage2D(i.TEXTURE_2D,nt,At,dt,Ft,ut);w.generateMipmaps=!1}else if(U){if(rt){let nt=de(it);e.texStorage2D(i.TEXTURE_2D,_t,At,nt.width,nt.height)}at&&e.texSubImage2D(i.TEXTURE_2D,0,0,0,dt,Ft,it)}else e.texImage2D(i.TEXTURE_2D,0,At,dt,Ft,it);m(w)&&p($),Tt.__version=Z.version,w.onUpdate&&w.onUpdate(w)}I.__version=w.version}function K(I,w,H){if(w.image.length!==6)return;let $=Et(I,w),Q=w.source;e.bindTexture(i.TEXTURE_CUBE_MAP,I.__webglTexture,i.TEXTURE0+H);let Z=n.get(Q);if(Q.version!==Z.__version||$===!0){e.activeTexture(i.TEXTURE0+H);let Tt=$t.getPrimaries($t.workingColorSpace),ot=w.colorSpace===ei?null:$t.getPrimaries(w.colorSpace),bt=w.colorSpace===ei||Tt===ot?i.NONE:i.BROWSER_DEFAULT_WEBGL;i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,w.flipY),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,w.premultiplyAlpha),i.pixelStorei(i.UNPACK_ALIGNMENT,w.unpackAlignment),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,bt);let wt=w.isCompressedTexture||w.image[0].isCompressedTexture,it=w.image[0]&&w.image[0].isDataTexture,dt=[];for(let j=0;j<6;j++)!wt&&!it?dt[j]=v(w.image[j],!0,s.maxCubemapSize):dt[j]=it?w.image[j].image:w.image[j],dt[j]=xe(w,dt[j]);let Ft=dt[0],At=r.convert(w.format,w.colorSpace),ut=r.convert(w.type),Gt=x(w.internalFormat,At,ut,w.colorSpace),U=w.isVideoTexture!==!0,rt=Z.__version===void 0||$===!0,at=Q.dataReady,_t=S(w,Ft);mt(i.TEXTURE_CUBE_MAP,w);let nt;if(wt){U&&rt&&e.texStorage2D(i.TEXTURE_CUBE_MAP,_t,Gt,Ft.width,Ft.height);for(let j=0;j<6;j++){nt=dt[j].mipmaps;for(let St=0;St<nt.length;St++){let Vt=nt[St];w.format!==je?At!==null?U?at&&e.compressedTexSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+j,St,0,0,Vt.width,Vt.height,At,Vt.data):e.compressedTexImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+j,St,Gt,Vt.width,Vt.height,0,Vt.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):U?at&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+j,St,0,0,Vt.width,Vt.height,At,ut,Vt.data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+j,St,Gt,Vt.width,Vt.height,0,At,ut,Vt.data)}}}else{if(nt=w.mipmaps,U&&rt){nt.length>0&&_t++;let j=de(dt[0]);e.texStorage2D(i.TEXTURE_CUBE_MAP,_t,Gt,j.width,j.height)}for(let j=0;j<6;j++)if(it){U?at&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+j,0,0,0,dt[j].width,dt[j].height,At,ut,dt[j].data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+j,0,Gt,dt[j].width,dt[j].height,0,At,ut,dt[j].data);for(let St=0;St<nt.length;St++){let le=nt[St].image[j].image;U?at&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+j,St+1,0,0,le.width,le.height,At,ut,le.data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+j,St+1,Gt,le.width,le.height,0,At,ut,le.data)}}else{U?at&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+j,0,0,0,At,ut,dt[j]):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+j,0,Gt,At,ut,dt[j]);for(let St=0;St<nt.length;St++){let Vt=nt[St];U?at&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+j,St+1,0,0,At,ut,Vt.image[j]):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+j,St+1,Gt,At,ut,Vt.image[j])}}}m(w)&&p(i.TEXTURE_CUBE_MAP),Z.__version=Q.version,w.onUpdate&&w.onUpdate(w)}I.__version=w.version}function pt(I,w,H,$,Q,Z){let Tt=r.convert(H.format,H.colorSpace),ot=r.convert(H.type),bt=x(H.internalFormat,Tt,ot,H.colorSpace),wt=n.get(w),it=n.get(H);if(it.__renderTarget=w,!wt.__hasExternalTextures){let dt=Math.max(1,w.width>>Z),Ft=Math.max(1,w.height>>Z);Q===i.TEXTURE_3D||Q===i.TEXTURE_2D_ARRAY?e.texImage3D(Q,Z,bt,dt,Ft,w.depth,0,Tt,ot,null):e.texImage2D(Q,Z,bt,dt,Ft,0,Tt,ot,null)}e.bindFramebuffer(i.FRAMEBUFFER,I),yt(w)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,$,Q,it.__webglTexture,0,jt(w)):(Q===i.TEXTURE_2D||Q>=i.TEXTURE_CUBE_MAP_POSITIVE_X&&Q<=i.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&i.framebufferTexture2D(i.FRAMEBUFFER,$,Q,it.__webglTexture,Z),e.bindFramebuffer(i.FRAMEBUFFER,null)}function Ct(I,w,H){if(i.bindRenderbuffer(i.RENDERBUFFER,I),w.depthBuffer){let $=w.depthTexture,Q=$&&$.isDepthTexture?$.type:null,Z=_(w.stencilBuffer,Q),Tt=w.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,ot=jt(w);yt(w)?a.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,ot,Z,w.width,w.height):H?i.renderbufferStorageMultisample(i.RENDERBUFFER,ot,Z,w.width,w.height):i.renderbufferStorage(i.RENDERBUFFER,Z,w.width,w.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,Tt,i.RENDERBUFFER,I)}else{let $=w.textures;for(let Q=0;Q<$.length;Q++){let Z=$[Q],Tt=r.convert(Z.format,Z.colorSpace),ot=r.convert(Z.type),bt=x(Z.internalFormat,Tt,ot,Z.colorSpace),wt=jt(w);H&&yt(w)===!1?i.renderbufferStorageMultisample(i.RENDERBUFFER,wt,bt,w.width,w.height):yt(w)?a.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,wt,bt,w.width,w.height):i.renderbufferStorage(i.RENDERBUFFER,bt,w.width,w.height)}}i.bindRenderbuffer(i.RENDERBUFFER,null)}function xt(I,w){if(w&&w.isWebGLCubeRenderTarget)throw new Error("Depth Texture with cube render targets is not supported");if(e.bindFramebuffer(i.FRAMEBUFFER,I),!(w.depthTexture&&w.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");let $=n.get(w.depthTexture);$.__renderTarget=w,(!$.__webglTexture||w.depthTexture.image.width!==w.width||w.depthTexture.image.height!==w.height)&&(w.depthTexture.image.width=w.width,w.depthTexture.image.height=w.height,w.depthTexture.needsUpdate=!0),F(w.depthTexture,0);let Q=$.__webglTexture,Z=jt(w);if(w.depthTexture.format===Es)yt(w)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,i.DEPTH_ATTACHMENT,i.TEXTURE_2D,Q,0,Z):i.framebufferTexture2D(i.FRAMEBUFFER,i.DEPTH_ATTACHMENT,i.TEXTURE_2D,Q,0);else if(w.depthTexture.format===Fs)yt(w)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,i.DEPTH_STENCIL_ATTACHMENT,i.TEXTURE_2D,Q,0,Z):i.framebufferTexture2D(i.FRAMEBUFFER,i.DEPTH_STENCIL_ATTACHMENT,i.TEXTURE_2D,Q,0);else throw new Error("Unknown depthTexture format")}function Ot(I){let w=n.get(I),H=I.isWebGLCubeRenderTarget===!0;if(w.__boundDepthTexture!==I.depthTexture){let $=I.depthTexture;if(w.__depthDisposeCallback&&w.__depthDisposeCallback(),$){let Q=()=>{delete w.__boundDepthTexture,delete w.__depthDisposeCallback,$.removeEventListener("dispose",Q)};$.addEventListener("dispose",Q),w.__depthDisposeCallback=Q}w.__boundDepthTexture=$}if(I.depthTexture&&!w.__autoAllocateDepthBuffer){if(H)throw new Error("target.depthTexture not supported in Cube render targets");let $=I.texture.mipmaps;$&&$.length>0?xt(w.__webglFramebuffer[0],I):xt(w.__webglFramebuffer,I)}else if(H){w.__webglDepthbuffer=[];for(let $=0;$<6;$++)if(e.bindFramebuffer(i.FRAMEBUFFER,w.__webglFramebuffer[$]),w.__webglDepthbuffer[$]===void 0)w.__webglDepthbuffer[$]=i.createRenderbuffer(),Ct(w.__webglDepthbuffer[$],I,!1);else{let Q=I.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,Z=w.__webglDepthbuffer[$];i.bindRenderbuffer(i.RENDERBUFFER,Z),i.framebufferRenderbuffer(i.FRAMEBUFFER,Q,i.RENDERBUFFER,Z)}}else{let $=I.texture.mipmaps;if($&&$.length>0?e.bindFramebuffer(i.FRAMEBUFFER,w.__webglFramebuffer[0]):e.bindFramebuffer(i.FRAMEBUFFER,w.__webglFramebuffer),w.__webglDepthbuffer===void 0)w.__webglDepthbuffer=i.createRenderbuffer(),Ct(w.__webglDepthbuffer,I,!1);else{let Q=I.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,Z=w.__webglDepthbuffer;i.bindRenderbuffer(i.RENDERBUFFER,Z),i.framebufferRenderbuffer(i.FRAMEBUFFER,Q,i.RENDERBUFFER,Z)}}e.bindFramebuffer(i.FRAMEBUFFER,null)}function he(I,w,H){let $=n.get(I);w!==void 0&&pt($.__webglFramebuffer,I,I.texture,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,0),H!==void 0&&Ot(I)}function P(I){let w=I.texture,H=n.get(I),$=n.get(w);I.addEventListener("dispose",A);let Q=I.textures,Z=I.isWebGLCubeRenderTarget===!0,Tt=Q.length>1;if(Tt||($.__webglTexture===void 0&&($.__webglTexture=i.createTexture()),$.__version=w.version,o.memory.textures++),Z){H.__webglFramebuffer=[];for(let ot=0;ot<6;ot++)if(w.mipmaps&&w.mipmaps.length>0){H.__webglFramebuffer[ot]=[];for(let bt=0;bt<w.mipmaps.length;bt++)H.__webglFramebuffer[ot][bt]=i.createFramebuffer()}else H.__webglFramebuffer[ot]=i.createFramebuffer()}else{if(w.mipmaps&&w.mipmaps.length>0){H.__webglFramebuffer=[];for(let ot=0;ot<w.mipmaps.length;ot++)H.__webglFramebuffer[ot]=i.createFramebuffer()}else H.__webglFramebuffer=i.createFramebuffer();if(Tt)for(let ot=0,bt=Q.length;ot<bt;ot++){let wt=n.get(Q[ot]);wt.__webglTexture===void 0&&(wt.__webglTexture=i.createTexture(),o.memory.textures++)}if(I.samples>0&&yt(I)===!1){H.__webglMultisampledFramebuffer=i.createFramebuffer(),H.__webglColorRenderbuffer=[],e.bindFramebuffer(i.FRAMEBUFFER,H.__webglMultisampledFramebuffer);for(let ot=0;ot<Q.length;ot++){let bt=Q[ot];H.__webglColorRenderbuffer[ot]=i.createRenderbuffer(),i.bindRenderbuffer(i.RENDERBUFFER,H.__webglColorRenderbuffer[ot]);let wt=r.convert(bt.format,bt.colorSpace),it=r.convert(bt.type),dt=x(bt.internalFormat,wt,it,bt.colorSpace,I.isXRRenderTarget===!0),Ft=jt(I);i.renderbufferStorageMultisample(i.RENDERBUFFER,Ft,dt,I.width,I.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+ot,i.RENDERBUFFER,H.__webglColorRenderbuffer[ot])}i.bindRenderbuffer(i.RENDERBUFFER,null),I.depthBuffer&&(H.__webglDepthRenderbuffer=i.createRenderbuffer(),Ct(H.__webglDepthRenderbuffer,I,!0)),e.bindFramebuffer(i.FRAMEBUFFER,null)}}if(Z){e.bindTexture(i.TEXTURE_CUBE_MAP,$.__webglTexture),mt(i.TEXTURE_CUBE_MAP,w);for(let ot=0;ot<6;ot++)if(w.mipmaps&&w.mipmaps.length>0)for(let bt=0;bt<w.mipmaps.length;bt++)pt(H.__webglFramebuffer[ot][bt],I,w,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+ot,bt);else pt(H.__webglFramebuffer[ot],I,w,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+ot,0);m(w)&&p(i.TEXTURE_CUBE_MAP),e.unbindTexture()}else if(Tt){for(let ot=0,bt=Q.length;ot<bt;ot++){let wt=Q[ot],it=n.get(wt),dt=i.TEXTURE_2D;(I.isWebGL3DRenderTarget||I.isWebGLArrayRenderTarget)&&(dt=I.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),e.bindTexture(dt,it.__webglTexture),mt(dt,wt),pt(H.__webglFramebuffer,I,wt,i.COLOR_ATTACHMENT0+ot,dt,0),m(wt)&&p(dt)}e.unbindTexture()}else{let ot=i.TEXTURE_2D;if((I.isWebGL3DRenderTarget||I.isWebGLArrayRenderTarget)&&(ot=I.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),e.bindTexture(ot,$.__webglTexture),mt(ot,w),w.mipmaps&&w.mipmaps.length>0)for(let bt=0;bt<w.mipmaps.length;bt++)pt(H.__webglFramebuffer[bt],I,w,i.COLOR_ATTACHMENT0,ot,bt);else pt(H.__webglFramebuffer,I,w,i.COLOR_ATTACHMENT0,ot,0);m(w)&&p(ot),e.unbindTexture()}I.depthBuffer&&Ot(I)}function ie(I){let w=I.textures;for(let H=0,$=w.length;H<$;H++){let Q=w[H];if(m(Q)){let Z=y(I),Tt=n.get(Q).__webglTexture;e.bindTexture(Z,Tt),p(Z),e.unbindTexture()}}}let Nt=[],Pt=[];function gt(I){if(I.samples>0){if(yt(I)===!1){let w=I.textures,H=I.width,$=I.height,Q=i.COLOR_BUFFER_BIT,Z=I.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,Tt=n.get(I),ot=w.length>1;if(ot)for(let wt=0;wt<w.length;wt++)e.bindFramebuffer(i.FRAMEBUFFER,Tt.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+wt,i.RENDERBUFFER,null),e.bindFramebuffer(i.FRAMEBUFFER,Tt.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+wt,i.TEXTURE_2D,null,0);e.bindFramebuffer(i.READ_FRAMEBUFFER,Tt.__webglMultisampledFramebuffer);let bt=I.texture.mipmaps;bt&&bt.length>0?e.bindFramebuffer(i.DRAW_FRAMEBUFFER,Tt.__webglFramebuffer[0]):e.bindFramebuffer(i.DRAW_FRAMEBUFFER,Tt.__webglFramebuffer);for(let wt=0;wt<w.length;wt++){if(I.resolveDepthBuffer&&(I.depthBuffer&&(Q|=i.DEPTH_BUFFER_BIT),I.stencilBuffer&&I.resolveStencilBuffer&&(Q|=i.STENCIL_BUFFER_BIT)),ot){i.framebufferRenderbuffer(i.READ_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.RENDERBUFFER,Tt.__webglColorRenderbuffer[wt]);let it=n.get(w[wt]).__webglTexture;i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,it,0)}i.blitFramebuffer(0,0,H,$,0,0,H,$,Q,i.NEAREST),l===!0&&(Nt.length=0,Pt.length=0,Nt.push(i.COLOR_ATTACHMENT0+wt),I.depthBuffer&&I.resolveDepthBuffer===!1&&(Nt.push(Z),Pt.push(Z),i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,Pt)),i.invalidateFramebuffer(i.READ_FRAMEBUFFER,Nt))}if(e.bindFramebuffer(i.READ_FRAMEBUFFER,null),e.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),ot)for(let wt=0;wt<w.length;wt++){e.bindFramebuffer(i.FRAMEBUFFER,Tt.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+wt,i.RENDERBUFFER,Tt.__webglColorRenderbuffer[wt]);let it=n.get(w[wt]).__webglTexture;e.bindFramebuffer(i.FRAMEBUFFER,Tt.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+wt,i.TEXTURE_2D,it,0)}e.bindFramebuffer(i.DRAW_FRAMEBUFFER,Tt.__webglMultisampledFramebuffer)}else if(I.depthBuffer&&I.resolveDepthBuffer===!1&&l){let w=I.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,[w])}}}function jt(I){return Math.min(s.maxSamples,I.samples)}function yt(I){let w=n.get(I);return I.samples>0&&t.has("WEBGL_multisampled_render_to_texture")===!0&&w.__useRenderToTexture!==!1}function Bt(I){let w=o.render.frame;h.get(I)!==w&&(h.set(I,w),I.update())}function xe(I,w){let H=I.colorSpace,$=I.format,Q=I.type;return I.isCompressedTexture===!0||I.isVideoTexture===!0||H!==Vi&&H!==ei&&($t.getTransfer(H)===se?($!==je||Q!==mn)&&console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):console.error("THREE.WebGLTextures: Unsupported texture color space:",H)),w}function de(I){return typeof HTMLImageElement<"u"&&I instanceof HTMLImageElement?(c.width=I.naturalWidth||I.width,c.height=I.naturalHeight||I.height):typeof VideoFrame<"u"&&I instanceof VideoFrame?(c.width=I.displayWidth,c.height=I.displayHeight):(c.width=I.width,c.height=I.height),c}this.allocateTextureUnit=D,this.resetTextureUnits=L,this.setTexture2D=F,this.setTexture2DArray=k,this.setTexture3D=q,this.setTextureCube=N,this.rebindTextures=he,this.setupRenderTarget=P,this.updateRenderTargetMipmap=ie,this.updateMultisampleRenderTarget=gt,this.setupDepthRenderbuffer=Ot,this.setupFrameBufferTexture=pt,this.useMultisampledRTT=yt}function Nv(i,t){function e(n,s=ei){let r,o=$t.getTransfer(s);if(n===mn)return i.UNSIGNED_BYTE;if(n===ca)return i.UNSIGNED_SHORT_4_4_4_4;if(n===ha)return i.UNSIGNED_SHORT_5_5_5_1;if(n===_c)return i.UNSIGNED_INT_5_9_9_9_REV;if(n===Mc)return i.UNSIGNED_INT_10F_11F_11F_REV;if(n===xc)return i.BYTE;if(n===yc)return i.SHORT;if(n===Ls)return i.UNSIGNED_SHORT;if(n===la)return i.INT;if(n===bi)return i.UNSIGNED_INT;if(n===Fn)return i.FLOAT;if(n===Ds)return i.HALF_FLOAT;if(n===bc)return i.ALPHA;if(n===Sc)return i.RGB;if(n===je)return i.RGBA;if(n===Es)return i.DEPTH_COMPONENT;if(n===Fs)return i.DEPTH_STENCIL;if(n===wc)return i.RED;if(n===ua)return i.RED_INTEGER;if(n===Tc)return i.RG;if(n===fa)return i.RG_INTEGER;if(n===da)return i.RGBA_INTEGER;if(n===Rr||n===Ir||n===Pr||n===Lr)if(o===se)if(r=t.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(n===Rr)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===Ir)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===Pr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===Lr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=t.get("WEBGL_compressed_texture_s3tc"),r!==null){if(n===Rr)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===Ir)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===Pr)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===Lr)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===pa||n===ma||n===ga||n===va)if(r=t.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(n===pa)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===ma)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===ga)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===va)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===xa||n===ya||n===_a)if(r=t.get("WEBGL_compressed_texture_etc"),r!==null){if(n===xa||n===ya)return o===se?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(n===_a)return o===se?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC}else return null;if(n===Ma||n===ba||n===Sa||n===wa||n===Ta||n===Ea||n===Aa||n===Ca||n===Ra||n===Ia||n===Pa||n===La||n===Da||n===Ua)if(r=t.get("WEBGL_compressed_texture_astc"),r!==null){if(n===Ma)return o===se?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===ba)return o===se?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===Sa)return o===se?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===wa)return o===se?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===Ta)return o===se?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===Ea)return o===se?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===Aa)return o===se?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===Ca)return o===se?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===Ra)return o===se?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===Ia)return o===se?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===Pa)return o===se?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===La)return o===se?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===Da)return o===se?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===Ua)return o===se?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===Fa||n===Na||n===za)if(r=t.get("EXT_texture_compression_bptc"),r!==null){if(n===Fa)return o===se?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===Na)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===za)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===ka||n===Oa||n===Ba||n===Va)if(r=t.get("EXT_texture_compression_rgtc"),r!==null){if(n===ka)return r.COMPRESSED_RED_RGTC1_EXT;if(n===Oa)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===Ba)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===Va)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===Us?i.UNSIGNED_INT_24_8:i[n]!==void 0?i[n]:null}return{convert:e}}var zv=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,kv=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,Xc=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(t,e){if(this.texture===null){let n=new br(t.texture);(t.depthNear!==e.depthNear||t.depthFar!==e.depthFar)&&(this.depthNear=t.depthNear,this.depthFar=t.depthFar),this.texture=n}}getMesh(t){if(this.texture!==null&&this.mesh===null){let e=t.cameras[0].viewport,n=new ye({vertexShader:zv,fragmentShader:kv,uniforms:{depthColor:{value:this.texture},depthWidth:{value:e.z},depthHeight:{value:e.w}}});this.mesh=new ve(new jn(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},qc=class extends Kn{constructor(t,e){super();let n=this,s=null,r=1,o=null,a="local-floor",l=1,c=null,h=null,u=null,f=null,d=null,g=null,v=typeof XRWebGLBinding<"u",m=new Xc,p={},y=e.getContextAttributes(),x=null,_=null,S=[],T=[],A=new qt,C=null,M=new Ne;M.viewport=new Zt;let b=new Ne;b.viewport=new Zt;let R=[M,b],L=new Ko,D=null,z=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(Y){let K=S[Y];return K===void 0&&(K=new Is,S[Y]=K),K.getTargetRaySpace()},this.getControllerGrip=function(Y){let K=S[Y];return K===void 0&&(K=new Is,S[Y]=K),K.getGripSpace()},this.getHand=function(Y){let K=S[Y];return K===void 0&&(K=new Is,S[Y]=K),K.getHandSpace()};function F(Y){let K=T.indexOf(Y.inputSource);if(K===-1)return;let pt=S[K];pt!==void 0&&(pt.update(Y.inputSource,Y.frame,c||o),pt.dispatchEvent({type:Y.type,data:Y.inputSource}))}function k(){s.removeEventListener("select",F),s.removeEventListener("selectstart",F),s.removeEventListener("selectend",F),s.removeEventListener("squeeze",F),s.removeEventListener("squeezestart",F),s.removeEventListener("squeezeend",F),s.removeEventListener("end",k),s.removeEventListener("inputsourceschange",q);for(let Y=0;Y<S.length;Y++){let K=T[Y];K!==null&&(T[Y]=null,S[Y].disconnect(K))}D=null,z=null,m.reset();for(let Y in p)delete p[Y];t.setRenderTarget(x),d=null,f=null,u=null,s=null,_=null,Ut.stop(),n.isPresenting=!1,t.setPixelRatio(C),t.setSize(A.width,A.height,!1),n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(Y){r=Y,n.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(Y){a=Y,n.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return c||o},this.setReferenceSpace=function(Y){c=Y},this.getBaseLayer=function(){return f!==null?f:d},this.getBinding=function(){return u===null&&v&&(u=new XRWebGLBinding(s,e)),u},this.getFrame=function(){return g},this.getSession=function(){return s},this.setSession=async function(Y){if(s=Y,s!==null){if(x=t.getRenderTarget(),s.addEventListener("select",F),s.addEventListener("selectstart",F),s.addEventListener("selectend",F),s.addEventListener("squeeze",F),s.addEventListener("squeezestart",F),s.addEventListener("squeezeend",F),s.addEventListener("end",k),s.addEventListener("inputsourceschange",q),y.xrCompatible!==!0&&await e.makeXRCompatible(),C=t.getPixelRatio(),t.getSize(A),v&&"createProjectionLayer"in XRWebGLBinding.prototype){let pt=null,Ct=null,xt=null;y.depth&&(xt=y.stencil?e.DEPTH24_STENCIL8:e.DEPTH_COMPONENT24,pt=y.stencil?Fs:Es,Ct=y.stencil?Us:bi);let Ot={colorFormat:e.RGBA8,depthFormat:xt,scaleFactor:r};u=this.getBinding(),f=u.createProjectionLayer(Ot),s.updateRenderState({layers:[f]}),t.setPixelRatio(1),t.setSize(f.textureWidth,f.textureHeight,!1),_=new Pn(f.textureWidth,f.textureHeight,{format:je,type:mn,depthTexture:new Mr(f.textureWidth,f.textureHeight,Ct,void 0,void 0,void 0,void 0,void 0,void 0,pt),stencilBuffer:y.stencil,colorSpace:t.outputColorSpace,samples:y.antialias?4:0,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1})}else{let pt={antialias:y.antialias,alpha:!0,depth:y.depth,stencil:y.stencil,framebufferScaleFactor:r};d=new XRWebGLLayer(s,e,pt),s.updateRenderState({baseLayer:d}),t.setPixelRatio(1),t.setSize(d.framebufferWidth,d.framebufferHeight,!1),_=new Pn(d.framebufferWidth,d.framebufferHeight,{format:je,type:mn,colorSpace:t.outputColorSpace,stencilBuffer:y.stencil,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1})}_.isXRRenderTarget=!0,this.setFoveation(l),c=null,o=await s.requestReferenceSpace(a),Ut.setContext(s),Ut.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return m.getDepthTexture()};function q(Y){for(let K=0;K<Y.removed.length;K++){let pt=Y.removed[K],Ct=T.indexOf(pt);Ct>=0&&(T[Ct]=null,S[Ct].disconnect(pt))}for(let K=0;K<Y.added.length;K++){let pt=Y.added[K],Ct=T.indexOf(pt);if(Ct===-1){for(let Ot=0;Ot<S.length;Ot++)if(Ot>=T.length){T.push(pt),Ct=Ot;break}else if(T[Ot]===null){T[Ot]=pt,Ct=Ot;break}if(Ct===-1)break}let xt=S[Ct];xt&&xt.connect(pt)}}let N=new V,J=new V;function tt(Y,K,pt){N.setFromMatrixPosition(K.matrixWorld),J.setFromMatrixPosition(pt.matrixWorld);let Ct=N.distanceTo(J),xt=K.projectionMatrix.elements,Ot=pt.projectionMatrix.elements,he=xt[14]/(xt[10]-1),P=xt[14]/(xt[10]+1),ie=(xt[9]+1)/xt[5],Nt=(xt[9]-1)/xt[5],Pt=(xt[8]-1)/xt[0],gt=(Ot[8]+1)/Ot[0],jt=he*Pt,yt=he*gt,Bt=Ct/(-Pt+gt),xe=Bt*-Pt;if(K.matrixWorld.decompose(Y.position,Y.quaternion,Y.scale),Y.translateX(xe),Y.translateZ(Bt),Y.matrixWorld.compose(Y.position,Y.quaternion,Y.scale),Y.matrixWorldInverse.copy(Y.matrixWorld).invert(),xt[10]===-1)Y.projectionMatrix.copy(K.projectionMatrix),Y.projectionMatrixInverse.copy(K.projectionMatrixInverse);else{let de=he+Bt,I=P+Bt,w=jt-xe,H=yt+(Ct-xe),$=ie*P/I*de,Q=Nt*P/I*de;Y.projectionMatrix.makePerspective(w,H,$,Q,de,I),Y.projectionMatrixInverse.copy(Y.projectionMatrix).invert()}}function lt(Y,K){K===null?Y.matrixWorld.copy(Y.matrix):Y.matrixWorld.multiplyMatrices(K.matrixWorld,Y.matrix),Y.matrixWorldInverse.copy(Y.matrixWorld).invert()}this.updateCamera=function(Y){if(s===null)return;let K=Y.near,pt=Y.far;m.texture!==null&&(m.depthNear>0&&(K=m.depthNear),m.depthFar>0&&(pt=m.depthFar)),L.near=b.near=M.near=K,L.far=b.far=M.far=pt,(D!==L.near||z!==L.far)&&(s.updateRenderState({depthNear:L.near,depthFar:L.far}),D=L.near,z=L.far),L.layers.mask=Y.layers.mask|6,M.layers.mask=L.layers.mask&3,b.layers.mask=L.layers.mask&5;let Ct=Y.parent,xt=L.cameras;lt(L,Ct);for(let Ot=0;Ot<xt.length;Ot++)lt(xt[Ot],Ct);xt.length===2?tt(L,M,b):L.projectionMatrix.copy(M.projectionMatrix),mt(Y,L,Ct)};function mt(Y,K,pt){pt===null?Y.matrix.copy(K.matrixWorld):(Y.matrix.copy(pt.matrixWorld),Y.matrix.invert(),Y.matrix.multiply(K.matrixWorld)),Y.matrix.decompose(Y.position,Y.quaternion,Y.scale),Y.updateMatrixWorld(!0),Y.projectionMatrix.copy(K.projectionMatrix),Y.projectionMatrixInverse.copy(K.projectionMatrixInverse),Y.isPerspectiveCamera&&(Y.fov=Io*2*Math.atan(1/Y.projectionMatrix.elements[5]),Y.zoom=1)}this.getCamera=function(){return L},this.getFoveation=function(){if(!(f===null&&d===null))return l},this.setFoveation=function(Y){l=Y,f!==null&&(f.fixedFoveation=Y),d!==null&&d.fixedFoveation!==void 0&&(d.fixedFoveation=Y)},this.hasDepthSensing=function(){return m.texture!==null},this.getDepthSensingMesh=function(){return m.getMesh(L)},this.getCameraTexture=function(Y){return p[Y]};let Et=null;function kt(Y,K){if(h=K.getViewerPose(c||o),g=K,h!==null){let pt=h.views;d!==null&&(t.setRenderTargetFramebuffer(_,d.framebuffer),t.setRenderTarget(_));let Ct=!1;pt.length!==L.cameras.length&&(L.cameras.length=0,Ct=!0);for(let P=0;P<pt.length;P++){let ie=pt[P],Nt=null;if(d!==null)Nt=d.getViewport(ie);else{let gt=u.getViewSubImage(f,ie);Nt=gt.viewport,P===0&&(t.setRenderTargetTextures(_,gt.colorTexture,gt.depthStencilTexture),t.setRenderTarget(_))}let Pt=R[P];Pt===void 0&&(Pt=new Ne,Pt.layers.enable(P),Pt.viewport=new Zt,R[P]=Pt),Pt.matrix.fromArray(ie.transform.matrix),Pt.matrix.decompose(Pt.position,Pt.quaternion,Pt.scale),Pt.projectionMatrix.fromArray(ie.projectionMatrix),Pt.projectionMatrixInverse.copy(Pt.projectionMatrix).invert(),Pt.viewport.set(Nt.x,Nt.y,Nt.width,Nt.height),P===0&&(L.matrix.copy(Pt.matrix),L.matrix.decompose(L.position,L.quaternion,L.scale)),Ct===!0&&L.cameras.push(Pt)}let xt=s.enabledFeatures;if(xt&&xt.includes("depth-sensing")&&s.depthUsage=="gpu-optimized"&&v){u=n.getBinding();let P=u.getDepthInformation(pt[0]);P&&P.isValid&&P.texture&&m.init(P,s.renderState)}if(xt&&xt.includes("camera-access")&&v){t.state.unbindTexture(),u=n.getBinding();for(let P=0;P<pt.length;P++){let ie=pt[P].camera;if(ie){let Nt=p[ie];Nt||(Nt=new br,p[ie]=Nt);let Pt=u.getCameraImage(ie);Nt.sourceTexture=Pt}}}}for(let pt=0;pt<S.length;pt++){let Ct=T[pt],xt=S[pt];Ct!==null&&xt!==void 0&&xt.update(Ct,K,c||o)}Et&&Et(Y,K),K.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:K}),g=null}let Ut=new qf;Ut.setAnimationLoop(kt),this.setAnimationLoop=function(Y){Et=Y},this.dispose=function(){}}},Zi=new dn,Ov=new we;function Bv(i,t){function e(m,p){m.matrixAutoUpdate===!0&&m.updateMatrix(),p.value.copy(m.matrix)}function n(m,p){p.color.getRGB(m.fogColor.value,Rc(i)),p.isFog?(m.fogNear.value=p.near,m.fogFar.value=p.far):p.isFogExp2&&(m.fogDensity.value=p.density)}function s(m,p,y,x,_){p.isMeshBasicMaterial||p.isMeshLambertMaterial?r(m,p):p.isMeshToonMaterial?(r(m,p),u(m,p)):p.isMeshPhongMaterial?(r(m,p),h(m,p)):p.isMeshStandardMaterial?(r(m,p),f(m,p),p.isMeshPhysicalMaterial&&d(m,p,_)):p.isMeshMatcapMaterial?(r(m,p),g(m,p)):p.isMeshDepthMaterial?r(m,p):p.isMeshDistanceMaterial?(r(m,p),v(m,p)):p.isMeshNormalMaterial?r(m,p):p.isLineBasicMaterial?(o(m,p),p.isLineDashedMaterial&&a(m,p)):p.isPointsMaterial?l(m,p,y,x):p.isSpriteMaterial?c(m,p):p.isShadowMaterial?(m.color.value.copy(p.color),m.opacity.value=p.opacity):p.isShaderMaterial&&(p.uniformsNeedUpdate=!1)}function r(m,p){m.opacity.value=p.opacity,p.color&&m.diffuse.value.copy(p.color),p.emissive&&m.emissive.value.copy(p.emissive).multiplyScalar(p.emissiveIntensity),p.map&&(m.map.value=p.map,e(p.map,m.mapTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,e(p.alphaMap,m.alphaMapTransform)),p.bumpMap&&(m.bumpMap.value=p.bumpMap,e(p.bumpMap,m.bumpMapTransform),m.bumpScale.value=p.bumpScale,p.side===Ge&&(m.bumpScale.value*=-1)),p.normalMap&&(m.normalMap.value=p.normalMap,e(p.normalMap,m.normalMapTransform),m.normalScale.value.copy(p.normalScale),p.side===Ge&&m.normalScale.value.negate()),p.displacementMap&&(m.displacementMap.value=p.displacementMap,e(p.displacementMap,m.displacementMapTransform),m.displacementScale.value=p.displacementScale,m.displacementBias.value=p.displacementBias),p.emissiveMap&&(m.emissiveMap.value=p.emissiveMap,e(p.emissiveMap,m.emissiveMapTransform)),p.specularMap&&(m.specularMap.value=p.specularMap,e(p.specularMap,m.specularMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest);let y=t.get(p),x=y.envMap,_=y.envMapRotation;x&&(m.envMap.value=x,Zi.copy(_),Zi.x*=-1,Zi.y*=-1,Zi.z*=-1,x.isCubeTexture&&x.isRenderTargetTexture===!1&&(Zi.y*=-1,Zi.z*=-1),m.envMapRotation.value.setFromMatrix4(Ov.makeRotationFromEuler(Zi)),m.flipEnvMap.value=x.isCubeTexture&&x.isRenderTargetTexture===!1?-1:1,m.reflectivity.value=p.reflectivity,m.ior.value=p.ior,m.refractionRatio.value=p.refractionRatio),p.lightMap&&(m.lightMap.value=p.lightMap,m.lightMapIntensity.value=p.lightMapIntensity,e(p.lightMap,m.lightMapTransform)),p.aoMap&&(m.aoMap.value=p.aoMap,m.aoMapIntensity.value=p.aoMapIntensity,e(p.aoMap,m.aoMapTransform))}function o(m,p){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,p.map&&(m.map.value=p.map,e(p.map,m.mapTransform))}function a(m,p){m.dashSize.value=p.dashSize,m.totalSize.value=p.dashSize+p.gapSize,m.scale.value=p.scale}function l(m,p,y,x){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,m.size.value=p.size*y,m.scale.value=x*.5,p.map&&(m.map.value=p.map,e(p.map,m.uvTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,e(p.alphaMap,m.alphaMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest)}function c(m,p){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,m.rotation.value=p.rotation,p.map&&(m.map.value=p.map,e(p.map,m.mapTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,e(p.alphaMap,m.alphaMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest)}function h(m,p){m.specular.value.copy(p.specular),m.shininess.value=Math.max(p.shininess,1e-4)}function u(m,p){p.gradientMap&&(m.gradientMap.value=p.gradientMap)}function f(m,p){m.metalness.value=p.metalness,p.metalnessMap&&(m.metalnessMap.value=p.metalnessMap,e(p.metalnessMap,m.metalnessMapTransform)),m.roughness.value=p.roughness,p.roughnessMap&&(m.roughnessMap.value=p.roughnessMap,e(p.roughnessMap,m.roughnessMapTransform)),p.envMap&&(m.envMapIntensity.value=p.envMapIntensity)}function d(m,p,y){m.ior.value=p.ior,p.sheen>0&&(m.sheenColor.value.copy(p.sheenColor).multiplyScalar(p.sheen),m.sheenRoughness.value=p.sheenRoughness,p.sheenColorMap&&(m.sheenColorMap.value=p.sheenColorMap,e(p.sheenColorMap,m.sheenColorMapTransform)),p.sheenRoughnessMap&&(m.sheenRoughnessMap.value=p.sheenRoughnessMap,e(p.sheenRoughnessMap,m.sheenRoughnessMapTransform))),p.clearcoat>0&&(m.clearcoat.value=p.clearcoat,m.clearcoatRoughness.value=p.clearcoatRoughness,p.clearcoatMap&&(m.clearcoatMap.value=p.clearcoatMap,e(p.clearcoatMap,m.clearcoatMapTransform)),p.clearcoatRoughnessMap&&(m.clearcoatRoughnessMap.value=p.clearcoatRoughnessMap,e(p.clearcoatRoughnessMap,m.clearcoatRoughnessMapTransform)),p.clearcoatNormalMap&&(m.clearcoatNormalMap.value=p.clearcoatNormalMap,e(p.clearcoatNormalMap,m.clearcoatNormalMapTransform),m.clearcoatNormalScale.value.copy(p.clearcoatNormalScale),p.side===Ge&&m.clearcoatNormalScale.value.negate())),p.dispersion>0&&(m.dispersion.value=p.dispersion),p.iridescence>0&&(m.iridescence.value=p.iridescence,m.iridescenceIOR.value=p.iridescenceIOR,m.iridescenceThicknessMinimum.value=p.iridescenceThicknessRange[0],m.iridescenceThicknessMaximum.value=p.iridescenceThicknessRange[1],p.iridescenceMap&&(m.iridescenceMap.value=p.iridescenceMap,e(p.iridescenceMap,m.iridescenceMapTransform)),p.iridescenceThicknessMap&&(m.iridescenceThicknessMap.value=p.iridescenceThicknessMap,e(p.iridescenceThicknessMap,m.iridescenceThicknessMapTransform))),p.transmission>0&&(m.transmission.value=p.transmission,m.transmissionSamplerMap.value=y.texture,m.transmissionSamplerSize.value.set(y.width,y.height),p.transmissionMap&&(m.transmissionMap.value=p.transmissionMap,e(p.transmissionMap,m.transmissionMapTransform)),m.thickness.value=p.thickness,p.thicknessMap&&(m.thicknessMap.value=p.thicknessMap,e(p.thicknessMap,m.thicknessMapTransform)),m.attenuationDistance.value=p.attenuationDistance,m.attenuationColor.value.copy(p.attenuationColor)),p.anisotropy>0&&(m.anisotropyVector.value.set(p.anisotropy*Math.cos(p.anisotropyRotation),p.anisotropy*Math.sin(p.anisotropyRotation)),p.anisotropyMap&&(m.anisotropyMap.value=p.anisotropyMap,e(p.anisotropyMap,m.anisotropyMapTransform))),m.specularIntensity.value=p.specularIntensity,m.specularColor.value.copy(p.specularColor),p.specularColorMap&&(m.specularColorMap.value=p.specularColorMap,e(p.specularColorMap,m.specularColorMapTransform)),p.specularIntensityMap&&(m.specularIntensityMap.value=p.specularIntensityMap,e(p.specularIntensityMap,m.specularIntensityMapTransform))}function g(m,p){p.matcap&&(m.matcap.value=p.matcap)}function v(m,p){let y=t.get(p).light;m.referencePosition.value.setFromMatrixPosition(y.matrixWorld),m.nearDistance.value=y.shadow.camera.near,m.farDistance.value=y.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:s}}function Vv(i,t,e,n){let s={},r={},o=[],a=i.getParameter(i.MAX_UNIFORM_BUFFER_BINDINGS);function l(y,x){let _=x.program;n.uniformBlockBinding(y,_)}function c(y,x){let _=s[y.id];_===void 0&&(g(y),_=h(y),s[y.id]=_,y.addEventListener("dispose",m));let S=x.program;n.updateUBOMapping(y,S);let T=t.render.frame;r[y.id]!==T&&(f(y),r[y.id]=T)}function h(y){let x=u();y.__bindingPointIndex=x;let _=i.createBuffer(),S=y.__size,T=y.usage;return i.bindBuffer(i.UNIFORM_BUFFER,_),i.bufferData(i.UNIFORM_BUFFER,S,T),i.bindBuffer(i.UNIFORM_BUFFER,null),i.bindBufferBase(i.UNIFORM_BUFFER,x,_),_}function u(){for(let y=0;y<a;y++)if(o.indexOf(y)===-1)return o.push(y),y;return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function f(y){let x=s[y.id],_=y.uniforms,S=y.__cache;i.bindBuffer(i.UNIFORM_BUFFER,x);for(let T=0,A=_.length;T<A;T++){let C=Array.isArray(_[T])?_[T]:[_[T]];for(let M=0,b=C.length;M<b;M++){let R=C[M];if(d(R,T,M,S)===!0){let L=R.__offset,D=Array.isArray(R.value)?R.value:[R.value],z=0;for(let F=0;F<D.length;F++){let k=D[F],q=v(k);typeof k=="number"||typeof k=="boolean"?(R.__data[0]=k,i.bufferSubData(i.UNIFORM_BUFFER,L+z,R.__data)):k.isMatrix3?(R.__data[0]=k.elements[0],R.__data[1]=k.elements[1],R.__data[2]=k.elements[2],R.__data[3]=0,R.__data[4]=k.elements[3],R.__data[5]=k.elements[4],R.__data[6]=k.elements[5],R.__data[7]=0,R.__data[8]=k.elements[6],R.__data[9]=k.elements[7],R.__data[10]=k.elements[8],R.__data[11]=0):(k.toArray(R.__data,z),z+=q.storage/Float32Array.BYTES_PER_ELEMENT)}i.bufferSubData(i.UNIFORM_BUFFER,L,R.__data)}}}i.bindBuffer(i.UNIFORM_BUFFER,null)}function d(y,x,_,S){let T=y.value,A=x+"_"+_;if(S[A]===void 0)return typeof T=="number"||typeof T=="boolean"?S[A]=T:S[A]=T.clone(),!0;{let C=S[A];if(typeof T=="number"||typeof T=="boolean"){if(C!==T)return S[A]=T,!0}else if(C.equals(T)===!1)return C.copy(T),!0}return!1}function g(y){let x=y.uniforms,_=0,S=16;for(let A=0,C=x.length;A<C;A++){let M=Array.isArray(x[A])?x[A]:[x[A]];for(let b=0,R=M.length;b<R;b++){let L=M[b],D=Array.isArray(L.value)?L.value:[L.value];for(let z=0,F=D.length;z<F;z++){let k=D[z],q=v(k),N=_%S,J=N%q.boundary,tt=N+J;_+=J,tt!==0&&S-tt<q.storage&&(_+=S-tt),L.__data=new Float32Array(q.storage/Float32Array.BYTES_PER_ELEMENT),L.__offset=_,_+=q.storage}}}let T=_%S;return T>0&&(_+=S-T),y.__size=_,y.__cache={},this}function v(y){let x={boundary:0,storage:0};return typeof y=="number"||typeof y=="boolean"?(x.boundary=4,x.storage=4):y.isVector2?(x.boundary=8,x.storage=8):y.isVector3||y.isColor?(x.boundary=16,x.storage=12):y.isVector4?(x.boundary=16,x.storage=16):y.isMatrix3?(x.boundary=48,x.storage=48):y.isMatrix4?(x.boundary=64,x.storage=64):y.isTexture?console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group."):console.warn("THREE.WebGLRenderer: Unsupported uniform value type.",y),x}function m(y){let x=y.target;x.removeEventListener("dispose",m);let _=o.indexOf(x.__bindingPointIndex);o.splice(_,1),i.deleteBuffer(s[x.id]),delete s[x.id],delete r[x.id]}function p(){for(let y in s)i.deleteBuffer(s[y]);o=[],s={},r={}}return{bind:l,update:c,dispose:p}}var qa=class{constructor(t={}){let{canvas:e=xf(),context:n=null,depth:s=!0,stencil:r=!1,alpha:o=!1,antialias:a=!1,premultipliedAlpha:l=!0,preserveDrawingBuffer:c=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:f=!1}=t;this.isWebGLRenderer=!0;let d;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");d=n.getContextAttributes().alpha}else d=o;let g=new Uint32Array(4),v=new Int32Array(4),m=null,p=null,y=[],x=[];this.domElement=e,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=ti,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let _=this,S=!1;this._outputColorSpace=sn;let T=0,A=0,C=null,M=-1,b=null,R=new Zt,L=new Zt,D=null,z=new Jt(0),F=0,k=e.width,q=e.height,N=1,J=null,tt=null,lt=new Zt(0,0,k,q),mt=new Zt(0,0,k,q),Et=!1,kt=new _r,Ut=!1,Y=!1,K=new we,pt=new V,Ct=new Zt,xt={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},Ot=!1;function he(){return C===null?N:1}let P=n;function ie(E,O){return e.getContext(E,O)}try{let E={alpha:!0,depth:s,stencil:r,antialias:a,premultipliedAlpha:l,preserveDrawingBuffer:c,powerPreference:h,failIfMajorPerformanceCaveat:u};if("setAttribute"in e&&e.setAttribute("data-engine",`three.js r${"180"}`),e.addEventListener("webglcontextlost",at,!1),e.addEventListener("webglcontextrestored",_t,!1),e.addEventListener("webglcontextcreationerror",nt,!1),P===null){let O="webgl2";if(P=ie(O,E),P===null)throw ie(O)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}}catch(E){throw console.error("THREE.WebGLRenderer: "+E.message),E}let Nt,Pt,gt,jt,yt,Bt,xe,de,I,w,H,$,Q,Z,Tt,ot,bt,wt,it,dt,Ft,At,ut,Gt;function U(){Nt=new r1(P),Nt.init(),At=new Nv(P,Nt),Pt=new jg(P,Nt,t,At),gt=new Uv(P,Nt),Pt.reversedDepthBuffer&&f&&gt.buffers.depth.setReversed(!0),jt=new l1(P),yt=new Mv,Bt=new Fv(P,Nt,gt,yt,Pt,At,jt),xe=new t1(_),de=new s1(_),I=new p0(P),ut=new $g(P,I),w=new o1(P,I,jt,ut),H=new h1(P,w,I,jt),it=new c1(P,Pt,Bt),ot=new Qg(yt),$=new _v(_,xe,de,Nt,Pt,ut,ot),Q=new Bv(_,yt),Z=new Sv,Tt=new Rv(Nt),wt=new Jg(_,xe,de,gt,H,d,l),bt=new Lv(_,H,Pt),Gt=new Vv(P,jt,Pt,gt),dt=new Kg(P,Nt,jt),Ft=new a1(P,Nt,jt),jt.programs=$.programs,_.capabilities=Pt,_.extensions=Nt,_.properties=yt,_.renderLists=Z,_.shadowMap=bt,_.state=gt,_.info=jt}U();let rt=new qc(_,P);this.xr=rt,this.getContext=function(){return P},this.getContextAttributes=function(){return P.getContextAttributes()},this.forceContextLoss=function(){let E=Nt.get("WEBGL_lose_context");E&&E.loseContext()},this.forceContextRestore=function(){let E=Nt.get("WEBGL_lose_context");E&&E.restoreContext()},this.getPixelRatio=function(){return N},this.setPixelRatio=function(E){E!==void 0&&(N=E,this.setSize(k,q,!1))},this.getSize=function(E){return E.set(k,q)},this.setSize=function(E,O,G=!0){if(rt.isPresenting){console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");return}k=E,q=O,e.width=Math.floor(E*N),e.height=Math.floor(O*N),G===!0&&(e.style.width=E+"px",e.style.height=O+"px"),this.setViewport(0,0,E,O)},this.getDrawingBufferSize=function(E){return E.set(k*N,q*N).floor()},this.setDrawingBufferSize=function(E,O,G){k=E,q=O,N=G,e.width=Math.floor(E*G),e.height=Math.floor(O*G),this.setViewport(0,0,E,O)},this.getCurrentViewport=function(E){return E.copy(R)},this.getViewport=function(E){return E.copy(lt)},this.setViewport=function(E,O,G,W){E.isVector4?lt.set(E.x,E.y,E.z,E.w):lt.set(E,O,G,W),gt.viewport(R.copy(lt).multiplyScalar(N).round())},this.getScissor=function(E){return E.copy(mt)},this.setScissor=function(E,O,G,W){E.isVector4?mt.set(E.x,E.y,E.z,E.w):mt.set(E,O,G,W),gt.scissor(L.copy(mt).multiplyScalar(N).round())},this.getScissorTest=function(){return Et},this.setScissorTest=function(E){gt.setScissorTest(Et=E)},this.setOpaqueSort=function(E){J=E},this.setTransparentSort=function(E){tt=E},this.getClearColor=function(E){return E.copy(wt.getClearColor())},this.setClearColor=function(){wt.setClearColor(...arguments)},this.getClearAlpha=function(){return wt.getClearAlpha()},this.setClearAlpha=function(){wt.setClearAlpha(...arguments)},this.clear=function(E=!0,O=!0,G=!0){let W=0;if(E){let B=!1;if(C!==null){let st=C.texture.format;B=st===da||st===fa||st===ua}if(B){let st=C.texture.type,ft=st===mn||st===bi||st===Ls||st===Us||st===ca||st===ha,Mt=wt.getClearColor(),vt=wt.getClearAlpha(),Dt=Mt.r,zt=Mt.g,It=Mt.b;ft?(g[0]=Dt,g[1]=zt,g[2]=It,g[3]=vt,P.clearBufferuiv(P.COLOR,0,g)):(v[0]=Dt,v[1]=zt,v[2]=It,v[3]=vt,P.clearBufferiv(P.COLOR,0,v))}else W|=P.COLOR_BUFFER_BIT}O&&(W|=P.DEPTH_BUFFER_BIT),G&&(W|=P.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),P.clear(W)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){e.removeEventListener("webglcontextlost",at,!1),e.removeEventListener("webglcontextrestored",_t,!1),e.removeEventListener("webglcontextcreationerror",nt,!1),wt.dispose(),Z.dispose(),Tt.dispose(),yt.dispose(),xe.dispose(),de.dispose(),H.dispose(),ut.dispose(),Gt.dispose(),$.dispose(),rt.dispose(),rt.removeEventListener("sessionstart",An),rt.removeEventListener("sessionend",Eh),Ii.stop()};function at(E){E.preventDefault(),console.log("THREE.WebGLRenderer: Context Lost."),S=!0}function _t(){console.log("THREE.WebGLRenderer: Context Restored."),S=!1;let E=jt.autoReset,O=bt.enabled,G=bt.autoUpdate,W=bt.needsUpdate,B=bt.type;U(),jt.autoReset=E,bt.enabled=O,bt.autoUpdate=G,bt.needsUpdate=W,bt.type=B}function nt(E){console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ",E.statusMessage)}function j(E){let O=E.target;O.removeEventListener("dispose",j),St(O)}function St(E){Vt(E),yt.remove(E)}function Vt(E){let O=yt.get(E).programs;O!==void 0&&(O.forEach(function(G){$.releaseProgram(G)}),E.isShaderMaterial&&$.releaseShaderCache(E))}this.renderBufferDirect=function(E,O,G,W,B,st){O===null&&(O=xt);let ft=B.isMesh&&B.matrixWorld.determinant()<0,Mt=tp(E,O,G,W,B);gt.setMaterial(W,ft);let vt=G.index,Dt=1;if(W.wireframe===!0){if(vt=w.getWireframeAttribute(G),vt===void 0)return;Dt=2}let zt=G.drawRange,It=G.attributes.position,Xt=zt.start*Dt,re=(zt.start+zt.count)*Dt;st!==null&&(Xt=Math.max(Xt,st.start*Dt),re=Math.min(re,(st.start+st.count)*Dt)),vt!==null?(Xt=Math.max(Xt,0),re=Math.min(re,vt.count)):It!=null&&(Xt=Math.max(Xt,0),re=Math.min(re,It.count));let ge=re-Xt;if(ge<0||ge===1/0)return;ut.setup(B,W,Mt,G,vt);let ue,ae=dt;if(vt!==null&&(ue=I.get(vt),ae=Ft,ae.setIndex(ue)),B.isMesh)W.wireframe===!0?(gt.setLineWidth(W.wireframeLinewidth*he()),ae.setMode(P.LINES)):ae.setMode(P.TRIANGLES);else if(B.isLine){let Lt=W.linewidth;Lt===void 0&&(Lt=1),gt.setLineWidth(Lt*he()),B.isLineSegments?ae.setMode(P.LINES):B.isLineLoop?ae.setMode(P.LINE_LOOP):ae.setMode(P.LINE_STRIP)}else B.isPoints?ae.setMode(P.POINTS):B.isSprite&&ae.setMode(P.TRIANGLES);if(B.isBatchedMesh)if(B._multiDrawInstances!==null)As("THREE.WebGLRenderer: renderMultiDrawInstances has been deprecated and will be removed in r184. Append to renderMultiDraw arguments and use indirection."),ae.renderMultiDrawInstances(B._multiDrawStarts,B._multiDrawCounts,B._multiDrawCount,B._multiDrawInstances);else if(Nt.get("WEBGL_multi_draw"))ae.renderMultiDraw(B._multiDrawStarts,B._multiDrawCounts,B._multiDrawCount);else{let Lt=B._multiDrawStarts,pe=B._multiDrawCounts,Kt=B._multiDrawCount,Qe=vt?I.get(vt).bytesPerElement:1,ss=yt.get(W).currentProgram.getUniforms();for(let tn=0;tn<Kt;tn++)ss.setValue(P,"_gl_DrawID",tn),ae.render(Lt[tn]/Qe,pe[tn])}else if(B.isInstancedMesh)ae.renderInstances(Xt,ge,B.count);else if(G.isInstancedBufferGeometry){let Lt=G._maxInstanceCount!==void 0?G._maxInstanceCount:1/0,pe=Math.min(G.instanceCount,Lt);ae.renderInstances(Xt,ge,pe)}else ae.render(Xt,ge)};function le(E,O,G){E.transparent===!0&&E.side===Ke&&E.forceSinglePass===!1?(E.side=Ge,E.needsUpdate=!0,Jr(E,O,G),E.side=$n,E.needsUpdate=!0,Jr(E,O,G),E.side=Ke):Jr(E,O,G)}this.compile=function(E,O,G=null){G===null&&(G=E),p=Tt.get(G),p.init(O),x.push(p),G.traverseVisible(function(B){B.isLight&&B.layers.test(O.layers)&&(p.pushLight(B),B.castShadow&&p.pushShadow(B))}),E!==G&&E.traverseVisible(function(B){B.isLight&&B.layers.test(O.layers)&&(p.pushLight(B),B.castShadow&&p.pushShadow(B))}),p.setupLights();let W=new Set;return E.traverse(function(B){if(!(B.isMesh||B.isPoints||B.isLine||B.isSprite))return;let st=B.material;if(st)if(Array.isArray(st))for(let ft=0;ft<st.length;ft++){let Mt=st[ft];le(Mt,G,B),W.add(Mt)}else le(st,G,B),W.add(st)}),p=x.pop(),W},this.compileAsync=function(E,O,G=null){let W=this.compile(E,O,G);return new Promise(B=>{function st(){if(W.forEach(function(ft){yt.get(ft).currentProgram.isReady()&&W.delete(ft)}),W.size===0){B(E);return}setTimeout(st,10)}Nt.get("KHR_parallel_shader_compile")!==null?st():setTimeout(st,10)})};let ee=null;function Hn(E){ee&&ee(E)}function An(){Ii.stop()}function Eh(){Ii.start()}let Ii=new qf;Ii.setAnimationLoop(Hn),typeof self<"u"&&Ii.setContext(self),this.setAnimationLoop=function(E){ee=E,rt.setAnimationLoop(E),E===null?Ii.stop():Ii.start()},rt.addEventListener("sessionstart",An),rt.addEventListener("sessionend",Eh),this.render=function(E,O){if(O!==void 0&&O.isCamera!==!0){console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(S===!0)return;if(E.matrixWorldAutoUpdate===!0&&E.updateMatrixWorld(),O.parent===null&&O.matrixWorldAutoUpdate===!0&&O.updateMatrixWorld(),rt.enabled===!0&&rt.isPresenting===!0&&(rt.cameraAutoUpdate===!0&&rt.updateCamera(O),O=rt.getCamera()),E.isScene===!0&&E.onBeforeRender(_,E,O,C),p=Tt.get(E,x.length),p.init(O),x.push(p),K.multiplyMatrices(O.projectionMatrix,O.matrixWorldInverse),kt.setFromProjectionMatrix(K,_n,O.reversedDepth),Y=this.localClippingEnabled,Ut=ot.init(this.clippingPlanes,Y),m=Z.get(E,y.length),m.init(),y.push(m),rt.enabled===!0&&rt.isPresenting===!0){let st=_.xr.getDepthSensingMesh();st!==null&&wl(st,O,-1/0,_.sortObjects)}wl(E,O,0,_.sortObjects),m.finish(),_.sortObjects===!0&&m.sort(J,tt),Ot=rt.enabled===!1||rt.isPresenting===!1||rt.hasDepthSensing()===!1,Ot&&wt.addToRenderList(m,E),this.info.render.frame++,Ut===!0&&ot.beginShadows();let G=p.state.shadowsArray;bt.render(G,E,O),Ut===!0&&ot.endShadows(),this.info.autoReset===!0&&this.info.reset();let W=m.opaque,B=m.transmissive;if(p.setupLights(),O.isArrayCamera){let st=O.cameras;if(B.length>0)for(let ft=0,Mt=st.length;ft<Mt;ft++){let vt=st[ft];Ch(W,B,E,vt)}Ot&&wt.render(E);for(let ft=0,Mt=st.length;ft<Mt;ft++){let vt=st[ft];Ah(m,E,vt,vt.viewport)}}else B.length>0&&Ch(W,B,E,O),Ot&&wt.render(E),Ah(m,E,O);C!==null&&A===0&&(Bt.updateMultisampleRenderTarget(C),Bt.updateRenderTargetMipmap(C)),E.isScene===!0&&E.onAfterRender(_,E,O),ut.resetDefaultState(),M=-1,b=null,x.pop(),x.length>0?(p=x[x.length-1],Ut===!0&&ot.setGlobalState(_.clippingPlanes,p.state.camera)):p=null,y.pop(),y.length>0?m=y[y.length-1]:m=null};function wl(E,O,G,W){if(E.visible===!1)return;if(E.layers.test(O.layers)){if(E.isGroup)G=E.renderOrder;else if(E.isLOD)E.autoUpdate===!0&&E.update(O);else if(E.isLight)p.pushLight(E),E.castShadow&&p.pushShadow(E);else if(E.isSprite){if(!E.frustumCulled||kt.intersectsSprite(E)){W&&Ct.setFromMatrixPosition(E.matrixWorld).applyMatrix4(K);let ft=H.update(E),Mt=E.material;Mt.visible&&m.push(E,ft,Mt,G,Ct.z,null)}}else if((E.isMesh||E.isLine||E.isPoints)&&(!E.frustumCulled||kt.intersectsObject(E))){let ft=H.update(E),Mt=E.material;if(W&&(E.boundingSphere!==void 0?(E.boundingSphere===null&&E.computeBoundingSphere(),Ct.copy(E.boundingSphere.center)):(ft.boundingSphere===null&&ft.computeBoundingSphere(),Ct.copy(ft.boundingSphere.center)),Ct.applyMatrix4(E.matrixWorld).applyMatrix4(K)),Array.isArray(Mt)){let vt=ft.groups;for(let Dt=0,zt=vt.length;Dt<zt;Dt++){let It=vt[Dt],Xt=Mt[It.materialIndex];Xt&&Xt.visible&&m.push(E,ft,Xt,G,Ct.z,It)}}else Mt.visible&&m.push(E,ft,Mt,G,Ct.z,null)}}let st=E.children;for(let ft=0,Mt=st.length;ft<Mt;ft++)wl(st[ft],O,G,W)}function Ah(E,O,G,W){let B=E.opaque,st=E.transmissive,ft=E.transparent;p.setupLightsView(G),Ut===!0&&ot.setGlobalState(_.clippingPlanes,G),W&&gt.viewport(R.copy(W)),B.length>0&&Zr(B,O,G),st.length>0&&Zr(st,O,G),ft.length>0&&Zr(ft,O,G),gt.buffers.depth.setTest(!0),gt.buffers.depth.setMask(!0),gt.buffers.color.setMask(!0),gt.setPolygonOffset(!1)}function Ch(E,O,G,W){if((G.isScene===!0?G.overrideMaterial:null)!==null)return;p.state.transmissionRenderTarget[W.id]===void 0&&(p.state.transmissionRenderTarget[W.id]=new Pn(1,1,{generateMipmaps:!0,type:Nt.has("EXT_color_buffer_half_float")||Nt.has("EXT_color_buffer_float")?Ds:mn,minFilter:Un,samples:4,stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:$t.workingColorSpace}));let st=p.state.transmissionRenderTarget[W.id],ft=W.viewport||R;st.setSize(ft.z*_.transmissionResolutionScale,ft.w*_.transmissionResolutionScale);let Mt=_.getRenderTarget(),vt=_.getActiveCubeFace(),Dt=_.getActiveMipmapLevel();_.setRenderTarget(st),_.getClearColor(z),F=_.getClearAlpha(),F<1&&_.setClearColor(16777215,.5),_.clear(),Ot&&wt.render(G);let zt=_.toneMapping;_.toneMapping=ti;let It=W.viewport;if(W.viewport!==void 0&&(W.viewport=void 0),p.setupLightsView(W),Ut===!0&&ot.setGlobalState(_.clippingPlanes,W),Zr(E,G,W),Bt.updateMultisampleRenderTarget(st),Bt.updateRenderTargetMipmap(st),Nt.has("WEBGL_multisampled_render_to_texture")===!1){let Xt=!1;for(let re=0,ge=O.length;re<ge;re++){let ue=O[re],ae=ue.object,Lt=ue.geometry,pe=ue.material,Kt=ue.group;if(pe.side===Ke&&ae.layers.test(W.layers)){let Qe=pe.side;pe.side=Ge,pe.needsUpdate=!0,Rh(ae,G,W,Lt,pe,Kt),pe.side=Qe,pe.needsUpdate=!0,Xt=!0}}Xt===!0&&(Bt.updateMultisampleRenderTarget(st),Bt.updateRenderTargetMipmap(st))}_.setRenderTarget(Mt,vt,Dt),_.setClearColor(z,F),It!==void 0&&(W.viewport=It),_.toneMapping=zt}function Zr(E,O,G){let W=O.isScene===!0?O.overrideMaterial:null;for(let B=0,st=E.length;B<st;B++){let ft=E[B],Mt=ft.object,vt=ft.geometry,Dt=ft.group,zt=ft.material;zt.allowOverride===!0&&W!==null&&(zt=W),Mt.layers.test(G.layers)&&Rh(Mt,O,G,vt,zt,Dt)}}function Rh(E,O,G,W,B,st){E.onBeforeRender(_,O,G,W,B,st),E.modelViewMatrix.multiplyMatrices(G.matrixWorldInverse,E.matrixWorld),E.normalMatrix.getNormalMatrix(E.modelViewMatrix),B.onBeforeRender(_,O,G,W,E,st),B.transparent===!0&&B.side===Ke&&B.forceSinglePass===!1?(B.side=Ge,B.needsUpdate=!0,_.renderBufferDirect(G,O,W,B,E,st),B.side=$n,B.needsUpdate=!0,_.renderBufferDirect(G,O,W,B,E,st),B.side=Ke):_.renderBufferDirect(G,O,W,B,E,st),E.onAfterRender(_,O,G,W,B,st)}function Jr(E,O,G){O.isScene!==!0&&(O=xt);let W=yt.get(E),B=p.state.lights,st=p.state.shadowsArray,ft=B.state.version,Mt=$.getParameters(E,B.state,st,O,G),vt=$.getProgramCacheKey(Mt),Dt=W.programs;W.environment=E.isMeshStandardMaterial?O.environment:null,W.fog=O.fog,W.envMap=(E.isMeshStandardMaterial?de:xe).get(E.envMap||W.environment),W.envMapRotation=W.environment!==null&&E.envMap===null?O.environmentRotation:E.envMapRotation,Dt===void 0&&(E.addEventListener("dispose",j),Dt=new Map,W.programs=Dt);let zt=Dt.get(vt);if(zt!==void 0){if(W.currentProgram===zt&&W.lightsStateVersion===ft)return Ph(E,Mt),zt}else Mt.uniforms=$.getUniforms(E),E.onBeforeCompile(Mt,_),zt=$.acquireProgram(Mt,vt),Dt.set(vt,zt),W.uniforms=Mt.uniforms;let It=W.uniforms;return(!E.isShaderMaterial&&!E.isRawShaderMaterial||E.clipping===!0)&&(It.clippingPlanes=ot.uniform),Ph(E,Mt),W.needsLights=np(E),W.lightsStateVersion=ft,W.needsLights&&(It.ambientLightColor.value=B.state.ambient,It.lightProbe.value=B.state.probe,It.directionalLights.value=B.state.directional,It.directionalLightShadows.value=B.state.directionalShadow,It.spotLights.value=B.state.spot,It.spotLightShadows.value=B.state.spotShadow,It.rectAreaLights.value=B.state.rectArea,It.ltc_1.value=B.state.rectAreaLTC1,It.ltc_2.value=B.state.rectAreaLTC2,It.pointLights.value=B.state.point,It.pointLightShadows.value=B.state.pointShadow,It.hemisphereLights.value=B.state.hemi,It.directionalShadowMap.value=B.state.directionalShadowMap,It.directionalShadowMatrix.value=B.state.directionalShadowMatrix,It.spotShadowMap.value=B.state.spotShadowMap,It.spotLightMatrix.value=B.state.spotLightMatrix,It.spotLightMap.value=B.state.spotLightMap,It.pointShadowMap.value=B.state.pointShadowMap,It.pointShadowMatrix.value=B.state.pointShadowMatrix),W.currentProgram=zt,W.uniformsList=null,zt}function Ih(E){if(E.uniformsList===null){let O=E.currentProgram.getUniforms();E.uniformsList=ks.seqWithValue(O.seq,E.uniforms)}return E.uniformsList}function Ph(E,O){let G=yt.get(E);G.outputColorSpace=O.outputColorSpace,G.batching=O.batching,G.batchingColor=O.batchingColor,G.instancing=O.instancing,G.instancingColor=O.instancingColor,G.instancingMorph=O.instancingMorph,G.skinning=O.skinning,G.morphTargets=O.morphTargets,G.morphNormals=O.morphNormals,G.morphColors=O.morphColors,G.morphTargetsCount=O.morphTargetsCount,G.numClippingPlanes=O.numClippingPlanes,G.numIntersection=O.numClipIntersection,G.vertexAlphas=O.vertexAlphas,G.vertexTangents=O.vertexTangents,G.toneMapping=O.toneMapping}function tp(E,O,G,W,B){O.isScene!==!0&&(O=xt),Bt.resetTextureUnits();let st=O.fog,ft=W.isMeshStandardMaterial?O.environment:null,Mt=C===null?_.outputColorSpace:C.isXRRenderTarget===!0?C.texture.colorSpace:Vi,vt=(W.isMeshStandardMaterial?de:xe).get(W.envMap||ft),Dt=W.vertexColors===!0&&!!G.attributes.color&&G.attributes.color.itemSize===4,zt=!!G.attributes.tangent&&(!!W.normalMap||W.anisotropy>0),It=!!G.morphAttributes.position,Xt=!!G.morphAttributes.normal,re=!!G.morphAttributes.color,ge=ti;W.toneMapped&&(C===null||C.isXRRenderTarget===!0)&&(ge=_.toneMapping);let ue=G.morphAttributes.position||G.morphAttributes.normal||G.morphAttributes.color,ae=ue!==void 0?ue.length:0,Lt=yt.get(W),pe=p.state.lights;if(Ut===!0&&(Y===!0||E!==b)){let Be=E===b&&W.id===M;ot.setState(W,E,Be)}let Kt=!1;W.version===Lt.__version?(Lt.needsLights&&Lt.lightsStateVersion!==pe.state.version||Lt.outputColorSpace!==Mt||B.isBatchedMesh&&Lt.batching===!1||!B.isBatchedMesh&&Lt.batching===!0||B.isBatchedMesh&&Lt.batchingColor===!0&&B.colorTexture===null||B.isBatchedMesh&&Lt.batchingColor===!1&&B.colorTexture!==null||B.isInstancedMesh&&Lt.instancing===!1||!B.isInstancedMesh&&Lt.instancing===!0||B.isSkinnedMesh&&Lt.skinning===!1||!B.isSkinnedMesh&&Lt.skinning===!0||B.isInstancedMesh&&Lt.instancingColor===!0&&B.instanceColor===null||B.isInstancedMesh&&Lt.instancingColor===!1&&B.instanceColor!==null||B.isInstancedMesh&&Lt.instancingMorph===!0&&B.morphTexture===null||B.isInstancedMesh&&Lt.instancingMorph===!1&&B.morphTexture!==null||Lt.envMap!==vt||W.fog===!0&&Lt.fog!==st||Lt.numClippingPlanes!==void 0&&(Lt.numClippingPlanes!==ot.numPlanes||Lt.numIntersection!==ot.numIntersection)||Lt.vertexAlphas!==Dt||Lt.vertexTangents!==zt||Lt.morphTargets!==It||Lt.morphNormals!==Xt||Lt.morphColors!==re||Lt.toneMapping!==ge||Lt.morphTargetsCount!==ae)&&(Kt=!0):(Kt=!0,Lt.__version=W.version);let Qe=Lt.currentProgram;Kt===!0&&(Qe=Jr(W,O,B));let ss=!1,tn=!1,$s=!1,me=Qe.getUniforms(),cn=Lt.uniforms;if(gt.useProgram(Qe.program)&&(ss=!0,tn=!0,$s=!0),W.id!==M&&(M=W.id,tn=!0),ss||b!==E){gt.buffers.depth.getReversed()&&E.reversedDepth!==!0&&(E._reversedDepth=!0,E.updateProjectionMatrix()),me.setValue(P,"projectionMatrix",E.projectionMatrix),me.setValue(P,"viewMatrix",E.matrixWorldInverse);let Ye=me.map.cameraPosition;Ye!==void 0&&Ye.setValue(P,pt.setFromMatrixPosition(E.matrixWorld)),Pt.logarithmicDepthBuffer&&me.setValue(P,"logDepthBufFC",2/(Math.log(E.far+1)/Math.LN2)),(W.isMeshPhongMaterial||W.isMeshToonMaterial||W.isMeshLambertMaterial||W.isMeshBasicMaterial||W.isMeshStandardMaterial||W.isShaderMaterial)&&me.setValue(P,"isOrthographic",E.isOrthographicCamera===!0),b!==E&&(b=E,tn=!0,$s=!0)}if(B.isSkinnedMesh){me.setOptional(P,B,"bindMatrix"),me.setOptional(P,B,"bindMatrixInverse");let Be=B.skeleton;Be&&(Be.boneTexture===null&&Be.computeBoneTexture(),me.setValue(P,"boneTexture",Be.boneTexture,Bt))}B.isBatchedMesh&&(me.setOptional(P,B,"batchingTexture"),me.setValue(P,"batchingTexture",B._matricesTexture,Bt),me.setOptional(P,B,"batchingIdTexture"),me.setValue(P,"batchingIdTexture",B._indirectTexture,Bt),me.setOptional(P,B,"batchingColorTexture"),B._colorsTexture!==null&&me.setValue(P,"batchingColorTexture",B._colorsTexture,Bt));let hn=G.morphAttributes;if((hn.position!==void 0||hn.normal!==void 0||hn.color!==void 0)&&it.update(B,G,Qe),(tn||Lt.receiveShadow!==B.receiveShadow)&&(Lt.receiveShadow=B.receiveShadow,me.setValue(P,"receiveShadow",B.receiveShadow)),W.isMeshGouraudMaterial&&W.envMap!==null&&(cn.envMap.value=vt,cn.flipEnvMap.value=vt.isCubeTexture&&vt.isRenderTargetTexture===!1?-1:1),W.isMeshStandardMaterial&&W.envMap===null&&O.environment!==null&&(cn.envMapIntensity.value=O.environmentIntensity),tn&&(me.setValue(P,"toneMappingExposure",_.toneMappingExposure),Lt.needsLights&&ep(cn,$s),st&&W.fog===!0&&Q.refreshFogUniforms(cn,st),Q.refreshMaterialUniforms(cn,W,N,q,p.state.transmissionRenderTarget[E.id]),ks.upload(P,Ih(Lt),cn,Bt)),W.isShaderMaterial&&W.uniformsNeedUpdate===!0&&(ks.upload(P,Ih(Lt),cn,Bt),W.uniformsNeedUpdate=!1),W.isSpriteMaterial&&me.setValue(P,"center",B.center),me.setValue(P,"modelViewMatrix",B.modelViewMatrix),me.setValue(P,"normalMatrix",B.normalMatrix),me.setValue(P,"modelMatrix",B.matrixWorld),W.isShaderMaterial||W.isRawShaderMaterial){let Be=W.uniformsGroups;for(let Ye=0,Tl=Be.length;Ye<Tl;Ye++){let Pi=Be[Ye];Gt.update(Pi,Qe),Gt.bind(Pi,Qe)}}return Qe}function ep(E,O){E.ambientLightColor.needsUpdate=O,E.lightProbe.needsUpdate=O,E.directionalLights.needsUpdate=O,E.directionalLightShadows.needsUpdate=O,E.pointLights.needsUpdate=O,E.pointLightShadows.needsUpdate=O,E.spotLights.needsUpdate=O,E.spotLightShadows.needsUpdate=O,E.rectAreaLights.needsUpdate=O,E.hemisphereLights.needsUpdate=O}function np(E){return E.isMeshLambertMaterial||E.isMeshToonMaterial||E.isMeshPhongMaterial||E.isMeshStandardMaterial||E.isShadowMaterial||E.isShaderMaterial&&E.lights===!0}this.getActiveCubeFace=function(){return T},this.getActiveMipmapLevel=function(){return A},this.getRenderTarget=function(){return C},this.setRenderTargetTextures=function(E,O,G){let W=yt.get(E);W.__autoAllocateDepthBuffer=E.resolveDepthBuffer===!1,W.__autoAllocateDepthBuffer===!1&&(W.__useRenderToTexture=!1),yt.get(E.texture).__webglTexture=O,yt.get(E.depthTexture).__webglTexture=W.__autoAllocateDepthBuffer?void 0:G,W.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(E,O){let G=yt.get(E);G.__webglFramebuffer=O,G.__useDefaultFramebuffer=O===void 0};let ip=P.createFramebuffer();this.setRenderTarget=function(E,O=0,G=0){C=E,T=O,A=G;let W=!0,B=null,st=!1,ft=!1;if(E){let vt=yt.get(E);if(vt.__useDefaultFramebuffer!==void 0)gt.bindFramebuffer(P.FRAMEBUFFER,null),W=!1;else if(vt.__webglFramebuffer===void 0)Bt.setupRenderTarget(E);else if(vt.__hasExternalTextures)Bt.rebindTextures(E,yt.get(E.texture).__webglTexture,yt.get(E.depthTexture).__webglTexture);else if(E.depthBuffer){let It=E.depthTexture;if(vt.__boundDepthTexture!==It){if(It!==null&&yt.has(It)&&(E.width!==It.image.width||E.height!==It.image.height))throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");Bt.setupDepthRenderbuffer(E)}}let Dt=E.texture;(Dt.isData3DTexture||Dt.isDataArrayTexture||Dt.isCompressedArrayTexture)&&(ft=!0);let zt=yt.get(E).__webglFramebuffer;E.isWebGLCubeRenderTarget?(Array.isArray(zt[O])?B=zt[O][G]:B=zt[O],st=!0):E.samples>0&&Bt.useMultisampledRTT(E)===!1?B=yt.get(E).__webglMultisampledFramebuffer:Array.isArray(zt)?B=zt[G]:B=zt,R.copy(E.viewport),L.copy(E.scissor),D=E.scissorTest}else R.copy(lt).multiplyScalar(N).floor(),L.copy(mt).multiplyScalar(N).floor(),D=Et;if(G!==0&&(B=ip),gt.bindFramebuffer(P.FRAMEBUFFER,B)&&W&&gt.drawBuffers(E,B),gt.viewport(R),gt.scissor(L),gt.setScissorTest(D),st){let vt=yt.get(E.texture);P.framebufferTexture2D(P.FRAMEBUFFER,P.COLOR_ATTACHMENT0,P.TEXTURE_CUBE_MAP_POSITIVE_X+O,vt.__webglTexture,G)}else if(ft){let vt=O;for(let Dt=0;Dt<E.textures.length;Dt++){let zt=yt.get(E.textures[Dt]);P.framebufferTextureLayer(P.FRAMEBUFFER,P.COLOR_ATTACHMENT0+Dt,zt.__webglTexture,G,vt)}}else if(E!==null&&G!==0){let vt=yt.get(E.texture);P.framebufferTexture2D(P.FRAMEBUFFER,P.COLOR_ATTACHMENT0,P.TEXTURE_2D,vt.__webglTexture,G)}M=-1},this.readRenderTargetPixels=function(E,O,G,W,B,st,ft,Mt=0){if(!(E&&E.isWebGLRenderTarget)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let vt=yt.get(E).__webglFramebuffer;if(E.isWebGLCubeRenderTarget&&ft!==void 0&&(vt=vt[ft]),vt){gt.bindFramebuffer(P.FRAMEBUFFER,vt);try{let Dt=E.textures[Mt],zt=Dt.format,It=Dt.type;if(!Pt.textureFormatReadable(zt)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(!Pt.textureTypeReadable(It)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}O>=0&&O<=E.width-W&&G>=0&&G<=E.height-B&&(E.textures.length>1&&P.readBuffer(P.COLOR_ATTACHMENT0+Mt),P.readPixels(O,G,W,B,At.convert(zt),At.convert(It),st))}finally{let Dt=C!==null?yt.get(C).__webglFramebuffer:null;gt.bindFramebuffer(P.FRAMEBUFFER,Dt)}}},this.readRenderTargetPixelsAsync=async function(E,O,G,W,B,st,ft,Mt=0){if(!(E&&E.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let vt=yt.get(E).__webglFramebuffer;if(E.isWebGLCubeRenderTarget&&ft!==void 0&&(vt=vt[ft]),vt)if(O>=0&&O<=E.width-W&&G>=0&&G<=E.height-B){gt.bindFramebuffer(P.FRAMEBUFFER,vt);let Dt=E.textures[Mt],zt=Dt.format,It=Dt.type;if(!Pt.textureFormatReadable(zt))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!Pt.textureTypeReadable(It))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let Xt=P.createBuffer();P.bindBuffer(P.PIXEL_PACK_BUFFER,Xt),P.bufferData(P.PIXEL_PACK_BUFFER,st.byteLength,P.STREAM_READ),E.textures.length>1&&P.readBuffer(P.COLOR_ATTACHMENT0+Mt),P.readPixels(O,G,W,B,At.convert(zt),At.convert(It),0);let re=C!==null?yt.get(C).__webglFramebuffer:null;gt.bindFramebuffer(P.FRAMEBUFFER,re);let ge=P.fenceSync(P.SYNC_GPU_COMMANDS_COMPLETE,0);return P.flush(),await yf(P,ge,4),P.bindBuffer(P.PIXEL_PACK_BUFFER,Xt),P.getBufferSubData(P.PIXEL_PACK_BUFFER,0,st),P.deleteBuffer(Xt),P.deleteSync(ge),st}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(E,O=null,G=0){let W=Math.pow(2,-G),B=Math.floor(E.image.width*W),st=Math.floor(E.image.height*W),ft=O!==null?O.x:0,Mt=O!==null?O.y:0;Bt.setTexture2D(E,0),P.copyTexSubImage2D(P.TEXTURE_2D,G,0,0,ft,Mt,B,st),gt.unbindTexture()};let sp=P.createFramebuffer(),rp=P.createFramebuffer();this.copyTextureToTexture=function(E,O,G=null,W=null,B=0,st=null){st===null&&(B!==0?(As("WebGLRenderer: copyTextureToTexture function signature has changed to support src and dst mipmap levels."),st=B,B=0):st=0);let ft,Mt,vt,Dt,zt,It,Xt,re,ge,ue=E.isCompressedTexture?E.mipmaps[st]:E.image;if(G!==null)ft=G.max.x-G.min.x,Mt=G.max.y-G.min.y,vt=G.isBox3?G.max.z-G.min.z:1,Dt=G.min.x,zt=G.min.y,It=G.isBox3?G.min.z:0;else{let hn=Math.pow(2,-B);ft=Math.floor(ue.width*hn),Mt=Math.floor(ue.height*hn),E.isDataArrayTexture?vt=ue.depth:E.isData3DTexture?vt=Math.floor(ue.depth*hn):vt=1,Dt=0,zt=0,It=0}W!==null?(Xt=W.x,re=W.y,ge=W.z):(Xt=0,re=0,ge=0);let ae=At.convert(O.format),Lt=At.convert(O.type),pe;O.isData3DTexture?(Bt.setTexture3D(O,0),pe=P.TEXTURE_3D):O.isDataArrayTexture||O.isCompressedArrayTexture?(Bt.setTexture2DArray(O,0),pe=P.TEXTURE_2D_ARRAY):(Bt.setTexture2D(O,0),pe=P.TEXTURE_2D),P.pixelStorei(P.UNPACK_FLIP_Y_WEBGL,O.flipY),P.pixelStorei(P.UNPACK_PREMULTIPLY_ALPHA_WEBGL,O.premultiplyAlpha),P.pixelStorei(P.UNPACK_ALIGNMENT,O.unpackAlignment);let Kt=P.getParameter(P.UNPACK_ROW_LENGTH),Qe=P.getParameter(P.UNPACK_IMAGE_HEIGHT),ss=P.getParameter(P.UNPACK_SKIP_PIXELS),tn=P.getParameter(P.UNPACK_SKIP_ROWS),$s=P.getParameter(P.UNPACK_SKIP_IMAGES);P.pixelStorei(P.UNPACK_ROW_LENGTH,ue.width),P.pixelStorei(P.UNPACK_IMAGE_HEIGHT,ue.height),P.pixelStorei(P.UNPACK_SKIP_PIXELS,Dt),P.pixelStorei(P.UNPACK_SKIP_ROWS,zt),P.pixelStorei(P.UNPACK_SKIP_IMAGES,It);let me=E.isDataArrayTexture||E.isData3DTexture,cn=O.isDataArrayTexture||O.isData3DTexture;if(E.isDepthTexture){let hn=yt.get(E),Be=yt.get(O),Ye=yt.get(hn.__renderTarget),Tl=yt.get(Be.__renderTarget);gt.bindFramebuffer(P.READ_FRAMEBUFFER,Ye.__webglFramebuffer),gt.bindFramebuffer(P.DRAW_FRAMEBUFFER,Tl.__webglFramebuffer);for(let Pi=0;Pi<vt;Pi++)me&&(P.framebufferTextureLayer(P.READ_FRAMEBUFFER,P.COLOR_ATTACHMENT0,yt.get(E).__webglTexture,B,It+Pi),P.framebufferTextureLayer(P.DRAW_FRAMEBUFFER,P.COLOR_ATTACHMENT0,yt.get(O).__webglTexture,st,ge+Pi)),P.blitFramebuffer(Dt,zt,ft,Mt,Xt,re,ft,Mt,P.DEPTH_BUFFER_BIT,P.NEAREST);gt.bindFramebuffer(P.READ_FRAMEBUFFER,null),gt.bindFramebuffer(P.DRAW_FRAMEBUFFER,null)}else if(B!==0||E.isRenderTargetTexture||yt.has(E)){let hn=yt.get(E),Be=yt.get(O);gt.bindFramebuffer(P.READ_FRAMEBUFFER,sp),gt.bindFramebuffer(P.DRAW_FRAMEBUFFER,rp);for(let Ye=0;Ye<vt;Ye++)me?P.framebufferTextureLayer(P.READ_FRAMEBUFFER,P.COLOR_ATTACHMENT0,hn.__webglTexture,B,It+Ye):P.framebufferTexture2D(P.READ_FRAMEBUFFER,P.COLOR_ATTACHMENT0,P.TEXTURE_2D,hn.__webglTexture,B),cn?P.framebufferTextureLayer(P.DRAW_FRAMEBUFFER,P.COLOR_ATTACHMENT0,Be.__webglTexture,st,ge+Ye):P.framebufferTexture2D(P.DRAW_FRAMEBUFFER,P.COLOR_ATTACHMENT0,P.TEXTURE_2D,Be.__webglTexture,st),B!==0?P.blitFramebuffer(Dt,zt,ft,Mt,Xt,re,ft,Mt,P.COLOR_BUFFER_BIT,P.NEAREST):cn?P.copyTexSubImage3D(pe,st,Xt,re,ge+Ye,Dt,zt,ft,Mt):P.copyTexSubImage2D(pe,st,Xt,re,Dt,zt,ft,Mt);gt.bindFramebuffer(P.READ_FRAMEBUFFER,null),gt.bindFramebuffer(P.DRAW_FRAMEBUFFER,null)}else cn?E.isDataTexture||E.isData3DTexture?P.texSubImage3D(pe,st,Xt,re,ge,ft,Mt,vt,ae,Lt,ue.data):O.isCompressedArrayTexture?P.compressedTexSubImage3D(pe,st,Xt,re,ge,ft,Mt,vt,ae,ue.data):P.texSubImage3D(pe,st,Xt,re,ge,ft,Mt,vt,ae,Lt,ue):E.isDataTexture?P.texSubImage2D(P.TEXTURE_2D,st,Xt,re,ft,Mt,ae,Lt,ue.data):E.isCompressedTexture?P.compressedTexSubImage2D(P.TEXTURE_2D,st,Xt,re,ue.width,ue.height,ae,ue.data):P.texSubImage2D(P.TEXTURE_2D,st,Xt,re,ft,Mt,ae,Lt,ue);P.pixelStorei(P.UNPACK_ROW_LENGTH,Kt),P.pixelStorei(P.UNPACK_IMAGE_HEIGHT,Qe),P.pixelStorei(P.UNPACK_SKIP_PIXELS,ss),P.pixelStorei(P.UNPACK_SKIP_ROWS,tn),P.pixelStorei(P.UNPACK_SKIP_IMAGES,$s),st===0&&O.generateMipmaps&&P.generateMipmap(pe),gt.unbindTexture()},this.initRenderTarget=function(E){yt.get(E).__webglFramebuffer===void 0&&Bt.setupRenderTarget(E)},this.initTexture=function(E){E.isCubeTexture?Bt.setTextureCube(E,0):E.isData3DTexture?Bt.setTexture3D(E,0):E.isDataArrayTexture||E.isCompressedArrayTexture?Bt.setTexture2DArray(E,0):Bt.setTexture2D(E,0),gt.unbindTexture()},this.resetState=function(){T=0,A=0,C=null,gt.reset(),ut.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return _n}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(t){this._outputColorSpace=t;let e=this.getContext();e.drawingBufferColorSpace=$t._getDrawingBufferColorSpace(t),e.unpackColorSpace=$t._getUnpackColorSpace()}};var Zc=[];for(let i=1;i<=16;i*=2){let n=function(s,r){let o=e(s,r),a=o+i,l=o+i*33,c=l+i;if(i===1||s&&r&&s+i!==32&&r+i!==32){t.push(o,a,l,l,a,c);return}let h=e(s+(i>>1),r+(i>>1));function u(f,d,g,v){if(!v){t.push(f,d,h);return}for(let m=0;m<i;m++,f+=g)t.push(f,f+g,h)}u(o,a,1,r===0),u(a,c,33,s+i===32),u(c,l,-1,r+i===32),u(l,o,-33,s===0)},t=[],e=(s,r)=>r*33+s;for(let s=0;s<32;s+=i)for(let r=0;r<32;r+=i)n(r,s);Zc.push(Uint16Array.from(t))}function Hv(i,t){let e=[...i.leaves].sort((n,s)=>s.step-n.step);for(let n of e){let s=n.step,r=n.size*.5;for(let o=0;o<4;o++){let a=o===0?-1:o===1?1:0,l=o===2?-1:o===3?1:0,c=i.tile(n.x+r+a*(r+.001),n.z+r+l*(r+.001));if(c.step<=s)continue;let h=o===1?32:0,u=o===3?32:0,f=a?33:1,d=(n.offset+h+u*33)*4,g=(n.x+h*s-c.x)/c.step,v=(n.z+u*s-c.z)/c.step,m=a?v:g,p=c.offset+(a?g:v*33);for(let y=0;y<=32;y++,m+=s/c.step,d+=4*f){let x=Math.floor(m),_=m-x,S=4*(p+x*f),T=4*(p+Math.ceil(m)*f);for(let A=0;A<4;A++)t[d+A]=Math.round((1-_)*t[S+A]+_*t[T+A])}}}}function Vs(i,t){let{leaves:e,dem:n}=i,s=new Float32Array(Cn*3),r=new Int8Array(Cn*4),o=[];for(let a of e){let l=-1e9,c=1e9,h=a.step;for(let f=0;f<=32;f++)for(let d=0;d<=32;d++){let g=a.offset+f*33+d,v=a.x+h*d,m=a.z+h*f,p=n[g];s[g*3]=v,s[g*3+1]=p,s[g*3+2]=-m,l=Math.max(l,p),c=Math.min(c,p);let y=d?n[g-1]:i.ground(v-h,-m),x=d<32?n[g+1]:i.ground(v+h,-m),_=f?n[g-33]:i.ground(v,h-m),S=f<32?n[g+33]:i.ground(v,-m-h),T=y-x,A=S-_,C=127/Math.sqrt(T*T+A*A+4*h*h);r[g*4]=Math.round(T*C),r[g*4+1]=Math.round(h*2*C),r[g*4+2]=Math.round(A*C),r[g*4+3]=Math.round(((t[g]>>3)/31*.75+.25)*(1-(t[g]&7)*.062)*127)}let u=a.size*.5;o.push({offset:a.offset,x:a.x+u,y:(l+c)*.5,z:-a.z-u,rx:u,ry:(l-c)*.5,rz:u,step:h})}return Hv(i,r),{xyz:s,attrs:r,patches:o}}function Za(i,t,e,n,s,r=12){let o=e*t.fx+n*t.fy+s*t.fz,a=e*t.rx+n*t.ry+s*t.rz,l=e*t.ux+n*t.uy+s*t.uz,c=Math.abs,h=t.hw,u=t.hh,f=i.rx,d=i.ry,g=i.rz;return o+c(t.fx)*f+c(t.fy)*d+c(t.fz)*g>=-r&&a+o*h+c(t.rx+h*t.fx)*f+c(t.ry+h*t.fy)*d+c(t.rz+h*t.fz)*g>=-r&&-a+o*h+c(t.rx-h*t.fx)*f+c(t.ry-h*t.fy)*d+c(t.rz-h*t.fz)*g>=-r&&l+o*u+c(t.ux+u*t.fx)*f+c(t.uy+u*t.fy)*d+c(t.uz+u*t.fz)*g>=-r&&-l+o*u+c(t.ux-u*t.fx)*f+c(t.uy-u*t.fy)*d+c(t.uz-u*t.fz)*g>=-r}function Hs(i,t,e,n){let s=Math.max(0,Math.abs(t)-i.rx),r=Math.max(0,Math.abs(e)-i.ry),o=Math.max(0,Math.abs(n)-i.rz);return Math.sqrt(s*s+r*r+o*o)}var Jc=Zc.map((i,t)=>{let e=t===4?1:4,n=Array.from({length:e*e},()=>[]),s=32/e;for(let a=0;a<i.length;a+=3){let l=i[a],c=i[a+1],h=i[a+2],u=Math.min(l%33,c%33,h%33),f=Math.floor(Math.min(l,c,h)/33),d=Math.floor(f/s)*e+Math.floor(u/s);n[d].push(l,c,h)}let r=new Uint16Array(i.length),o=[0];for(let a of n)r.set(a,o[o.length-1]),o.push(o[o.length-1]+a.length);return{layout:r,offsets:o}});function Gv(i,t){let e=new Float32Array(32);for(let n=0;n<4;n++)for(let s=0;s<4;s++){let r=1/0,o=-1/0,a=i.offset+8*(s+n*33);for(let c=0;c<=8;c++,a+=33)for(let h=0;h<=8;h++){let u=t[3*(a+h)+1];r=Math.min(r,u),o=Math.max(o,u)}let l=(s+n*4)*2;e[l]=r-i.y,e[l+1]=o-i.y}return e}function Wv(i,t){let{fx:e,fy:n,fz:s,rx:r,ry:o,rz:a,ux:l,uy:c,uz:h}=t,u=t.hw+.034*(1+t.hw*t.hw)+.036*t.hh+.018,f=t.hh+.034*(1+t.hh*t.hh)+.036*t.hw+.018;Fr(i,0,e,n,s),Fr(i,5,u*e+r,u*n+o,u*s+a),Fr(i,10,u*e-r,u*n-o,u*s-a),Fr(i,15,f*e+l,f*n+c,f*s+h),Fr(i,20,f*e-l,f*n-c,f*s-h)}function Fr(i,t,e,n,s){i[t]=e,i[t+1]=n,i[t+2]=s,i[t+3]=Math.abs(e)+Math.abs(s),i[t+4]=Math.abs(n),i[25+t/5]=5.5*Math.sqrt(e*e+n*n+s*s)+.25}function Xv(i,t,e,n,s,r,o){let a=0;for(let l=0;l<25;l+=5){let c=t*i[l]+e*i[l+1]+n*i[l+2]+o,h=s*i[l+3]+r*i[l+4];if(c<-h)return-1;c<h&&(a|=1<<l/5)}return a}function qv(i,t,e,n,s,r){let o=65535,a=e.rx*.25,l=e.boxes;for(let c=0;i;c++,i>>=1)if(i&1){let h=c*5,u=n*t[h]+s*t[h+1]+r*t[h+2]+a*t[h+3]+t[c+25],f=a*t[h],d=-a*t[h+2],g=t[h+1],v=u-3*(f+d);for(let m=0;m<16;m+=4,v+=2*d){let p=m*2+(g>0?1:0),y=0;v+l[p]*g<0&&(y=1),v+2*f+l[p+2]*g<0&&(y|=2),v+4*f+l[p+4]*g<0&&(y|=4),v+6*f+l[p+6]*g<0&&(y|=8),o&=~(y<<m)}}return o}function Yv(i){if(i.cache===i.key)return;let{layout:t,offsets:e}=Jc[i.key],n=i.ids=new Uint32Array(t.length);for(let s=0;s<t.length;s++)n[s]=t[s]+i.offset;if(i.cache=i.key,i.parts=e.length>2?new Array(16):null,i.parts)for(let s=0;s<16;s++)i.parts[s]=n.subarray(e[s],e[s+1])}function Zv(i,t){for(let e=0;e<25;e+=5){let n=i[e],s=i[e+1],r=i[e+2],o=n*t.fx+s*t.fy+r*t.fz,a=n*t.rx+s*t.ry+r*t.rz,l=n*t.ux+s*t.uy+r*t.uz;if(o<=t.hw*Math.abs(a)+t.hh*Math.abs(l))return!1}return!0}var Kf=[0,89,195,392,737],Jv=(i,t)=>i.d-t.d,Bs=class{constructor(t,e=null,{orderOnly:n=!1}={}){this.patches=t,this.order=[],this.used=0,this.keys=new Int8Array(t.length).fill(-1),this.indices=n?null:new Uint32Array(3*352*1024),this.planes=new Float64Array(30),this.crop=!!e,e&&(this.patches=t.map(s=>({offset:s.offset,x:s.x,y:s.y,z:s.z,rx:s.rx,ry:s.ry,rz:s.rz,step:s.step,v:s.v,boxes:Gv(s,e),cache:-1,ids:null,parts:null,d:0,key:-1,mask:0,next:0})))}refresh(t){let e=!1,{keys:n,patches:s,order:r,indices:o,planes:a}=this;if(this.cx!==void 0){let h=(t.x-this.cx)**2+(t.y-this.cy)**2+(t.z-this.cz)**2,u=t.fx*this.fx+t.fy*this.fy+t.fz*this.fz,f=t.ux*this.ux+t.uy*this.uy+t.uz*this.uz;if(h<28&&u>.9997&&f>.9997&&t.hw<=this.hw+.01&&t.hh<=this.hh+.01&&t.hw>=this.hw-.06&&t.hh>=this.hh-.06&&Zv(a,t))return!1}this.cx=t.x,this.cy=t.y,this.cz=t.z,this.fx=t.fx,this.fy=t.fy,this.fz=t.fz,this.ux=t.ux,this.uy=t.uy,this.uz=t.uz,this.hw=t.hw,this.hh=t.hh,Wv(a,t);let l=0;for(let h=0;h<s.length;h++){let u=s[h],f=u.x-t.x,d=u.y-t.y,g=u.z-t.z,v=Hs(u,f,d,g),m=-1,p=v<6665?Xv(a,f,d,g,u.rx,u.ry,17):-1;if(p>=0){let y=v/u.step;if(m=y<82?0:y<177?1:y<356?2:y<670?3:4,v>1200&&(m=Math.max(m,v>3700?3:v>2150?2:1)),n[h]>=0&&m===n[h]+1&&y<Kf[m]&&v<1340&&(m=n[h]),u.key=m,u.d=v,r[l++]=u,this.crop){let x=p&&m!==4?qv(p,a,u,f,d,g):65535;x&~u.mask&&(e=!0),u.next=x}}m<0&&u.cache>=0&&u.cache<4&&v>u.step*Kf[u.cache+1]+32&&(u.ids=null,u.parts=null,u.cache=-1),n[h]!==m&&(n[h]=m,e=!0)}if(r.length=l,!e)return!1;if(r.sort(Jv),!o){if(this.crop)for(let h of r)h.mask=h.next;return!0}let c=0;for(let h of r)if(this.crop){if(!h.next){h.mask=0;continue}if(h.mask=h.next,Yv(h),h.mask===65535)o.set(h.ids,c),c+=h.ids.length;else for(let u=h.mask;u;u&=u-1){let f=h.parts[31-Math.clz32(u&-u)];o.set(f,c),c+=f.length}}else{let u=Zc[h.key];if(c+u.length>o.length)throw Error("Terrain index capacity exceeded");for(let f=0;f<u.length;f++)o[c++]=h.offset+u[f]}return this.used=c,!0}};var ni=Math.PI*2,{abs:Gs,sin:We,cos:ii,pow:Ws,min:id,max:zn,PI:kr,sqrt:$v}=Math,sd=i=>id(1,zn(0,i)),jf=(i,t,e)=>i+e*(t-i),Qf=(i,t)=>Math.sign(i)*Ws(Gs(i),t),$c=([i,t,e])=>{let n=Math.hypot(i,t,e)||1;return[i/n,t/n,e/n]},td=([i,t,e],[n,s,r])=>[t*r-e*s,e*n-i*r,i*s-t*n,t*s-i*n],Kv=(i,t)=>[i[0]-t[0],i[1]-t[1],i[2]-t[2]],Le=0,Pe=1,on=2,an=3,Ki=4,Xs=5,zr=6,Nr=7,Ja=8,Kc=9,jv=10,ed=11,Qv=12,tx=13,Qc=14,ex=15,rd=16,jc=17,nx=18,nd=19,ix=20,sx=21,od=0,rx=1,ox=2,ax=3;function lx(i){let t=[],e=[],n=[],s=[],r=[],o=od;function a(f,d,g,v,m=!1){let p=t.length/3;for(let y=0;y<=d;y++){for(let x=0;x<=f;x++){let _=x/f,S=y/d,T=v(_,S,y);if(t.push(T[0],T[1],T[2]),e.push(T[3]??_,T[4]??S),n.push(g,o,T[5]??1),x<f&&y<d){let A=p+y*(f+1)+x,C=A+1,M=A+f+1,b=M+1;s.push(A,C,M,M,C,b)}}m&&r.push(p+y*(f+1),p+y*(f+1)+f)}}function l(f,d,g,v=16,m=1){i&&(v=zn(6,2*Math.round(.3*v))),a(v,g.length-1,f,(p,y,x)=>{let[_,S,T,A,C,M=1]=g[x],b=p*ni,R=S+A*Qf(We(b),m),L=T+C*Qf(ii(b),m);return[...d==="x"?[_,L,R]:d==="y"?[R,_,L]:[R,L,_],p,y,M]},!0)}function c(f,d,g,v,m,p,y,x=10,_=5){i&&(x=zn(6,x-4),_=zn(3,_-2)),a(x,_,f,(S,T)=>{let A=ni*S,C=(T-.5)*kr,M=zn(.001,ii(C));return[d+m*We(A)*M,g+p*ii(A)*M,v+y*We(C)]},!0)}function h(f,d,g,v=5){i&&(v=zn(4,v-2),d.length>7&&(d=d.filter((p,y)=>y%2===0||y===d.length-1)));let m=[];for(let p=0;p<d.length;p++){let y=$c(Kv(d[id(d.length-1,p+1)],d[zn(p-1,0)])),x=p===0?Gs(y[1])>.93?[1,0,0]:[0,1,0]:m[p-1][0],_=$c(td(y,x)),S=$c(td(_,y));m.push([S,_])}a(v,d.length-1,f,(p,y,x)=>{let[_,S]=m[x],T=d[x],A=ii(ni*p)*g,C=We(ni*p)*g;return[T[0]+_[0]*A+S[0]*C,T[1]+_[1]*A+S[1]*C,T[2]+_[2]*A+S[2]*C]},!0)}function u(){let f=new Te;f.setAttribute("position",new ce(t,3)),f.setAttribute("uv",new ce(e,2)),f.setAttribute("cut",new ce(n,3)),f.setIndex(s),f.computeVertexNormals();let d=f.attributes.normal.array;for(let g=0;g<r.length;g+=2){let v=r[g]*3,m=r[g+1]*3;for(let p=0;p<3;p++)d[v+p]=d[m+p]=(d[v+p]+d[m+p])*.5}return f.normalizeNormals(),f}return{lean:i,grid:a,loft:l,globe:c,tube:h,bake:u,region(f){o=f}}}function cx({lean:i,loft:t,globe:e,tube:n,grid:s,region:r}){r(od),t(Qc,"z",[[-.598,0,.093,.078,.062,.63],[-.561,0,.068,.169,.093],[-.523,0,.047,.226,.111],[-.45,0,.026,.25,.129],[-.378,0,.014,.221,.141],[-.295,0,.01,.193,.142],[-.15,0,-.002,.151,.121],[-.069,0,-.008,.152,.128],[.045,0,-.02,.18,.132],[.137,0,-.03,.192,.107],[.212,0,-.035,.128,.09,.65],[.234,0,-.03,.031,.018,.55]],20,.8),t(Le,"z",[[-.695,0,.152,.073,.093],[-.615,0,.124,.093,.116],[-.54,0,.092,.119,.11],[-.501,0,.066,.082,.081]]);for(let o of[-1,1]){let a=[[-.557,.138,.125],[-.576,.143,.074],[-.549,.148,-.023],[-.486,.151,-.093],[-.411,.152,-.117],[-.315,.145,-.107],[-.221,.129,-.09],[-.12,.114,-.102],[-.04,.113,-.116],[.079,.14,-.102]];s(i?1:5,a.length-1,jc,(l,c,h)=>{let[u,f,d]=a[h],g=(l-.5)*.058,v=h<3?1-h/3:0;return[o*(f+g),d+(h<3?.003:-.015)+g*.58,u-v*.01]}),i||n(Ki,a.map(([l,c,h])=>[o*(c+.029),h+(l<-.54?.017:.001),l-(l<-.54?.009:0)]),.005);for(let l of[-.38,-.029]){let c=l<-.1?.15:.113,h=l<-.1?-.137:-.135;t(on,"z",[[l-.029,o*c,h,.035,.004],[l-.022,o*c,h,.038,.012],[l+.022,o*c,h,.038,.012],[l+.029,o*c,h,.035,.005]],10,.4),i||t(Le,"z",[[l-.018,o*c,h-.013,.026,.002],[l+.018,o*c,h-.013,.026,.002]],8,.4),i||n(Nr,[[o*(c-.038),h-.015,l],[o*(c+.038),h-.015,l]],.005,6)}n(Pe,[[o*.14,.122,-.31],[o*.192,.061,-.265],[o*.182,-.042,-.235],[o*.14,-.099,-.205]],.02,6),n(nx,[[o*.163,.096,-.051],[o*.185,.042,.012],[o*.188,-.045,.048],[o*.136,-.097,.07]],.023,6),n(Nr,[[o*.202,.013,.032],[o*.19,.041,.001]],.007),n(o===1?Kc:zr,[[o*.117,-.124,-.275],[o*.1,-.138,-.243],[o*.065,-.153,-.239],[o*.065,-.161,-.277],[o*.102,-.147,-.291]],.011,7)}t(jc,"x",[[-.154,-.428,-.108,.026,.011],[-.097,-.428,-.123,.026,.011],[0,-.428,-.123,.026,.011],[.152,-.428,-.113,.026,.011]],8,.42),t(Nr,"x",[[-.038,-.428,-.125,.029,.014],[.023,-.428,-.125,.029,.014]],10,.45),t(Le,"x",[[-.027,-.428,-.132,.021,.012],[.014,-.428,-.132,.021,.012]],10,.45),n(nd,[[0,-.07,-.58],[0,-.107,-.48],[0,-.135,-.344],[0,-.138,-.237],[0,-.122,-.165],[0,-.151,.009],[0,-.132,.176]],.007),t(Le,"z",[[-.503,0,.12,.1,.034],[-.46,0,.128,.157,.058],[-.35,0,.115,.171,.064],[-.16,0,.099,.155,.061],[.047,0,.101,.163,.064],[.13,0,.094,.132,.05],[.153,0,.082,.026,.016]],18,.58),t(ex,"z",[[-.481,0,.15,.083,.024],[-.458,0,.173,.132,.034],[-.406,0,.178,.146,.044],[-.323,0,.171,.146,.045],[-.244,0,.166,.142,.04],[-.187,0,.159,.139,.037],[-.176,0,.155,.134,.033],[-.163,0,.157,.138,.037],[-.125,0,.165,.144,.043],[-.043,0,.166,.15,.046],[.056,0,.158,.148,.047],[.112,0,.149,.138,.04],[.135,0,.133,.104,.021],[.14,0,.12,.04,.009]],24,.49);for(let o of[-1,1]){let a=[[.092,.181,-.474],[.125,.204,-.43],[.132,.203,-.372],[.124,.195,-.265],[.111,.189,-.181],[.128,.197,-.115],[.137,.197,-.023],[.135,.188,.06],[.119,.176,.104],[.086,.154,.13]];n(Ki,a.map(([l,c,h])=>[o*l,c,h]),.008),i||n(nd,a.map(([l,c,h])=>[o*(l-.011),c+.008,h]),.003,4),t(Pe,"z",[[-.468,o*.136,.15,.02,.019],[-.408,o*.156,.164,.023,.029],[-.323,o*.158,.15,.023,.03],[-.18,o*.141,.131,.021,.029],[-.09,o*.16,.144,.021,.027],[.014,o*.161,.14,.02,.031],[.105,o*.144,.128,.02,.027],[.13,o*.125,.119,.007,.012]],10,.7),i||n(Nr,[[o*.149,.19,-.437],[o*.16,.197,-.377]],.006),n(Le,[[o*.143,.171,-.178],[o*.117,.189,-.167],[0,.198,-.16]],.007,5),n(Ki,[[o*.135,.184,.036],[o*.081,.204,.065],[0,.2,.097]],.008)}e(on,0,.206,.039,.027,.008,.024,12,5),e(Ja,0,.213,.039,.013,.006,.012,8,4),n(Kc,[[.137,.124,.093],[.168,.135,.124],[.168,.14,.171],[.14,.144,.174],[.124,.14,.122]],.012,6)}function hx({lean:i,grid:t,loft:e,globe:n,tube:s,region:r}){r(ax);let o=0,a=.207,l=-.736;e(jv,"y",[[-.16,.015,.003,.002],[-.154,.015,.066,.065],[-.143,.012,.101,.093],[-.122,.021,.122,.127],[-.087,.015,.14,.143],[-.024,.006,.148,.157],[.058,.008,.147,.157],[.099,.01,.131,.144],[.13,.014,.101,.125],[.151,.014,.064,.083],[.161,.016,.032,.044],[.163,.016,.002,.003]].map(([u,f,d,g])=>[a+u,o,l+f,d,g]),28,.88);let c=(u,f,d=0)=>{let g=(u-.5)*2.95,v=ii(g),m=We(g),p=.64+.36*v,y=(f-.5)*.18*p+.009+.006*v,x=1-.12*Ws(Gs(f-.45)*2,2);return[m*(.154+d)*x,a+y,l+.004-v*(.201+d)*x]};t(i?18:32,i?7:12,ed,(u,f)=>c(u,f));for(let u of[0,1]){let f=Array.from({length:29},(d,g)=>c(g/28,u,-.002));s(Le,f,.011,5),s(u===0?on:an,Array.from({length:29},(d,g)=>c(g/28,u,.009)),.004),s(Pe,Array.from({length:9},(d,g)=>c(u,g/8,0)),.015,6)}e(Ki,"y",[[-.159,-.072,.002,.004],[-.156,-.091,.058,.074],[-.142,-.097,.093,.083],[-.112,-.099,.107,.088],[-.089,-.084,.12,.099],[-.057,-.051,.121,.107]].map(([u,f,d,g])=>[a+u,o,l+f,d,g]),20,.72);for(let u of[-1,1]){if(s(Pe,[[u*.123,a-.049,l-.086],[u*.082,a-.071,l-.164],[u*.037,a-.089,l-.187],[0,a-.093,l-.186]],.005),s(Le,[[u*.021,a-.119,l-.186],[u*.059,a-.101,l-.174],[u*.099,a-.085,l-.141]],.008),s(an,[[u*.023,a-.131,l-.178],[u*.051,a-.121,l-.176]],.004,4),n(Pe,u*.139,a+.015,l-.004,.023,.052,.044,12),n(on,u*.157,a+.022,l-.011,.013,.034,.034,10),n(Le,u*.167,a+.022,l-.011,.007,.021,.021,10),i||n(Nr,u*.172,a+.022,l-.011,.004,.012,.012,8),s(Le,[[u*.071,a+.142,l-.04],[u*.083,a+.142,l+.015],[u*.088,a+.115,l+.086]],.007),i||s(on,[[u*.076,a+.144,l-.041],[u*.088,a+.144,l+.015],[u*.094,a+.117,l+.086]],.003),!i)for(let f=0;f<3;f++){let d=.126-f*.008,g=.07+f*.015;s(on,[[u*.052,a+d,l+g],[u*.033,a+d+.013,l+g],[u*.02,a+d+.014,l+g]],.004,5)}s(an,[[u*.109,a+.097,l-.059],[u*.137,a+.07,l+.001],[u*.108,a+.046,l+.132],[u*.076,a+.022,l+.15]],.006),s(Le,[[u*.1,a-.048,l+.132],[u*.06,a-.069,l+.144],[0,a-.074,l+.145]],.016),i||s(on,[[u*.066,a+.025,l+.15],[u*.057,a-.004,l+.154]],.007)}e(Le,"x",[[-.054,l+.152,a+.012,.011,.025],[0,l+.168,a+.01,.01,.02],[.054,l+.152,a+.012,.011,.025]],10,.48),s(Ja,[[-.04,a+.01,l+.164],[0,a+.011,l+.177],[.04,a+.01,l+.164]],.006),e(Pe,"y",[[a-.152,0,l-.175,.012,.004],[a-.144,0,l-.179,.017,.004],[a-.115,0,l-.186,.025,.006],[a-.112,0,l-.184,.001,.004]],10,.47),e(Le,"y",[[a+.153,0,l-.012,.044,.039],[a+.168,0,l-.012,.046,.041],[a+.174,0,l-.012,.039,.036],[a+.177,0,l-.012,.011,.01]],10,.5),e(on,"y",[[a+.167,0,l-.008,.023,.019],[a+.19,0,l-.008,.022,.017]],8,.38);let h=a+.218;e(Pe,"z",[[l-.041,0,h,.002,.002],[l-.04,0,h,.034,.025],[l-.037,0,h,.043,.031],[l-.006,0,h,.043,.031],[l-.001,0,h,.039,.027],[l+.001,0,h,.001,.001]],12,.39),n(Le,.013,h,l-.041,.022,.022,.013,8,4),n(ed,.013,h,l-.051,.015,.015,.006,8,4),i||n(Kc,-.026,h+.014,l-.04,.005,.005,.003,6,3),e(Le,"z",[[l-.001,0,h,.034,.02],[l+.003,0,h,.031,.016],[l+.005,0,h,.002,.003]],8,.39),s(Ja,[[-.022,h+.005,l+.005],[.011,h+.005,l+.005]],.003,4)}function ux(i,t){let{lean:e,grid:n,loft:s,tube:r,region:o}=i;o(rx);let a=[[.124,-.439,.038,.104,.091],[.213,-.463,.04,.119,.108],[.29,-.46,.053,.108,.101],[.369,-.449,.055,.095,.093],[.406,-.445,.054,.089,.084],[.459,-.432,.051,.088,.078],[.508,-.419,.042,.076,.07],[.555,-.401,.035,.072,.066],[.592,-.385,.035,.078,.074],[.682,-.349,.04,.08,.067],[.748,-.319,.045,.069,.059],[.81,-.299,.056,.054,.048],[.889,-.284,.058,.038,.038]],l=m=>m.map(([p,...y])=>[t*p,...y]);s(Qc,"x",l(a),16,.84);function c(m,p,y=12){s(m,"x",l(p),y,.83)}n(e?10:16,e?1:3,ix,(m,p)=>{let y=ni*m,x=p*.057,_=x*ii(y),S=x*We(y);return[t*(.351+_),.064+S,-.556+_*.18+.42*S*S/.085,.5+.5*p*ii(y),.5+.5*p*We(y)]},!0);let h=Array.from({length:23},(m,p)=>{let y=ni*p/22,x=.057*ii(y),_=.057*We(y);return[t*(.351+x),.064+_,-.556+x*.18+.42*_*_/.085]});e||r(an,h,.0035,5),c(Pe,[[.488,-.425,.044,.084,.08],[.533,-.407,.041,.081,.074],[.562,-.398,.043,.08,.073],[.6,-.38,.039,.082,.079]]);let u=[[.413,-.445,.058,.094,.088],[.46,-.432,.055,.093,.085],[.483,-.425,.051,.089,.083],[.486,-.425,.049,.088,.078],[.647,-.363,.047,.086,.073],[.702,-.34,.048,.085,.068]];c(an,u.slice(0,2),16),c(zr,u.slice(2,4),16),c(Xs,u.slice(4,6),16);let f=a.slice(4,11).map(([m,p,y,x])=>[t*m,y+.032,p-x*.992]);if(e||r(Pe,f,.005),r(an,f.map(([m,p,y])=>[m,p+.006,y+.001]),.003),!e)for(let m of[0,3,5]){let[p,y,x]=f[m];r(on,[[p-t*.003,y+.013,x-.002],[p+t*.007,y-.009,x-.009]],.007)}c(Le,[[.771,-.315,.049,.069,.055],[.805,-.305,.054,.063,.058],[.865,-.285,.056,.056,.053]],12),c(zr,[[.842,-.296,.053,.06,.057],[.861,-.287,.053,.058,.056]],14),t<0&&(s(on,"y",[[.077,-.798,-.32,.039,.044],[.121,-.798,-.32,.039,.044],[.128,-.798,-.32,.034,.04]],14),s(Le,"y",[[.128,-.798,-.32,.034,.04],[.132,-.798,-.32,.033,.035],[.133,-.798,-.32,.001,.001]],14),n(e?10:14,e?1:2,sx,(m,p)=>{let y=ni*m,x=p*ii(y),_=p*We(y);return[-.798+x*.032,.135,-.32+_*.032,.5+.5*x,.5+.5*_]},!0)),c(rd,[[.823,-.291,.058,.042,.04],[.875,-.283,.054,.056,.047],[.922,-.284,.055,.062,.044],[.964,-.281,.046,.058,.038],[.992,-.283,.042,.036,.022],[1.005,-.283,.041,.007,.005]]),r(Pe,[[t*.912,.059,-.326],[t*.944,.054,-.357],[t*.981,.043,-.346],[t*.98,.029,-.315]],.023,7);for(let m=0;m<4;m+=e?2:1){let p=-.32+.026*m,y=m===3?-.017:m===2?.003:.013;r(m===0?Ki:on,[[t*.902,.093,p],[t*.934,.091,p+.002],[t*(.971+y),.081,p+.002]],.012,6),r(Pe,[[t*(.965+y),.073,p],[t*(1.008+y),.062,p],[t*(1.009+y),.035,p],[t*(.981+y),.021,p]],.015,6)}let d=(m,p,y)=>{let x=.126+.82*m,_=-.49+.24*m*m,S=.598-.78*Ws(m,1.23),T=jf(_,S,p),A=We(kr*8*m),C=$v(zn(.002,A*A)),M=Ws(zn(1e-4,We(kr*Ws(p,.84))),.5),b=.065-.067*m+.054*m*m,R=-.139+.064*m+.084*m*m,L=(.073-.038*m)*M*(.72+.28*C),D=jf(b,R,p)+.036*M+y*(L+.009)+.002*We(ni*(m*6+p*.31))*p*p,z=(.69+.27*sd((x-.185-.17*p)*6))*(.85+.15*C);return[t*x,D,T,m,p,z]},g=e?32:48,v=e?8:12;for(let m of[1,-1])n(m===1?g:e?16:32,v,Qv,(p,y)=>d(p,y,m));for(let m of[0,1]){n(g,1,Pe,(y,x)=>d(y,m,x*2-1));let p=Array.from({length:g/2+1},(y,x)=>d(x*2/g,m,.88));r(m?Xs:Pe,p,m?.012:.011,5)}for(let m of[0,1])n(1,v,Xs,(p,y)=>d(m,y,p*2-1));r(an,Array.from({length:v+1},(m,p)=>d(1,p/v,1)),.009,5);for(let m=1;m<=(e?2:4);m++){let p=1-m*.041;r(m===1?zr:m===2?an:Pe,[d(p,.89,1),d(p,.97,1),d(p,1,1)],.007,4)}}function fx({lean:i,grid:t,loft:e,globe:n,tube:s,region:r}){r(ox);let o=l=>.135+.213*l;for(let l of[-1,1]){let c=[[.009,.088,-.024,.099,.122],[.09,.105,-.027,.103,.125],[.151,.116,-.032,.109,.124],[.25,.142,-.053,.096,.112],[.31,.158,-.07,.091,.097],[.434,.196,-.096,.076,.077],[.501,.22,-.104,.079,.074],[.553,.24,-.106,.078,.071],[.641,.269,-.101,.081,.078],[.74,.298,-.101,.072,.07],[.829,.321,-.108,.052,.053],[.892,.335,-.115,.042,.041]],h=f=>f.map(([d,g,...v])=>[d,l*g,...v]);e(Qc,"z",h(c),16,.85),e(Pe,"z",h([[.416,.19,-.096,.083,.082],[.502,.22,-.101,.085,.082],[.555,.24,-.102,.083,.077]]),16,.84),e(an,"z",h([[.563,.244,-.101,.084,.078],[.603,.257,-.1,.085,.081]]),16,.84),e(zr,"z",h([[.608,.258,-.1,.086,.081],[.622,.262,-.1,.085,.082]]),16,.84),e(jc,"z",h([[.27,.146,-.055,.102,.108],[.323,.162,-.072,.097,.101]]),16,.84);let u=c.slice(2).map(([f,d,g,v,m])=>[l*(d+v*.5),g+m*.901,f]);i||s(Xs,u,.008),s(an,u.map(([f,d,g])=>[f+l*.009,d-.004,g]),.004),e(Le,"z",h([[.738,.299,-.101,.075,.073],[.776,.311,-.104,.074,.07],[.819,.325,-.102,.066,.067],[.848,.337,-.094,.067,.079],[.875,.343,-.086,.067,.084],[.904,.35,-.089,.063,.08],[.956,.362,-.113,.058,.066],[1.019,.37,-.132,.057,.049],[1.057,.376,-.138,.047,.035],[1.074,.378,-.135,.007,.009]]),16,.76),e(rd,"z",h([[.777,.311,-.09,.067,.068],[.842,.337,-.04,.066,.046],[.893,.347,-.047,.068,.046],[.937,.36,-.073,.068,.039],[.977,.369,-.084,.065,.035],[1.042,.372,-.109,.06,.033],[1.062,.376,-.122,.049,.028],[1.073,.378,-.133,.011,.01]]),14,.72);for(let f=i?1:0;f<6;f+=i?3:1){let d=.855+f*.034,g=.003-f*.014,v=.34+f*.008;s(f===1||f===4?Ki:on,[[l*(v-.04),g-.008,d],[l*v,g,d+.017],[l*(v+.04),g-.008,d]],.009)}s(an,[[l*.374,-.089,.805],[l*.4,-.051,.86],[l*.416,-.073,.918],[l*.423,-.113,1.028],[l*.403,-.127,1.062]],.009),s(Ki,[[l*.377,-.093,.815],[l*.401,-.076,.866],[l*.414,-.099,.918],[l*.414,-.134,1.022]],.014),i||s(Pe,[[l*.274,-.081,.817],[l*.287,-.059,.857],[l*.301,-.089,.948],[l*.32,-.101,1.056]],.011),n(Pe,l*.389,-.099,.862,.025,.034,.038,8,5),n(Ja,l*.411,-.101,.865,.006,.014,.018,8,5),i||s(on,[[l*.285,-.033,.807],[l*.33,-.025,.797],[l*.388,-.042,.811]],.007),s(an,[[l*.272,-.029,.797],[l*.339,-.015,.789],[l*.386,-.041,.803]],.005)}let a=(l,c,h)=>{let u=.118+.858*c-.027*c*Gs(2*l-1),f=(l*2-1)*o(c),d=We(kr*6*l),g=Ws(zn(1e-4,We(kr*c)),.55),v=-.033-.108*c+.028*We(ni*c)+h*(.012+.064*g*(.79+.21*Gs(d)));return[f,v,u,l,c,(.9+.1*Gs(d))*(.55+.45*sd(c*3))]};for(let l of[1,-1])t(i?12:24,i?8:10,tx,(c,h)=>a(c,h,l));t(24,1,Pe,(l,c)=>a(l,1,c*2-1)),s(Xs,Array.from({length:25},(l,c)=>a(c/24,1,.77)),.013,5),s(an,Array.from({length:25},(l,c)=>a(c/24,.975,1)),.005,5);for(let l of[0,1])t(1,11,Xs,(c,h)=>a(l,h,c*2-1))}function ad(i=!1){let t=lx(i);cx(t),hx(t);for(let e of[-1,1])ux(t,e);return fx(t),t.bake()}var $a=`
attribute vec3 cut;
uniform vec4 pose;     // bank response, fold, flare, tension
uniform vec4 flutter;  // left wrist, right wrist, leg wing, neck
varying vec3 rest, eye, face;
varying vec4 textile;

void main(){
 vec3 p=position, n=normal;
 float side=sign(p.x), wing=abs(p.x);
 float bank=pose.x, tuck=pose.y, flare=pose.z;
 float after=smoothstep(-.11,.95,p.z);
 // A leg-wing spine and distributed knee flex. Both rear panels move with
 // the boots at the tail. The inseam holds its place under the rig.
 float lean=flutter.z+.045*flare-.02*tuck;
 float compression=.36*tuck-.06*flare;
 float calf=smoothstep(.34,1.08,p.z);
 // The inner seam distributes ankle twist smoothly across all six cells.
 float tailSlope=.038*bank/(.135+.213*clamp((p.z-.118)/.858,0.,1.));
 float twist=clamp(p.x*tailSlope,-.038*abs(bank),.038*abs(bank));
 if(cut.x==13.) n.x-=calf*n.y*tailSlope;
 p.x*=1.-compression*after;
 p.y+=after*(-.042+.068*tuck-.053*flare)+calf*(lean+twist);
 p.z-=tuck*calf*.041;
 n.z+=after*n.y*(.041-lean);
 if(cut.y==1.){
   // A fold sweeps the leading edge back, with the trailing edge anchored
   // to the hip. Tip travel follows an arc about the deltoid.
   float spread=smoothstep(.105,.944,wing);
   float free=clamp((wing-.116-.22*max(0.,p.z))*1.27,0.,1.);
   float bias=side*bank;
   float wind=side<0.?flutter.x:flutter.y;
   float fold=tuck*.52-flare*.132+bias*.047;
   float flex=free*(wind+.117*flare+tuck*.048-bias*.096);
   float trailing=smoothstep(-.37,.49,p.z);
   p.z+=free*free*fold*(1.-trailing*.9);
   p.x-=side*(.219*pow(tuck,1.4)-.031*flare+bias*.016)*free*(1.-trailing*.47);
   p.y+=flex-.062*spread+.048*spread*spread;
   n.x-=side*n.z*fold*free;
   n.x-=side*n.y*flex;
 }
 if(cut.y==3.){
   // Head checks the inside of the turn, independent of body roll.
   vec3 pivot=vec3(0.,.16,-.622);
   p-=pivot;
   float look=.44*bank;
   mat2 turn=mat2(cos(look),sin(look),-sin(look),cos(look));
   float up=-.095-.128*tuck+.098*flare+flutter.w;
   mat2 nod=mat2(cos(up),sin(up),-sin(up),cos(up));
   p.yz=nod*p.yz; n.yz=nod*n.yz;
   p.xz=turn*p.xz; n.xz=turn*n.xz;
   p+=pivot;
 }
 vec4 world=modelMatrix*vec4(p,1.);
 rest=position;
 eye=cameraPosition-world.xyz;
 face=mat3(modelMatrix)*n;
 textile=vec4(uv,cut.xz);
 gl_Position=projectionMatrix*viewMatrix*world;
}
`,ld=`
uniform vec3 dye, band, shadow, sky, sun;
uniform float livery;
uniform vec4 pose;
varying vec3 rest, eye, face;
varying vec4 textile;
const vec3 ink=vec3(.057,.074,.109);
const vec3 dark=vec3(.106,.142,.193);
const vec3 rubber=vec3(.031,.042,.061);
const vec3 metal=vec3(.477,.572,.648);
const vec3 cream=vec3(1.,.986,.951);
const vec3 signal=vec3(.964,.13,.025);

float banding(float d,float r){
 float t=max(.00012,.52*fwidth(d));
 return 1.-smoothstep(r-t,r+t,abs(d));
}
float cutAt(float d){
 float t=max(.00012,.55*fwidth(d));
 return smoothstep(-t,t,d);
}
#ifndef PILOT_LEAN
float noise(vec2 xy){
 vec3 r=fract(vec3(xy.xyx)*vec3(.1031,.11369,.13787));
 r+=dot(r,r.yzx+19.19);
 return fract((r.x+r.y)*r.z);
}
// Small-scale structure fades to the cloth's average value at a distance.
float weave(vec2 p, float pixels, float tight){
 float detail=1.-smoothstep(.002,.011,pixels);
 vec2 c=p*377.;
 float thread=noise(floor(c));
 vec2 w=abs(fract(c*.119)-.5);
 float grid=1.-smoothstep(.022,.094,min(w.x,w.y));
 return 1.+detail*((thread-.5)*.13-grid*.055)*tight;
}
vec3 visor(vec3 rd, float rim, vec2 uv){
 // Parabolic gold tint and bright silver/indigo at grazing incidence.
 float h=rd.y*.75+.122;
 float u=rd.x*.88+.16*rd.z;
 // Warm horizon and two ridges at different distances. A microfacet
 // on the inner lens picks out fractured snow on the backlit peaks.
 float brush=noise(floor(vec2(166.*u,147.*h)));
 float landscape=-.076+.122*sin(5.8*u)+.059*sin(14.*u)+.051*sin(22.5*u)+.018*sin(45.2*u)+.016*cos(112.*u);
 landscape+=.007*sin(174.*u)+.007*sin(263.*u)+.009*brush;
 float ridge=smoothstep(-.034,.007,h-landscape);
 float a=39.*u+17.*h;
 float spiral=4.8*u+2.2*h;
 float facets=pow(abs(sin(a+.34*sin(3.1*a))),9.);
 float peaks=smoothstep(-.485,.017,h-landscape);
 float crags=.34+.54*(.5+.5*sin(3.2*a+3.*sin(a)))+.24*brush;
 vec3 low=mix(vec3(.008,.013,.037),vec3(.028,.066,.108),smoothstep(-.64,-.02,h));
 low+=vec3(.42,.322,.219)*peaks*crags*(.43+.39*sin(a));
 low+=vec3(1.,.75,.335)*facets*peaks*abs(sin(13.7*u))*crags;
 low+=vec3(.22,.32,.35)*facets*peaks*(.4+.4*sin(1.25*a));
 low*=.28+.72*smoothstep(-.34,-.09,h+.098*sin(spiral)-.049*sin(a*.5));
 vec3 hi=mix(vec3(1.,.834,.59),vec3(1.,.485,.117),smoothstep(-.097,.135,h));
 hi=mix(hi,vec3(.019,.106,.229),smoothstep(.045,.322,h));
 hi+=vec3(.25,.294,.371)*smoothstep(.147,.71,h)*abs(sin(4.*u));
 hi+=vec3(.13,.082,.069)*pow(abs(sin(48.*h+1.3*sin(6.8*u)+2.*brush)),7.)*smoothstep(.13,1.012,abs(h+.038));
 vec3 c=mix(low,hi,ridge);
 c=mix(c,vec3(.26,.76,.94),rim*rim*.75);
 c+=vec3(.96,.69,.425)*pow(max(0.,dot(rd,sun)),18.);
 c+=vec3(.67,.69,.73)*banding(uv.x+.105*uv.y-.237,.009)*smoothstep(.08,.95,uv.y);
 c+=vec3(.51,.43,.39)*banding(uv.x+.105*uv.y-.275,.004)*smoothstep(.08,.95,uv.y);
 c+=vec3(.45,.26,.187)*banding(h-landscape-.014,.009);
 c+=vec3(.14,.32,.45)*banding(uv.y-.036,.008);
 vec2 center=(uv-vec2(.527,.58))*vec2(2.25,1.);
 float glint=length(center);
 c+=vec3(1.,.44,.081)*pow(max(0.,1.-glint),9.);
 c+=vec3(1.,.941,.79)*pow(max(0.,1.-glint),62.);
 c+=vec3(.38,.246,.116)*banding(center.y,.004)*max(0.,1.-glint*3.);
 return c;
}
#else
// At gameplay distance a low-cost reflection replaces the procedural ridge.
vec3 visor(vec3 rd,float rim,vec2 uv){
 float h=rd.y+.18-.104*sin(7.*rd.x)-.05*sin(18.*rd.x)-.032*sin(47.*rd.x);
 vec3 dusk=vec3(.018,.068,.123);
 vec3 glow=vec3(1.,.63,.23);
 vec3 c=mix(dusk,glow,smoothstep(-.08,.12,h));
 c=mix(c,dusk+.07,smoothstep(.1,.47,h));
 float glint=max(0.,1.-length(uv-vec2(.52,.58))*6.);
 return c+vec3(1.,.78,.57)*glint*glint+vec3(.16,.52,.72)*rim*rim;
}
#endif
void main(){
 vec3 N=normalize(face);
 vec3 V=normalize(eye);
 if(dot(N,V)<0.) N=-N;
 float rim=1.-clamp(dot(N,V),0.,1.);
 vec3 R=reflect(-V,N);
 float x=abs(rest.x), y=rest.y, z=rest.z;
 float code=textile.z;
 vec2 st=textile.xy;
 float u=st.x,v=st.y;
 float pixels=length(fwidth(rest));
 vec3 c=dark;
 vec2 pat=vec2(x+.27*y,z+.8*y);
 float sheen=.28;
 float tight=1.;
 float gloss=34.;
 float light=.0;
 float ao=textile.w;
 if(code<9.5){
   if(code<.5) { c=rubber; sheen=.145; }
   else if(code<1.5)c=dark;
   else if(code<2.5){ c=vec3(.188,.247,.323); sheen=.76; gloss=83.; }
   else if(code<3.5)c=cream;
   else if(code<4.5)c=dye;
   else if(code<5.5)c=shadow;
   else if(code<6.5)c=band;
   else if(code<7.5){ c=metal; sheen=1.; gloss=76.; }
   else if(code<8.5){ c=mix(band,vec3(.63,1.,1.),.64); light=.89; }
   else c=signal;
 }else if(code<10.5){
   // Painted hard-shell helmet with a double center stripe, exposed
   // carbon, seam below the vents and a safety band over the nape.
   sheen=.87;
   gloss=102.;
   tight=.14;
   float e=x+.011*(z+.731)+.022*(y-.209);
   c=mix(dye,shadow,.26*cutAt(.205-y));
   c=mix(c,cream,banding(e-.076,.012));
   c=mix(c,cream,banding(e-.099,.005));
   c=mix(c,ink,.78*banding(e-.11,.003));
   c=mix(c,dark,cutAt(.165-y));
   c=mix(c,ink,banding(x-.06,.0025));
   #ifndef PILOT_LEAN
   float nearVent=banding(x-.046,.018)*cutAt(.057-x+.3*(y-.326));
   float ventLine=y-.327+.218*(x-.046);
   c=mix(c,shadow,.62*banding(ventLine+.004,.01)*nearVent*cutAt(-z-.768));
   c=mix(c,ink,banding(ventLine,.007)*nearVent*cutAt(-z-.768));
   c=mix(c,cream,.67*banding(ventLine+.009,.0018)*nearVent*cutAt(-z-.768));
   #endif
   c=mix(c,band,banding(y-.162,.007));
 }else if(code<11.5){
   gl_FragColor=vec4(visor(R,rim,st),1.);
   return;
 }else if(code<12.5){
   // Cambered diagonal wing graphics. Each suit has a distinct leading
   // edge and swept fillet so it can be recognized even as a silhouette.

   float k;
   float shoulder=.032+.13*v;
   float arrow=v-.442+.327*u;

   if(livery<.5) k=u+.3*v-.06;
   else if(livery<1.5){ k=u+.41*v-.09; arrow=v-.6+.5*u; }
   else if(livery<2.5){ k=u+.2*v; arrow=v-.51+.5*u; }
   else if(livery<3.5){ k=u+.44*v-.12; arrow=v-.38+.21*u; }
   else if(livery<4.5){ k=u+.12*v+.06; arrow=v-.65+.465*u; }
   else { k=u+.24*v-.04;arrow=v-.28+.036*u; }
   c=mix(shadow,dye,.54+.46*(1.-smoothstep(.06,.92,v)));
   c=mix(c,shadow,.91*banding(arrow-.403,.147));
   c=mix(c,ink,cutAt(k-.89));
   c=mix(c,band,banding(k-.827,.051));
   #ifndef PILOT_LEAN
   c=mix(c,cream,banding(k-.735,.013));
   c=mix(c,dye,banding(k-.96,.019));
   #endif
   c=mix(c,dark,cutAt(k-1.006));
   c=mix(c,dye,cutAt(u-.962));
   // Inboard lightning feathers.
   c=mix(c,dark,cutAt(shoulder-u));
   float sweep=1.-smoothstep(.13,.61,u);
   c=mix(c,cream,banding(arrow-.258,.058*sweep)*cutAt(.563-u)*cutAt(u-.083));
   c=mix(c,band,banding(arrow-.363,.032*sweep)*cutAt(.412-u)*cutAt(u-.103));
   c=mix(c,dark,banding(v-.956,.022));
   c=mix(c,cream,banding(v-.918,.008));
   #ifndef PILOT_LEAN
   c=mix(c,band,banding(v-.994,.008));
   if(livery>2.5&&livery<3.5) c=mix(c,band,.51*pow(max(0.,1.-u),3.));
   #endif
   if(livery>4.5)c=mix(c,ink,banding(k-.579,.05));
   // Cell seams run all the way from leading edge to binding.
   float row=fract(u*8.);
   c*=1.-.12*banding(min(row,1.-row),.047);
   sheen=.34;
   #ifndef PILOT_LEAN
   c+=.06*banding(row-.09,.022);
   c*=.95+.05*sin(3.14159*row);
   c+=.051*banding(row-.922,.007);
   c*=1.-.105*(1.-smoothstep(.0,.24,v))*smoothstep(.12,.62,u);
   pat=vec2(u,v)*.73;
   #endif
 }else if(code<13.5){
   float q=abs(u-.5)*2.;
   float k=v+.22*q;
   c=mix(shadow,dye,.81);
   c=mix(c,dark,cutAt(.415-k));
   c=mix(c,band,banding(k-.51,.065));
   c=mix(c,cream,banding(k-.617,.023));
   c=mix(c,dark,cutAt(k-.94));
   c=mix(c,dye,banding(k-1.02,.024));
   c=mix(c,ink,banding(v-.954,.017));
   c*=.84+.16*abs(sin(u*18.84956));
   c*=.86+.14*smoothstep(.17,.56,v);
   pat=vec2(u*.45,v*.76);
 }else if(code<14.5){
   float shoulder=cutAt(-z-.095)*cutAt(x-.144);
   float side=cutAt(x-.09-.275*max(0.,z));
   c=mix(ink,dark,side);
   c=mix(c,dye,shoulder);
   #ifndef PILOT_LEAN
   c*=.98+.02*cos(96.*x+7.*cos(y*19.)+41.*z);
   c=mix(c,shadow,banding(x+.65*z-.009,.044)*shoulder);
   c=mix(c,dark,cutAt(x-.734)*cutAt(-z));
   c=mix(c,dye,cutAt(x-.77)*cutAt(-z));
   #endif
   c=mix(c,shadow,cutAt(z)*side*cutAt(.62-z));
   c=mix(c,dye,banding(x-.318*z-.131,.03)*cutAt(z));
   c=mix(c,ink,banding(z+.361,.064)*cutAt(x-.168)*cutAt(.315-x));
   c=mix(c,cream,banding(x-.184,.018)*cutAt(-z-.056)*cutAt(.279-x));
   #ifndef PILOT_LEAN
   c*=1.-.18*(1.-smoothstep(.005,.052,abs(x-.417)));
   c*=1.-.21*(1.-smoothstep(.002,.044,abs(x-.687)));
   float armPanel=cutAt(-.23-z)*cutAt(x-.171)*cutAt(.854-x);
   float armD=y-.019+.043*sin(8.*x);
   float armEdge=cutAt(.00-armD+.067*(x-.4));
   c=mix(c,dark,armPanel*armEdge);
   c=mix(c,band,armPanel*banding(armD-.067*(x-.4)-.008,.003));
   float wrinkle=sin(x*167.-y*24.+12.*z+1.5*sin(33.*x+11.*z));
   float elbow=1.-smoothstep(.008,.102,abs(x-.611));
   c*=1.+.061*wrinkle*elbow;
   // Small dart stitching on both sides of the thigh.
   c*=1.-.3*banding(x-.29*z-.076,.004);
   #endif
   if(y<0.) ao*=.87;
 }else if(code<15.5){
   // Molded rig. The trademark pair of white birds points forward.
   float d=z+.353-.536*x;
   c=mix(dark,ink,cutAt(x-.114));
   c=mix(c,band,banding(x-.104,.006));

   float field=cutAt(y-.175)*cutAt(.109-x);
   c=mix(c,cream,field*banding(d,.028-.135*x));
   c=mix(c,cream,field*banding(d-.072,.024-.12*x)*cutAt(.094-x));
   #ifndef PILOT_LEAN
   c=mix(c,dye,field*banding(d-.129,.009)*cutAt(.044-x));
   #endif
   c=mix(c,shadow,banding(z+.073-.284*x,.053)*field);
   c=mix(c,dye,banding(z+.111-.284*x,.012)*field);
   c=mix(c,cream,banding(z+.065-.284*x,.013)*field*cutAt(.064-x));
   c*=.91+.09*smoothstep(.0,.04,abs(z+.17));
   c*=.75+.25*smoothstep(-.46,-.358,z);
   sheen=.46;
 }else if(code<16.5){
   c=ink;
   c=mix(c,metal*.68,banding(v-.04,.063));
 }else if(code<18.5){
   c=mix(dark,rubber,step(.5,fract(7.*u)));
   c=mix(c,metal*.56,banding(v-.131,.006));
   sheen=.17;
  }else if(code<19.5){
   c=mix(ink,metal,.53);
   sheen=.79;
 }else if(code<20.5){
   // Embroidered sleeve patch.
   float e=abs(u-.5);
   float d=v-.49+e*.55;
   c=ink;
   c=mix(c,cream,banding(d,.086)*cutAt(.387-e));
   c=mix(c,band,banding(d-.207,.069)*cutAt(.261-e));
   c=mix(c,dye,banding(length(st-.5)-.427,.024));
 }else{
   vec2 p=st-.5;
   float d=length(p);
   c=ink;
   c=mix(c,cream,banding(d-.434,.028));
   c=mix(c,cream,banding(sin(15.*atan(p.y,p.x)),.14)*cutAt(d-.34));
   c=mix(c,signal,banding(p.y-.63*p.x,.032)*cutAt(p.x+.041));
   c=mix(c,band,banding(d,.106));
   sheen=.28;
 }
 float lambert=max(0.,dot(N,sun));
 float grad=clamp(.5+.5*N.y,0.,1.);
 vec3 ambient=mix(vec3(.57,.55,.594),.77+.26*sky,grad);
 vec3 radiance=ambient+.325*lambert*vec3(1.,.879,.77);
 float hot=max(.0,dot(R,sun));
 #ifdef PILOT_LEAN
 float h2=hot*hot, h4=h2*h2, h8=h4*h4;
 vec3 lit=c*radiance;
 lit+=sky*rim*rim*(.081+.33*sheen);
 lit+=vec3(1.,.872,.655)*(.22*h4+.81*h8*h8*h8)*sheen;
 #else
 float spec=pow(hot,gloss)*.89+.3*pow(hot,6.);
 vec3 reflected=mix(vec3(.19,.144,.16),sky,smoothstep(-.16,.08,R.y));
 vec3 fresnel=mix(vec3(.07,.09,.114),vec3(.42,.68,.88),pow(rim,2.95));
 vec3 coat=reflected*fresnel;
 coat+=vec3(1.,.872,.655)*spec;
 vec3 lit=weave(pat,pixels,tight)*c*radiance;
 lit+=coat*sheen+.098*pow(rim,2.2)*sky;
 #endif
 lit*=ao;
 lit-=.138*max(vec3(0.),lit-.954);
 lit=mix(lit,c*1.2,light);
 gl_FragColor=vec4(lit,1.);
}
`;var dx=[16135181,2210161,1537751,15481038,10815314,8494275],Ka=i=>new Jt(i).convertLinearToSRGB(),px=[{users:0},{users:0}],ja=class{constructor(t=0,e=!1){Ze[t]||(t=0),this.group=new Mn;let n=Ze[t];this.uniforms={dye:{value:Ka(n.color)},band:{value:Ka(n.accent)},shadow:{value:Ka(dx[t])},sky:{value:Ka(9554687)},sun:{value:new V(-.58,.68,-.38).normalize()},livery:{value:t},pose:{value:new Zt},flutter:{value:new Zt}},this.material=new ye({name:"Pilot \xB7 Ripstop",side:Ke,defines:e?{PILOT_LEAN:1}:{},uniforms:this.uniforms,vertexShader:$a,fragmentShader:ld,toneMapped:!1});let s=this.detail=px[e?1:0];s.users||(s.geometry=ad(e)),s.users++,this.mesh=new ve(s.geometry,this.material),this.mesh.name="Wing \xB7 "+n.name,this.group.add(this.mesh)}light(t,e){this.uniforms.sun.value.fromArray(t).normalize(),this.uniforms.sky.value.setHex(e).convertLinearToSRGB()}update(t,e,n=!0){let s=n?e:0,r=Math.min(1,Math.max(-1,(t.bank||0)*1.3)),o=t.tuck||0,a=t.flare||0,l=Math.min(1,(t.v||0)/88),c=n?(1+l)*.006:0;this.uniforms.pose.value.set(r,o,a,0),this.uniforms.flutter.value.set(os(c,-1,s),os(c,1,s),c*Math.sin(s*10.3),.016*Math.sin(s*3.83))}dispose(){this.mesh&&(this.group.remove(this.mesh),this.material.dispose(),this.mesh=null,--this.detail.users===0&&(this.detail.geometry.dispose(),this.detail.geometry=null))}};function cd(i){let t=i.clone(),{position:e,cut:n}=t.attributes,s=new Uint8Array(n.count),r=0,o=0;for(let g=0;g<s.length;g++){let v=n.getY(g),m=v===1?Math.sign(e.getX(g)):v===2?2:0;m!==r&&(o=0),v===1&&n.getX(g)===12&&(o=1),v===2&&n.getX(g)===13&&(o=2),s[g]=o,r=m}t.setAttribute("panel",new Se(s,1));let a=t.index.array,l=[1,2,0,3],c=[0,0,0,0];for(let g of a)c[n.getY(g)]++;let h=c[1],u=a.length-c[3],f=0;for(let g of l){let v=f;f+=c[g],c[g]=v}let d=new a.constructor(a.length);for(let g of a)d[c[n.getY(g)]++]=g;return a.set(d),t.boundingSphere=new Ln(new V,1.38),{geometry:t,arms:h,suit:u,full:a.length}}var mx=`
attribute float panel;
uniform vec4 stance;     // upright / risers / seated / preload
uniform vec4 stepCycle;  // jump / landing / impact / breath
uniform vec4 helmet;     // first-person / dynamic pressure / aspect / clock
uniform vec2 reach;      // arm sweep / extraction handle
mat2 turn2(float a){
 float c=cos(a), s=sin(a);
 return mat2(c,s,-s,c);
}
// x projects right, y to the pilot's back and z down the body.
mat3 armBasis(float alpha,float beta) {
 float c=cos(alpha),s=sin(alpha),x=cos(beta),y=sin(beta);
 return mat3(c*x,-y,s*x, c*y,x,s*y, -s,0.,c);
}
vec3 warpSleeve(vec3 a,float side,mat3 upper,mat3 fore,inout vec3 n){
 const vec3 pivot=vec3(.225,.044,-.455);
 float d=abs(a.x)-pivot.x;
 float elbow=smoothstep(.257,.401,d);
 float z=a.z+.455-.181*d-.226*max(0.,d-.33);
 vec3 q=vec3(0.,a.y-.044,z);
 vec3 wrist=upper[0]*min(d,.33)+fore[0]*max(0.,d-.33);
 vec3 v=mix(upper*q,fore*q,elbow);
 n.x*=side;
 n=mix(upper*n,fore*n,elbow);
 n.x*=side;
 return pivot+wrist+v;
}
vec3 upright(vec3 a, inout vec3 normal0, float side){
 float flap=stepCycle.x, landing=stepCycle.y;
 float held=stance.y, seat=stance.z;
 float swing=pose.x*side;
 float chest=stance.w;
 float pulse=stepCycle.w;
 float brake=.5*pose.z+max(.0,swing)*.6;
 vec3 p=a,n=normal0;
 p.x=abs(p.x);
 if(cut.y==1.){
   // Raise both elbows to the brake lines as the harness catches.
   float upper=mix(1.37-.76*flap,.22+brake*.96,held);
   float fore=mix(1.56-.71*flap,-1.91+brake*.23,held);
   mat3 top=armBasis(upper,mix(-.04-.25*flap,.50,held));
   mat3 end=armBasis(fore,mix(.35+.08*side-.14*flap,.11+.42*brake,held));
   vec3 sleeve=warpSleeve(a,side,top,end,n);
   if(panel<.5)p=sleeve;
   else {
     // Gather the sleeves under the armpits. The unzipped panels hang
     // from the harness when the pilot is operating the toggles.
     float u=clamp((p.x-.126)/.82,0.,1.);
     float front=-.49+.24*u*u;
     float aft=.598-.78*pow(u,1.23);
     float v=clamp((a.z-front)/max(.03,aft-front),0.,1.);
     float pleat=sin(u*25.133+v*1.8);
     vec3 leading=vec3(.172+.165*u,.042+.035*pleat,-.452+.655*u);
     vec3 hem=vec3(.139+.191*u,-.013+.032*pleat,.551-.277*u);
     p=mix(leading,hem,v);
     p.y+=.036*pleat*sin(3.14159*v)+.13*a.y;
     p.x+=.16*flap*u;
     p.z-=.18*flap*u;
     p.x+=held*(.046*sin(u*3.14159)-.112*u);
     p.z-=held*.065;
     n=vec3(pleat*side,.66,.32-pleat*.46);
   }
 } else if(cut.y==2.){
   // The folded tail follows the inner leg seams. Knees articulate
   // independently from hips, with feet angled forward for touchdown.
   float v=clamp((a.z-.118)/.858,0.,1.);
   float hip=smoothstep(.045,.182,a.z);
   float knee=smoothstep(.401,.565,a.z);
   float ankle=smoothstep(.73,.868,a.z);
   float count=flap*side;
   float contact=landing*8.;
   float tight=clamp(abs(a.x)/(.135+.213*v),0.,1.);
   float s=panel>1.5?tight:1.;
   float calf=max(0.,a.z-.502);
   float center=.112+.282*(a.z-.13);
   float xNew=.115+.05*v-.027*seat+.051*count;
   if(panel>1.5){
     p.x*=xNew/(.135+.213*v);
     p.z-=.068*ankle;
     p.y=p.y*.53+.032*sin(uv.x*25.13+uv.y*1.1);
   }else p.x+=hip*(xNew-center);
   float a1=1.08*seat+.27*contact+.09+.16*count;
   float a2=-.39*seat-.48*contact-.19-.19*count;
   float stride=.57*landing*side;
   p.y+=.061*hip+.034*v+stride;
   float d=max(0.,p.z-.092);
   p.y-=min(d,.41)*sin(a1)+calf*sin(a2);
   p.z-=min(d,.41)*(1.-cos(a1))+calf*(1.-cos(a2));
   p.z+=.035*hip-.065*v;
   if(panel<1.5 && ankle>0.){
     // Dorsiflex the shoe, rotating its segmented sole onto the rock.
     vec2 offset=vec2(a.y+.092,a.z-.851);
     vec2 shoe=turn2(.99-.39*flap)*offset;
     p.yz+=ankle*(shoe-offset);
     p.z+=(.057-.073*contact*(1.-contact))*ankle;
   }
   p.y+=.061*side*s*hip*(1.-seat);
   n.yz=turn2(mix(a1,a2,knee)+ankle*.95)*n.yz;
 } else if(cut.y==3.){
   // Keep the visor level instead of turning the pilot's gaze skyward.
   float look=-.19-.14*flap-.064*held;
   mat2 uprightHead=turn2(-1.5707963+look);
   p.yz=uprightHead*(p.yz-vec2(.207,-.736))+vec2(-.015,-.718);
   n.yz=uprightHead*n.yz;
   p.x*=side;
   mat2 turn=turn2(.32*pose.x+.075*sin(helmet.w*.81));
   p.xy=turn*p.xy;
   n.xy=turn*n.xy;
   p.x*=side;
 } else {
   float neck=smoothstep(.48,.67,-p.z);
   p.y-=neck*.141;
   if(a.y>.125)p.y-=(a.y-.125)*.32*held;
 }
 p.x*=side;
 if(cut.y!=2.){
   float bend=smoothstep(.1,.45,-a.z);
   p.yz=turn2(-chest)*(p.yz-vec2(0.,.08))+vec2(0.,.08);
   p.y+=pulse*bend;
   n.yz=turn2(-chest)*n.yz;
 }
 normal0=n;
 return p;
}
`,gx=`
 float hand=position.x<0.?-1.:1.;
 if(cut.y==1. && hand>0. && reach.y>0.){
   // Sweep the right arm to the deployment pouch, then throw the pilot
   // chute clear. The leading edge follows the forearm at the shoulder.
   mat3 top=armBasis(.94,-.31);
   mat3 fore=armBasis(2.14,.064);
   vec3 m=n;
   vec3 pouch=warpSleeve(position,hand,top,fore,m);
   if(panel>.5) {
     float u=clamp((wing-.126)/.82,0.,1.);
     float v=clamp((position.z+.49-.24*u*u)/max(.03,1.088-.78*pow(u,1.23)-.24*u*u),0.,1.);
     pouch=mix(pouch,vec3(.138+.107*u,.058,.519-.368*u),v);
   }
   p=mix(p,pouch,reach.y);
   n=mix(n,m,reach.y);
 }
 if(helmet.x>.5 && cut.y==1. && reach.x>0. && stance.x<1.){
   // A half-stroke brings a wrist into the extreme edge of the visor.
   // The geometry follows the same shoulder and elbow as the outer view.
   float w=clamp((helmet.z-.46)/1.26,0.,1.);
   float sweep=clamp(reach.x+.069*hand*bank,0.,1.);
   mat3 shoulder=armBasis(-1.12+.27*w,.28-.097*pose.y);
   mat3 wrist=armBasis(-1.824+.44*w,.434-.101*w-.16*pose.y);
   vec3 m=n;
   vec3 ahead=warpSleeve(position,hand,shoulder,wrist,m);
   if(panel>.5){
     float u=clamp((wing-.126)/.82,0.,1.);
     float v=clamp((position.z+.49-.24*u*u)/max(.03,1.088-.78*pow(u,1.23)-.24*u*u),0.,1.);
     vec3 edge=warpSleeve(vec3(position.x,.044,-.46+.19*u*u),hand,shoulder,wrist,m);
     ahead=mix(edge,vec3(.22+.16*u,-.09,-.09-.81*u),v);
   }
   ahead.x*=hand;
   p=mix(p,ahead,sweep);
   n=mix(n,m,sweep);
 }
 // At low pressure the free ribs scallop and the shoulders breathe.
 if(panel>.5 && stance.x<.999){
   float r=(1.-helmet.y)*.004+.003;
   float wave=sin(17.3*position.x+8.6*position.z+helmet.w*9.17);
   float free=panel>1.5?smoothstep(.45,1.,position.z):uv.y;
   p.y+=wave*r*free;
 }
 if(stance.x>.0){
   vec3 m=normal;
   vec3 base=upright(position,m,hand);
   p=mix(p,base,stance.x);
   n=mix(n,m,stance.x);
 }
 if(stepCycle.z>0.){
   float rest=stepCycle.z;
   // After an impact the two now unpressurized panels settle differently.
   if(cut.y==1.){
     float fold=smoothstep(.16,.95,wing);
     p.x*=1.-rest*fold*(.17+.08*hand);
     p.z+=rest*fold*(.37+.18*hand);
     p.y+=rest*fold*(.086*hand-.035);
   }
   if(cut.y==2.){
     float knee=smoothstep(.37,.99,p.z);
     p.x*=1.-.36*knee*rest;
     p.y+=.095*rest*knee;
   }
 }
 vec4 world=modelMatrix*vec4(p,1.);
`,hd=$a.replace("void main(){",mx+"void main(){").replace("vec4 world=modelMatrix*vec4(p,1.);",gx);function vx(i){let t=[],e=[],n=[],s=(h,u,f,d,g=0,v=0,m=0)=>{t.push(h,u,f),e.push(d,g,v,m)},r=(h,u,f)=>{let d=t.length/3;for(let g=0;g<=u;g++)for(let v=0;v<=h;v++)if(f(v/h,g/u,v,g),v<h&&g<u){let m=d+g*(h+1)+v,p=m+h+1;n.push(m,p,m+1,m+1,p,p+1)}},o=i?28:42,a=i?8:13;for(let h of[1,-1])r(o,a,(u,f)=>s(u*2-1,f*f,h,1));for(let h=0;h<=7;h++){let u=2*h/7-1;r(a,1,(f,d)=>s(u,f*f,d*2-1,2))}r(o,1,(h,u)=>s(h*2-1,.047,u*2-1,3)),r(o,1,(h,u)=>s(h*2-1,1,u*2-1,1));for(let h of[-1,1]){for(let u of[-1,1])r(1,3,(f,d)=>s(h,0,0,4,d,f*2-1,u));for(let u of[-1,1])for(let f=0;f<4;f++){let d=(1+2*f)*h/7;for(let g of u<0?[.11,.29]:[.55,.75])r(1,i?2:3,(v,m)=>s(d,g,-1,5,m,v*2-1,u))}for(let u=0;u<4;u++)r(1,3,(f,d)=>s((1+2*u)*h/7,.99,-1,6,d,f*2-1,h));r(1,3,(u,f)=>s(h,0,0,7,f,u*2-1,h))}let l=n.length;r(i?16:24,i?4:6,(h,u)=>s(h,u,0,8));for(let h=0;h<4;h++)r(1,2,(u,f)=>s(.25*h,1,0,9,f,u*2-1));r(1,5,(h,u)=>s(0,0,1,10,u,h*2-1));let c=new Te;return c.setAttribute("position",new ce(t,3)),c.setAttribute("sail",new ce(e,4)),c.setIndex(n),c.userData.loadedCount=l,c.boundingSphere=new Ln(new V(0,3,2.5),7.2),c}var xx=`
attribute vec4 sail;
uniform vec4 size;     // span radius, chord, arch, pressure
uniform vec4 state;    // extraction, landing, brake, steering
uniform vec4 roll;     // sine, cosine, pilot chute, clock
uniform vec3 centre;
uniform vec3 mount[2], hand[2];
varying vec4 strip;
varying vec3 clothPos;
varying float weight;
const float PI=3.14159265;
vec3 tilt(vec3 p){return vec3(roll.y*p.x+roll.x*p.y, roll.y*p.y-roll.x*p.x,p.z);}
vec3 airfoil(float x,float v,float skin){
  float folded=state.y;
  float air=size.w;
  float wind=roll.w;
  float u=abs(x),r=x*x;
  float cell=abs(cos(x*3.5*PI));
  float pull=clamp(state.z+.94*sign(x)*state.w,0.,1.);
  float brake=pull*smoothstep(.5,.99,v)*(.32+.69*u)*air;
  float chord=size.y*(1.-.115*r);
  float theta=sqrt(max(0.,v));
  float nose=sin(PI*theta);
  float swell=(.106*nose+.025*(1.-v)+.0025)*chord;
  float thickness=swell*(.73+.29*cell);
  float belly=(.053+.03*cell)*chord*sin(PI*v);
  float arch=size.z*(.69*r+.31*r*r);
  float y=skin*thickness+belly-arch+.115*chord*(v-.37)-.54*brake;
  float z=chord*(v-.48)+.178*r*air-.109*brake;
  float lift=sin(3.71*wind+x*PI+.61*v)*.025;
  y+=lift*(.3+.7*u)+.014*sin(x*44.+3.*v+wind*6.8)*(v*v);
  float outwards=skin*thickness*x*.46;
  vec3 p=vec3(x*size.x+outwards,y,z);
  // A packed bundle hits line stretch lengthwise before air enters
  // the cells. As the fabric fills, rotate the leading edge forward.
  float a=1.08*(1.-smoothstep(.03,.63,air));
  p.yz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.yz;
  float wriggle=sin(x*29.+v*5.8)*.064 + sin(14.*v+x*17.)*.076;
  p.x+=(1.-air)*.094*sin(x*38.+wind*14.+v*18.);
  p.z+=folded*(.56*sin(5.8*x)+.3*sin(17.*x+v*5.))+ (1.-air)*.17*wriggle;
  p.y=mix(p.y,.4*wriggle+.17*skin*thickness+.083*sin(x*17.+v*4.)+.079*r,folded);
  p.x+=folded*.297*sin(4.91*v+3.67*x);
  return tilt(p+centre);
}
vec3 drogue(float u,float v){
 float a=6.283185*u;
 float path=roll.z;
 vec3 p=tilt(centre)+vec3(.19*sin(roll.w*3.9),.21+.49*size.w,.25+.66*size.w)*path;
 float rr=.316*path*(.98+.035*cos(8.*a))*sin(v*1.422);
 p+=vec3(cos(a)*rr,sin(a)*rr+.26*path*cos(v*1.8),.247*path*cos(v*1.79)-rr*.49*sin(a));
 return p;
}
vec3 ribbon(vec3 a,vec3 b,float u,float s,float radius){
 vec3 p=mix(a,b,u);
 p.y-=sin(PI*u)*(.036*(1.-size.w)+state.y*1.22);
 p.x+=sin(PI*u)*state.y*(.17+.052*sin(a.x*8.+b.x*7.));
 p.y=max(-.974,p.y);
 vec3 w=(modelMatrix*vec4(p,1.)).xyz;
 vec3 V=cameraPosition-w;
 vec3 n=cross(mat3(modelMatrix)*(b-a),V);
 n*=inversesqrt(max(1.e-9,dot(n,n)));
 float dist=length(V);
 float scale=max(radius,dist*.00058);
 return w+n*s*scale;
}
void main(){
 float kind=sail.x;
 float x=position.x,v=position.y,z=position.z;
 float s=sign(x),t=sail.y;
 strip=vec4(x,v,z,kind);
 weight=sail.z;
 vec3 world;
 if(kind<3.5){
   vec3 p=airfoil(x,v,z);
   world=(modelMatrix*vec4(p,1.)).xyz;
 }else if(kind>7.5 && kind<8.5){
   world=(modelMatrix*vec4(drogue(x,v),1.)).xyz;
 }else{
   int k=x>0.?1:0;
   vec3 root=mount[k];
   float rear=sail.w;
   vec3 anchor=mix(root,tilt(centre),.127)+vec3(s*.121*state.x,0.,rear*.066);
   vec3 a=root,b=anchor;
   float radius=.017;
   if(kind>4.5 && kind<5.5){
     a=anchor;
     b=airfoil(x,v,-1.);
     radius=.004;
   }else if(kind>5.5 && kind<6.5){
     a=hand[k]; b=airfoil(x,v,-1.);
     radius=.0044;
   }else if(kind>6.5 && kind<7.5){
     a=hand[k]+vec3(.019*s,.01,.008);
     b=anchor;
     radius=.011;
   }else if(kind>8.5){
     a=tilt(centre);
     if(kind<9.5)b=drogue(x,v);
     else {a=airfoil(0.,.54,1.); b=drogue(0.,0.);}
     radius=.0036;
   }
   world=ribbon(a,b,t,sail.z,radius);
   strip.x=t;
 }
 clothPos=world;
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}
`,yx=`
uniform vec3 dye,band,shadow,sky,sun;
varying vec4 strip;
varying vec3 clothPos;
varying float weight;
const vec3 black=vec3(.047,.069,.092);
const vec3 silver=vec3(.71,.77,.81);
const vec3 white=vec3(.99,.984,.949);
float ribbon(float d,float width){
 float blur=max(.0008,.62*fwidth(d));
 return 1.-smoothstep(width-blur,width+blur,abs(d));
}
void main(){
 float kind=strip.w;
 float x=abs(strip.x),v=strip.y;
 vec3 c;
 if(kind<3.5){
  vec3 n=cross(dFdx(clothPos),dFdy(clothPos));
  n*=inversesqrt(max(dot(n,n),1.e-13));
  float u=x*3.5+.5;
  float seams=abs(fract(u+.5)-.5);
  float diagonal=x+.225*(1.-v);
  c=mix(shadow,dye,.84-.24*x+.15*(1.-v));
  c=mix(c,black,smoothstep(.68,.695,diagonal));
  c=mix(c,dye,ribbon(diagonal-.889,.09));
  c=mix(c,band,ribbon(diagonal-.765,.024));
  c=mix(c,white,ribbon(diagonal-.815,.009));
  c=mix(c,black,ribbon(v-.945,.08));
  c=mix(c,dye,ribbon(v-.985,.015));
  // Two soaring chevrons repeat the insignia sewn on the pilot's rig.
  float crest=clamp(1.-x*2.03,.0,1.);
  float chevron=v-.65*x;
  c=mix(c,white,ribbon(chevron-.252,.076*crest)*step(x,.471));
  c=mix(c,band,ribbon(chevron-.426,.054*crest)*step(x,.398));
  c=mix(c,black,ribbon(v-.04,.04));
  c=mix(c,white,ribbon(v-.094,.012));
  if(kind>1.5)c=mix(black,dye,.26);
  if(kind>2.5)c=black*.38;
  float light=.74+.29*max(.0,dot(n,sun))+.173*n.y;
  c*=light*(.87+.13*abs(cos(10.995574*x)));
  if(kind<1.5) c+=.102*dye+.069*band*abs(cos(10.995574*x));
  c*=1.-.24*ribbon(seams,.021);
  c+=sky*max(.0,n.y)*.06;
  c+=dye*.124*max(0.,-dot(n,sun));
  c+=white*.061*ribbon(seams-.045,.012);
 }else if(kind<4.5){
  c=black+.057;
  c=mix(c,silver,ribbon(x-.76,.083));
  c=mix(c,dye,ribbon(x-.52,.19));
  c*=1.-.29*abs(weight);
 }else if(kind<5.5)c=mix(black,silver,.22+.51*x);
 else if(kind<6.5)c=mix(dye,white,.24+.34*x);
 else if(kind<7.5)c=mix(vec3(1.,.31,.064),black,smoothstep(.41,.49,x));
 else if(kind<8.5){
  // The extractor's alternating gores, apex vent and reinforced hem.
  vec3 n=cross(dFdx(clothPos),dFdy(clothPos));
  n*=inversesqrt(max(1.e-12,dot(n,n)));
  float seam=sin(25.132741*x);
  float panel=cos(25.132741*x);
  float tone=.63+.32*max(0.,dot(sun,n))+.18*n.y;
  c=mix(white,black,smoothstep(-.11,.11,seam));
  c*=tone*(.89+.11*abs(seam));
  c=mix(c,black,ribbon(seam,.068)*.67);
  c=mix(c,dye,ribbon(v-.953,.033));
  c=mix(c,black,ribbon(v-.991,.009));
  c=mix(c,dye,ribbon(v-.119,.029));
  c=mix(c,black,1.-smoothstep(.063,.11,v));
  c+=sky*.084*(.71+.29*panel);
 }
 else c=black;
 gl_FragColor=vec4(c,1.);
}
`;function ud(){return[new V,new V]}var Qa=class{constructor(t,e){let{dye:n,band:s,shadow:r,sun:o,sky:a}=t;this.frame={},this.q=new bn,this.angles=new dn,this.u={dye:n,band:s,shadow:r,sun:o,sky:a,size:{value:new Zt},state:{value:new Zt},roll:{value:new Zt},centre:{value:new V},mount:{value:ud()},hand:{value:ud()}};let l=new ye({uniforms:this.u,vertexShader:xx,fragmentShader:yx,side:Ke,toneMapped:!1});this.group=new ve(vx(e),l),this.group.name="Ram-air \xB7 7-cell",this.group.visible=!1}update(t,e,n){let s=this.frame,r=this.u;if(this.group.visible=e.open>0||t.phase==="opening"&&e.age>.087,!this.group.visible)return;Qs(t,s),r.centre.value.set(s.x,s.y,s.z),r.size.value.set(s.half,s.chord,s.arc,s.air),r.state.value.set(s.line,s.fold,t.flare||0,t.bank||0);let o=Math.min(1,s.line*3)*Math.max(0,1-s.air*1.6)*(1-s.fold);r.roll.value.set(s.sin,s.cos,o,n);let a=this.group.geometry;a.setDrawRange(0,o>.005?a.index.count:a.userData.loadedCount),this.q.setFromEuler(this.angles.set(e.pitch,0,-e.bank,"YXZ"));for(let l=0;l<2;l++){let c=l*2-1,h=r.mount.value[l],u=r.hand.value[l];h.set(c*.16,.081,-.526).applyQuaternion(this.q),h.y+=e.y-t.y;let f=.5*(t.flare||0)+Math.min(1,Math.max(0,c*e.turn*1.3))*.6,d=.22+f*.96,g=-1.91+f*.23,v=.11+.42*f,m=.33*Math.cos(.5),p=.397*Math.cos(v),y=.225+m*Math.cos(d)+p*Math.cos(g),x=.044-.33*Math.sin(.5)-.397*Math.sin(v),_=-.455+m*Math.sin(d)+p*Math.sin(g);u.set(c*y,x,_).applyQuaternion(this.q),u.y+=e.y-t.y,u.lerp(h,1-e.grip);let S=s.fold*s.fold;h.y+=S*(-.957-h.y),h.z+=S*(.73-h.z),u.lerp(h,S)}}dispose(){this.group.geometry.dispose(),this.group.material.dispose()}};var th=Math.PI/2;function wi(i,t,e){let n=i.phase,s=n==="exit",r=n==="landed",o=n==="crashed",a=i.phaseTime??i.time??0,l=n==="ready"?0:s?X(a/.85):1,c=r||n==="canopy"?1:et(i.opening||0),h=X((c-.035)/.82),u=r?X((a-.14)/.94):0,f=r?Math.sin(Math.PI*et(a/.55)):0,d=1-l,g=i.bank||0,v=h*X(((i.clearance??100)-1.2)*.51)*(1-u),m=g*(1-h*.58)*(1-u),p=o?X(a/.36):0,y=.12+.085*(i.flare||0),x=Rt(th,i.pitch||0,l)*(1-h)+th*h+y*v;return e.up=Rt(Math.max(d,h),1,u)*(1-p),e.pitch=Rt(Rt(x,th,u),-.055,p),e.bank=Rt(m,Math.sign(g||1)*.23,p),e.yaw=i.yaw||0,e.grip=h*(1-u),e.turn=g,e.age=a,e.open=c,e.seat=v,e.lift=s?Math.sin(Math.PI*et(a/.7)):0,e.sink=f*.115,e.lean=(.17+.024*Math.sin(2.2*t))*d+.19*e.lift+.05*u+f*.22,e.shake=.009*Math.sin(t*2.57)*d,e.y=i.y-e.sink,o&&i.impact?.kind==="ground"&&(e.y-=p*et((i.clearance||0)-.28)),e.crash=p,e.pressure=et(((i.v||0)-45)/22),e.extract=n==="opening"?X(a/.126)*(1-X((a-.126)/.264)):0,e.sweep=Math.max(i.flare||0,e.pressure*.59+(i.tuck||0)*.47,.73*e.lift)*(1-e.extract),e}function ji(i,t,e){oi(t.yaw,t.pitch,t.bank,t);let n=t.up,s=.023*t.turn*(1-n),r=Rt(.204,-.17-t.lean*.65,n),o=Rt(.793,.722,n);return e.x=i.x+t.rx*s+t.ux*r+t.fx*o,e.y=t.y+t.ry*s+t.uy*r+t.fy*o,e.z=i.z+t.rz*s+t.uz*r+t.fz*o,e}var tl=class{constructor(t=0,e=!1){this.group=new Mn,this.group.name="BASE pilot",this.pilot=new ja(t,e),this.group.add(this.pilot.group),this.eye=new V,this.pose={},this.ranges=cd(this.pilot.mesh.geometry),this.pilot.mesh.geometry=this.ranges.geometry,this.pilot.material.vertexShader=hd;let n=this.pilot.uniforms;n.stance={value:new Zt},n.stepCycle={value:new Zt},n.helmet={value:new Zt},n.reach={value:new qt},this.canopy=new Qa(n,e),this.group.add(this.canopy.group)}light(t,e){this.pilot.light(t,e)}eyeAt(t,e=t.time||0,n=new V){let s=wi(t,e,this.pose);return ji(t,s,n)}update(t,e=!1,n=t.time||0,s=!0,r=1.6){let o=s?n:0,a=wi(t,o,this.pose),l=this.pilot,c=l.group;this.group.position.set(t.x,t.y,t.z),this.group.rotation.y=-a.yaw,c.position.set(0,a.y-t.y,0),c.rotation.set(a.pitch,0,-a.bank,"YXZ"),ji(t,a,this.eye),l.update(t,o,s);let h=l.uniforms;h.stance.value.set(a.up,a.grip,a.seat,a.lean),h.stepCycle.value.set(a.lift,a.sink,a.crash,a.shake);let{geometry:u,arms:f,suit:d,full:g}=this.ranges;return u.setDrawRange(0,e?a.up===0?f:d:g),h.helmet.value.set(e?1:0,a.pressure,r,o),h.reach.value.set(e?a.sweep:0,a.extract),this.canopy.update(t,a,o),this.eye}dispose(){this.pilot&&(this.ranges.geometry.dispose(),this.ranges=null,this.pilot.dispose(),this.canopy.dispose(),this.group.clear(),this.pilot=null)}};var fd=Math.PI/180,qs=class{constructor(){this.frame={},this.block={},this.reset()}reset(){this.angle=0,this.tilt=0,this.roll=0,this.alive=!1,this.arm=0,this.first=null,this.airtime=0}follow(t,e,n,s,r,o,a,l,c=!0){let h=this.frame,u=e.opening,f=e.phase==="ready",d=e.phase==="crashed",g=e.phase==="landed",v=d||g,m=e.phaseTime,p=et((e.g-1)*.15,-.3,.32),y=X((e.v-9)/61),x=X((e.time-.05)/1.45),_=e.bank,S=a?.x||0,T=a?.y||0,A=1-X((r-.52)/.92),C=Math.sin(Math.PI*et(e.time/.77)),M=c?(y*.0013+6e-4)*(.55+Math.abs(e.tuck)+Math.abs(p)+.65*Math.abs(_)):0,b=c?Math.sin(l*1.55)*.004*(1-x):0,R=M*(Math.sin(l*21.3)+.5*Math.sin(l*38.6))+b,L=et(Rt(-.695,Rt(e.airPath+.057,e.pitch-.087,.39),x),-1.38,.59),D=-.385+.12*X((23-e.clearance)/22),z=c?Math.sin(u*Math.PI)*.082:0,F=Rt(L,D,u)+C*.102+z;o&&(F-=Rt(.425,.344,A)*(1-X((e.time-.09)/.75)));let k=_*(o?.72:.29)*(1-u*.43);c||(k*=.68);let q=e.yaw;if(o||(q-=Rt(.5,.22,x)*(1-u*.63),F=Rt(-.351,et(F-.126,-1.27,-.12),x),F=Rt(F,-.232,u)),v&&(k*=1-X(m/.47),F=Rt(F,o?-.225:-.395,X(m/.67))),this.first!==o||!this.alive||!s||s>.48)this.tilt=F,this.angle=q,this.roll=k,this.alive=!0;else{let Et=q-this.angle;this.angle=ri(this.angle,this.angle+Math.atan2(Math.sin(Et),Math.cos(Et)),o?18:6.2,s),this.tilt=ri(this.tilt,F,o?11:7.1,s),this.roll=ri(this.roll,k,o?12:7.8,s)}this.first=o;let N=this.angle+S,J=g?X(m/1.8):0,tt=et(this.tilt+T+R,-1.5,1.33),lt=this.roll+M*Math.sin(23.1*l),mt;if(o)mt=Rt(72.5,88,A)+(c?12.5:4)*y+2*u,h.x=n.x,h.y=n.y,h.z=n.z,v&&(h.y=Math.max(h.y,t.height(h.x,h.z)+.35));else{N-=.72*J,mt=Rt(62.5,78,A)+(c?12:5)*y+3*u;let Et=a?.zoom||1,kt=Rt(Rt(3.86,4.95,x)+.74*A+.28*y,10.72+2.09*A,u)*Et,Ut=Rt(.05+.045*A,.128,x)*(1-u*.72),Y=(1-x)*.265+u*2.54-1.38*J,K=e.y+Y,pt=et(tt-Ut,-1.549,1.13),Ct=Math.cos(pt),xt=-Math.sin(pt),Ot=-Math.sin(N)*Ct,he=Math.cos(N)*Ct,P=kt,ie=e.time<2||e.clearance<20?Math.max(8,Math.ceil(kt*2)):8,Nt=kt/ie;for(let gt=1;gt<=ie;gt++){let jt=gt*Nt;if(t.height(e.x+Ot*jt,e.z+he*jt)+.24>K+xt*jt){P=Math.max(.24,jt-.18-Nt);break}}t.sweep?.(e.x,K,e.z,e.x+Ot*kt,K+xt*kt,e.z+he*kt,.22,this.block)&&(P=Math.min(P,Math.max(.24,kt*this.block.t-.16))),!this.arm||P<this.arm||!s||f?this.arm=P:this.arm=ri(this.arm,P,6,s),h.x=e.x+Ot*this.arm,h.y=K+xt*this.arm,h.z=e.z+he*this.arm;let Pt=t.height(h.x,h.z)+.25;h.y<Pt&&(h.y=Pt,tt=-Math.atan2(h.y-K,this.arm*Ct)+Ut)}return oi(N,tt,lt,h),h.fov=Math.min(mt,2*Math.atan(2.45/r)/fd),h.hh=Math.tan(h.fov*.5*fd),h.hw=h.hh*r,h.focal=.5/h.hh,h.aspect=r,h}};var _x=[["peak",12048626,1461900,[-.86,.75,-.31],12103590,16773594,2150,2630],["wing-canyon",15510915,4274539,[-.83,.36,-.52],13528651,16763529,1300,4900],["wing-fjord",11918054,2253728,[.74,.63,-.58],9013650,16773844,1e3,1390],["newyork",16169902,7821223,[.63,.34,-.69],11506309,16759941,1830,2690],["himalaya",12049395,1071006,[-.86,.79,.18],11838617,16773339,2150,2090],["sydney",12969194,2258356,[-.73,.86,-.24],13473645,16773069,1310,2600],["wing-maple",15382943,3230329,[.78,.42,-.31],9602419,16761221,2030,2590],["night",3431310,597058,[.49,.54,-.84],8166081,8043263,1040,1390]],Sn=_x.map(([i,t,e,n,s,r,o,a],l)=>({id:l,sky:i+".webp",haze:t,zenith:e,sun:n.map(c=>c/Math.hypot(...n)),stone:s,sunlight:r,trees:o,snow:a})),dd=["wing-slipstream.mp3","wing-redshift.mp3","wing-polarlight.mp3"],el=["strata.webp","debris.webp","pasture.webp","wing-terrain-granite.webp","wing-terrain-forest.webp","wing-terrain-town.webp"],pd=i=>"relief-"+i+".bin",kn=i=>globalThis.packed?.[i]||"assets/"+i;var Ce=0,Oe=1,Or=2,Mx=["tree","building","rock"],bx=48;function nh(i,t){return i+t*4096}var Ti=i=>Math.floor(i/bx),ih=class{constructor(t){this.sites=t,this.grid=new Map;let e=this.grid;for(let n=0;n<t.length;n++){let s=t[n],r=Ti(s.x-s.w),o=Ti(s.x+s.w),a=Ti(s.z-s.d),l=Ti(s.z+s.d);for(let c=a;c<=l;c++)for(let h=r;h<=o;h++){let u=nh(h,c),f=e.get(u);f||(f=[],f.top=-1e6,f.bottom=1e6,e.set(u,f)),f.push(s),f.top=Math.max(f.top,s.y+s.h),f.bottom=Math.min(f.bottom,s.y)}}}sweep(t,e,n,s,r,o,a,l){let c=Ti(Math.min(t,s)-a),h=Ti(Math.max(t,s)+a),u=Ti(Math.min(n,o)-a),f=Ti(Math.max(n,o)+a),d=Math.min(e,r)-a,g=Math.max(e,r)+a;l.t=2;for(let v=u;v<=f;v++)for(let m=c;m<=h;m++){let p=this.grid.get(nh(m,v));if(!(!p||d>p.top||g<p.bottom))for(let y=0;y<p.length;y++){let x=p[y];if(!(d>x.y+x.h||g<x.y||Math.min(t,s)-a>x.x+x.w||Math.max(t,s)+a<x.x-x.w||Math.min(n,o)-a>x.z+x.d||Math.max(n,o)+a<x.z-x.d))if(x.type===Oe)Sx(x,t,e,n,s-t,r-e,o-n,a,l);else if(x.type===Ce){eh(x,t,e,n,s-t,r-e,o-n,x.w*.095+a,x.h*.47+a,x.d*.095+a,.355,l);let _=x.tile<4;eh(x,t,e,n,s-t,r-e,o-n,x.w*(_?.72:.85)+a,x.h*(_?.44:.378)+a,x.d*(_?.72:.85)+a,_?.528:.58,l)}else eh(x,t,e,n,s-t,r-e,o-n,x.w+a,x.h*.5+a,x.d+a,.5,l)}}return l.t<=1}};function eh(i,t,e,n,s,r,o,a,l,c,h,u){let f=(t-i.x)/a,d=(e-i.y-h*i.h)/l,g=(n-i.z)/c,v=s/a,m=r/l,p=o/c,y=f*f+d*d+g*g-1,x=v*f+m*d+p*g,_=v*v+m*m+p*p,S=x*x-_*y;if(y>0&&(x>=0||_<1e-14||S<0))return;let T=y<=0?0:(-x-Math.sqrt(S))/_;if(T>1||T<0||T>=u.t)return;let A=(f+T*v)/a,C=(d+T*m)/l,M=(g+T*p)/c,b=Math.sqrt(A*A+C*C+M*M)||1;u.t=T,u.kind=Mx[i.type],u.nx=A/b,u.ny=C/b,u.nz=M/b}function Sx(i,t,e,n,s,r,o,a,l){let c=0,h=1,u=0,f=1,d=0,g=i.roof/i.w;for(let m=0;m<(g?8:6);m++){let p=m<2?m===0?1:-1:m>=6?m===6?g:-g:0,y=m>=6||m===2?1:m===3?-1:0,x=m===4?1:m===5?-1:0,_=(m<2?i.w:m===2?i.h:m===3?0:m<6?i.d:i.h)+a*Math.sqrt(p*p+y*y+x*x),S=(t-i.x)*p+(e-i.y)*y+(n-i.z)*x-_,T=s*p+r*y+o*x;if(Math.abs(T)<1e-10){if(S>0)return;continue}let A=-S/T;if(T>0?h=Math.min(h,A):A>c&&(c=A,u=p,f=y,d=x),c>h)return}if(c>=l.t)return;let v=Math.sqrt(u*u+f*f+d*d);l.t=c,l.kind="building",l.nx=u/v,l.ny=f/v,l.nz=d/v}function sh(i,t){let e=new ih(t);i.sweep=e.sweep.bind(e),i.contacts=e}function rh(i,t){let e=i.theme,n=Sn[e],s=Li(779+e*34057),r=[],o=[],a=i.lz,l=i.relief,c=(C,M)=>{let b=l.tile(C,-M);return .535+.465*(t[b.offset+Math.round((C-b.x)/b.step)+33*Math.round((-M-b.z)/b.step)]>>3)/31},h=(C,M,b,R,L,D,z,F,k=0)=>r.push({type:C,x:M,y:b,z:R,w:L,h:D,d:z,tile:F,roof:k,light:c(M,R)*(.84+.25*s())}),u=e===1,f=e===7,d=e===4,g=e===3,v=e===5,m=f||d,p=new Set,y=(C,M)=>nh(Math.floor(C/8),Math.floor(M/8)),x=(C,M)=>{let b=Math.abs(C-a.x);return Math.abs(M-a.z)<195&&b<175||M>-2150&&M<0&&Math.abs(C)<34};function _(C,M,b=!1){if(x(C,M))return!1;let R=i.ground(C,M);if(R<i.water+1.7||R>a.y+(b?121:245))return!1;let L=b?8.8+s()*6:3+s()*3.25,D=b?8.7+s()*5.6:3+s()*4.65,z=R,F=R;for(let N=-1;N<=1;N+=2)for(let J=-1;J<=1;J+=2){let tt=i.ground(C+N*L,M+J*D);z=Math.min(tt,z),F=Math.max(tt,F)}if(F-z>(b?10.5:4.95)||z<i.water+1)return!1;for(let N=-L-2;N<L+9;N+=6)for(let J=-D-2;J<D+9;J+=6)if(p.has(y(C+N,M+J)))return!1;let k=b?0:1.8+s()*2.85,q=b?14+Math.pow(s(),2.8)*Math.max(28,259-Math.abs(M-a.z+500)*.118):(s()<.72?4:7.35)+k+s()*1.55;for(let N=-L;N<L+5;N+=7.5)for(let J=-D;J<D+5;J+=7.5)p.add(y(C+N,M+J));return h(Oe,C,z-.6,M,L,F-z+q+.6,D,b?Math.floor(s()*4)+8:[0,3,4,5,7,12][Math.floor(s()*6)],k),!0}let S=f?3:u?9:g?17:m?9:32;for(let C=0;C<S;C++){let M=a.x+(C%2?-1:1)*(232+s()*1020),b=a.z+621-s()*1640;C<2&&(M=a.x+(C%2?-247:272),b=a.z-110);let R=s()*Math.PI,L=Math.cos(R),D=Math.sin(R),z=7+Math.floor(s()*11),F=null;for(let k=-z;k<=z;k++){let q=M+L*k*16+D*9*Math.cos(k*.41),N=b+D*k*16-L*9*Math.cos(k*.41),J=i.ground(q,N);if(J<i.water+1||J>a.y+165){F=null;continue}if(!x(q,N)){F&&!x(F.x,F.z)&&o.push([F.x,F.z,q,N,5.3]),F={x:q,z:N};for(let tt=-1;tt<=1;tt+=2){if(s()<.38)continue;let lt=tt*(11+18*s());_(q-D*lt,N+L*lt)}}}}if(g)for(let C=-33;C<34;C++)for(let M=-31;M<=18;M++){if(s()<.36)continue;let b=C*44-18,R=a.z+M*46;R>a.z-181&&Math.abs(b)<355||_(b,R,!0)&&o.push([b-21,R+21,b+22,R+21,8],[b-21,R+21,b-21,R-26,8])}for(let C=0;C<1290;C++){let M=C<440,b=(s()-.5)*(M?135:660),R=M?10-s()*247:-100-s()*1800;if(Math.abs(b)<3.9&&R>-37)continue;let L=i.ground(b,R);if(L<i.water+7)continue;let D=(M?.32:.87)+s()**2*(M?2.8:6.2);Math.max(Math.abs(i.ground(b+D,R)-L),Math.abs(i.ground(b,R-D)-L))>D*1.8||Math.abs(b)<3.2||h(Or,b,L-.65*D,R,D,1.4*D+D*s(),D*(.65+s()*.57),Math.floor(s()*32))}let T=f?0:u?160:m?440:g?575:1520;for(let C=0;C<T;C++){let M=(s()-.5)*2430,b=60-s()*6070,R=C%3===0;R&&(M=(s()-.5)*756,b=-345-s()*1875);let L=18+s()*100;for(let D=0;D<(R?35:45);D++){let z=M+L*(s()+s()-1),F=b+L*(s()+s()-1);if(x(z,F)||p.has(y(z,F)))continue;let k=i.ground(z,F);if(k<i.water+1.2||k>n.trees+72*s())continue;let q=i.ground(z+4,F),N=i.ground(z,F+4);if(Math.abs(k-q)+Math.abs(k-N)>5.15)continue;let J=d?2:e===6?s()<.12?0:3+Math.floor(s()*4):v?6+(s()>.81?1:0):u?6:s()<.56?0:s()<.79?1:7,tt=(u?2:5)+(u?4:16)*(.07+s()**1.38)*(.62+.48*et((n.trees-k)/140)),lt=tt*(J>=4?.43:.268);h(Ce,z,k-tt*.11,F,lt,tt,lt,J)}}let A=r.length;for(let C=0;C<A;C++){let M=r[C];if(M.type!==Ce||Math.abs(M.x)<34||Math.abs(M.x)>=68||M.z>-1360||M.z<=-2147)continue;let b=M.x-Math.sign(M.x)*34,R=M.z+2.7;if(p.has(y(b,R))||R<a.z+600)continue;let L=i.ground(b,R);if(L<i.water+1.2||L>Math.min(a.y+145,n.trees)||Math.abs(i.ground(b+4,R)-L)+Math.abs(i.ground(b,R+4)-L)>5.15)continue;let D=.63+s()*.49;h(Ce,b,L-M.h*D*.11,R,M.w*D,M.h*D,M.d*D,M.tile)}return{features:r,paths:o}}function oh(i){let t=Math.fround(i.x)*.119+Math.fround(i.z)*.913,e=t-Math.floor(t);return e>.997?0:e}function wx(i){i.sort((n,s)=>oh(n)-oh(s));let t=new Uint32Array(13),e=i.length;for(let n=0;n<=12;n++){let s=n/12,r=1-s*s*(3-2*s)+.003;for(;e&&oh(i[e-1])>r;)e--;t[n]=e}return t}function nl(i,t,e=!1){let n=new Map,s=t===Ce?168:200;for(let a of i){let l=Math.floor(a.x/s)+65536*Math.floor(-a.z/s),c=n.get(l);c||(c={members:[],x0:1e6,x1:-1e6,y0:1e6,y1:-1e6,z0:1e6,z1:-1e6},n.set(l,c)),c.members.push(a),c.x0=Math.min(c.x0,a.x-a.w),c.x1=Math.max(c.x1,a.x+a.w),c.y0=Math.min(c.y0,a.y),c.y1=Math.max(c.y1,a.y+a.h),c.z0=Math.min(c.z0,a.z-a.d),c.z1=Math.max(c.z1,a.z+a.d)}let r=[...n.values()];r.sort((a,l)=>l.z0-a.z0);let o=0;for(let a of r){a.x=.5*(a.x0+a.x1),a.y=.5*(a.y0+a.y1),a.z=.5*(a.z0+a.z1),a.rx=a.x1-a.x,a.ry=a.y1-a.y,a.rz=a.z1-a.z,a.base=o,t===Ce&&(e?a.cuts=wx(a.members):a.members.sort((l,c)=>c.h-l.h));for(let l of a.members)i[o++]=l;a.count=a.members.length,a.members=null,a.seen=!1}return r}function md(i,t,e,n,s){let r=t===Ce?3240:t===Oe?5200:2620,o=-1,a=0,l=0,c=0;return h=>{let u=!1;for(let d of i){let g=d.x-h.x,v=d.y-h.y,m=d.z-h.z,p=Hs(d,g,v,m)<r&&Za(d,h,g,v,m,28);p!==d.seen&&(d.seen=p,u=!0)}if(!u&&o>=0&&(t!==Ce||(h.x-a)**2+(h.y-l)**2+(h.z-c)**2<2401))return;a=h.x,l=h.y,c=h.z;let f=0;for(let d of i)if(d.seen){let g=d.base*8,v=d.count;if(d.cuts){let p=Hs(d,d.x-a,d.y-l,d.z-c);v=d.cuts[Math.max(0,Math.min(12,Math.floor((p-1740)/125)))]}let m=g+v*8;for(let p=g;p<m;p++)n.array[f++]=e[p]}s.instanceCount=f>>3,f&&(n.clearUpdateRanges(),n.addUpdateRange(0,f),n.needsUpdate=!0),o=f}}var On=2048,Qi=3072,ah=-2048,il=256;function lh(i,t,e,n){let s=new Uint8Array(On*Qi*4),r=Li(1997+i.theme),o=i.lz;if(![1,4,7].includes(i.theme)){let d=Math.round((il-o.z)/2),g=(r()-.5)*1.12;for(let v=0;v<21;v++){let m=d-265+v*53,p=360;for(;p<1720;){let y=22+(80*r()|0),x=55+(200*r()|0);if(r()>.23)for(let _=m;_<m+51;_++){let S=p+Math.round(g*(_-d));for(let T=S;T<S+y-2;T++)T>0&&T<On&&_>0&&_<Qi&&(s[(_*On+T)*4+2]=x-((T&3)===1?19:0))}p+=y}}}function l(d,g,v,m,p){let y=(d-ah)*.5,x=(il-g)*.5,_=Math.max(0,Math.ceil(y-v)),S=Math.min(On-1,y+v|0),T=Math.max(0,Math.ceil(x-v)),A=Math.min(Qi-1,x+v|0),C=1/(v*v);for(let M=T;M<=A;M++){let b=(M-x)*(M-x);for(let R=_;R<=S;R++){let L=(M*On+R)*4+m,D=1-((R-y)*(R-y)+b)*C;D>0&&(s[L]=Math.max(s[L],Math.min(1,2.5*D)*p))}}}function c(d,g,v,m,p){let y=Math.ceil(Math.hypot(v-d,m-g)/1.42);for(let x=0;x<y;x++){let _=x/y;l(d+_*(v-d),g+_*(m-g),p*.34,1,236)}}for(let d of e)c(...d);for(let d=-1;d<=1;d+=2){let g,v;for(let m=o.z+990;m>o.z-2560;m-=10){let p=o.x+d*(283+97*Math.cos(.0048*m+d)+43*Math.sin(m*.007)+18*Math.sin(m*.012+d)),y=i.ground(p,m);if(y<i.water+2||y>o.y+115){g=null;continue}g!=null&&c(g,v,p,m,d===1?7.1:5.6),g=p,v=m}}let[h,u,f]=n.sun;for(let d of t){let g=d.type===Ce,v=d.type===Oe,m=d.h/u,p=Math.max(1,g?d.w*.58:v?Math.max(d.w,d.d)*.65:d.w*.51),y=g?5:v?Math.max(4,Math.ceil(m/p*.7)):3;for(let x=0;x<y;x++){let _=x/y,S=p*(g&&d.tile<4?1.17-.63*_:1);l(d.x-h*_*m,d.z-f*_*m,S,0,v?219:183)}g&&l(d.x,d.z,1.3+p*2.19,3,137),v&&l(d.x,d.z,p+.6,1,156)}return s}var Tx=`
attribute vec4 anchor;
attribute vec4 shape;
uniform vec3 sun,lit,skyTop,haze;
varying vec2 coords;
varying vec3 shade;
varying vec4 fog;
flat varying float facadeTile;
void main(){
 float width=shape.x,depth=shape.y;
 float tile=shape.z;
 vec3 local=position;
 vec3 centre=anchor.xyz;
 vec3 view=centre-cameraPosition;
 float d=length(view);
 vec3 p=centre;
 vec3 n=normal;
 float gain=shape.w;
 float detail=1.;
 #ifdef TREES
  // A second axis through the leeward side gives the canopy thickness
  // when passing above the tree line.
  vec3 side=normalize(vec3(-view.z,.001,view.x));
  vec3 forward=cross(side,vec3(0.,1.,0.));
  p+=side*(local.x*width)+vec3(0.,local.y*anchor.w,0.)+forward*local.z*depth;
  p-=forward*anchor.w*(local.y-.5)*min(.48,max(.0,-view.y/max(d,.01))*.56);
  coords=vec2((mod(tile,4.)+.007+.986*uv.x)*.25,1.-(floor(tile*.25)+.007+.986*(1.-uv.y))*.5);
  shade=vec3(.83,.904,.948)*(.62+.67*local.y)*gain;
  shade*=.76+.36*lit;
  detail=1.-smoothstep(1690.,3190.,d);
  #ifdef POLAR
   shade*=vec3(.35,.54,.88);
  #endif
 #elif defined(HOMES)
  float roof=uv.x<-.4?1.:0.;
  float h=anchor.w;
  float rise=mod(tile,1.)*8.;
  tile=floor(tile);
  p.xz+=vec2(local.x*width,local.z*depth);
  p.y+=local.y<1.5?max(0.,local.y)*(h-rise):h;
  if(roof>.1)n=normalize(vec3(sign(n.x)*rise,width,0.));
  float k=max(0.,dot(n,sun));
  shade=(vec3(.48,.52,.635)+lit*(k*.71))*gain;
  float l=fract(centre.x*.246+centre.z*.0017);
  if(roof>.1){
     vec3 tileRgb=mix(vec3(.802,.28,.109),vec3(.352,.383,.406),step(.48,l));
     shade*=(rise<.1?vec3(.61,.622,.63):tileRgb)*(.76+.36*fract(centre.x*.84));
     coords=vec2(-1.,0.);
  }else{
     coords=uv*vec2(.98,.976)+.01;
     coords.y*=max(1.,floor((h-rise)/12.+.5));
     coords.x*=max(1.,floor((abs(n.x)*depth+abs(n.z)*width)*.13+.5));
  }
  #ifdef POLAR
   shade*=vec3(.38,.64,.93);
  #endif
 #else
  float scale=fract(tile*.154714);
  vec3 form=vec3(width,anchor.w*.5,depth);
  p.y+=form.y;
  p+=form*position;
  p.x+=form.x*(scale-.5)*position.y*.45;
  n=normalize(normal/form);
  float k=max(0.,dot(n,sun));
  #ifdef POLAR
    shade=(vec3(.17,.31,.42)+lit*(k*.78))*gain;
  #else
    shade=(vec3(.44,.515,.66)+lit*(k*.82))*gain*(.78+.31*scale);
  #endif
  coords=vec2(p.x+p.y*.75,p.z+p.y*.54)*.189;
 #endif
 float mist=1.-exp2(-length(p-cameraPosition)*.000385);
 float golden=max(0.,dot(sun,view)/max(1.,d));
 vec3 air=mix(haze*.66+skyTop*.18,haze,clamp(mist*1.25+golden*golden*golden*.69,0.,1.));
 fog=vec4(air,mist*(.94+.06*golden));
 facadeTile=tile;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 #ifdef TREES
  if(detail<fract(centre.x*.119+centre.z*.913))gl_Position=vec4(2.,2.,2.,1.);
 #endif
}
`,Ex=`
uniform sampler2D treeMap,townMap,rockMap;
uniform vec3 stone;
varying vec2 coords;
varying vec3 shade;
varying vec4 fog;
flat varying float facadeTile;
void main(){
 vec3 c=shade;
 #ifdef TREES
   vec4 leaves=texture2D(treeMap,coords);
   float coverage=leaves.a;
   if(coverage<.28)discard;
   c*=leaves.rgb*1.26;
 #elif defined(HOMES)
   if(coords.x>=-.1){
     vec2 cell=vec2(mod(facadeTile,4.),3.-floor(facadeTile/4.));
     vec2 st=cell*.25+.005+.24*fract(coords);
     vec3 facade=textureGrad(townMap,st,dFdx(coords)*.24,dFdy(coords)*.24).rgb;
     c*=mix(facade,vec3(.998,.919,.79),.25);
     #if defined(POLAR) || defined(EVENING)
      c+=vec3(1.,.68,.27)*smoothstep(.76,.94,facade.r)*.41;
     #endif
   }
 #else
   float grain=texture2D(rockMap,coords).g;
   c*=stone*(.197+1.36*grain);
 #endif
 gl_FragColor=vec4(mix(c,fog.rgb,fog.w),1.);
}
`;function Ax(){let i=[],t=[],e=[];function n(v,m,p,y,x,_=!1){for(let S of y?[0,1,2,0,2,3]:[0,1,2])i.push(...[v,m,p,y][S]),e.push(...x),t.push(_?-1:S===1||S===2?1:0,S>1?1:0)}let s=[-1,0,1],r=[1,0,1],o=[1,0,-1],a=[-1,0,-1],l=[-1,1,1],c=[1,1,1],h=[1,1,-1],u=[-1,1,-1],f=[0,2,1],d=[0,2,-1];n(s,r,c,l,[0,0,1]),n(r,o,h,c,[1,0,0]),n(o,a,u,h,[0,0,-1]),n(a,s,l,u,[-1,0,0]),n(l,c,f,null,[0,0,1]),n(h,u,d,null,[0,0,-1]),n(l,f,d,u,[-.497,.867,0],!0),n(f,c,h,d,[.497,.867,0],!0);let g=new Te;return g.setAttribute("position",new ce(i,3)),g.setAttribute("normal",new ce(e,3)),g.setAttribute("uv",new ce(t,2)),g}function Cx(){let i=new jn(2,1);return i.translate(0,.5,0),i}var gd=["TREES","HOMES","BOULDERS"];function vd(i,t){let e=[],n=[],s=new yr(i.photo,On,Qi,je,mn);s.generateMipmaps=!0,s.minFilter=vc,s.magFilter=He,s.onUpdate=()=>{s.image.data=null,s.onUpdate=null},s.needsUpdate=!0,t.uniforms.orthophoto={value:s};for(let r of[Ce,Oe,Or]){let o=i.features.filter(g=>g.type===r);if(!o.length)continue;let a=r===Ce?Cx():r===Oe?Ax():new Sr(1,0),l=new Tr;for(let g in a.attributes)l.setAttribute(g,a.attributes[g]);l.setIndex(a.index);let c=new Float32Array(o.length*8),h=new Er(new Float32Array(c.length),8);l.setAttribute("anchor",new Ps(h,4,0)),l.setAttribute("shape",new Ps(h,4,4));let u=nl(o,r,!0);h.setUsage(Dr);for(let g=0;g<o.length;g++){let v=o[g];c[g*8]=v.x,c[g*8+1]=v.y,c[g*8+2]=v.z,c[g*8+3]=v.h,c[g*8+4]=v.w,c[g*8+5]=v.d,c[g*8+6]=v.tile+v.roof/8,c[g*8+7]=v.light}l.instanceCount=o.length;let f=new ye({name:gd[r],defines:{...t.land.defines,[gd[r]]:1},uniforms:t.uniforms,vertexShader:Tx,fragmentShader:Ex,toneMapped:!1}),d=new ve(l,f);d.frustumCulled=!1,d.renderOrder=2,e.push(d),n.push(md(u,r,c,h,l))}return{batches:e,refresh(r){for(let o of n)o(r)},dispose(){for(let r of e)r.material.dispose();s.dispose()}}}function xd(i){let t=i.sun.value,e=new V(t.z,0,-t.x).normalize(),n=new V().crossVectors(e,t),s=new V,r={},o={},a=Array.from({length:9},()=>new qt);i.sunX={value:e},i.sunY={value:n},i.outline={value:a};function l(c,h,u,f){s.set(h,u,f),a[c].set(s.dot(e),s.dot(n))}return(c,h,u)=>{as(c,r);let f=h.y-c.y;function d(v,m,p,y){l(v,h.rx*m+h.ux*p+h.fx*y,f+h.ry*m+h.uy*p+h.fy*y,h.rz*m+h.uz*p+h.fz*y)}d(0,0,.071-.21*h.up,.757),d(1,0,.02-.13*h.seat,-.83);for(let v=-1;v<=1;v+=2){let m=r.cx+v*r.hx,p=r.cy+v*r.hy,y=-(r.cz+v*r.hz),x=h.up;d(v<0?2:3,m*(1-.668*x),p*(1-x)-.22*x,y*(1-x)+x*(h.grip*1.01-.21))}if(i.pilot.value.set(c.x,c.y,c.z,h.open),h.open<=0)return;for(let v=0;v<3;v++)to(c,v-1,o),l(4+v,o.x-c.x,o.y-c.y,o.z-c.z);let g=u.chord*.5;l(7,-Math.sin(c.yaw)*g,g*.109,Math.cos(c.yaw)*g),a[8].set(u.air,u.fold)}}var yd=`
uniform vec3 sunX,sunY;
uniform vec2 outline[9];
float rod(vec2 x,vec2 a,vec2 b){
  vec2 d=b-a;
  vec2 p=x-a;
  return length(p-d*clamp(dot(p,d)/max(.00001,dot(d,d)),0.,1.));
}
// Distance to a projected triangular panel. The thin edge-on case is
// covered by the arms and centre line, so there is no singular division.
float cross2(vec2 a,vec2 b){return a.x*b.y-a.y*b.x;}
float panel(vec2 pos,vec2 a,vec2 b,vec2 c){
 vec2 ab=b-a,bc=c-b,ca=a-c;
 float dir=cross2(ab,bc)>0.?-1.:1.;
 float u=dir*cross2(ab,pos-a)*inversesqrt(max(.0001,dot(ab,ab)));
 float v=dir*cross2(bc,pos-b)*inversesqrt(max(.0001,dot(bc,bc)));
 float w=dir*cross2(ca,pos-c)*inversesqrt(max(.0001,dot(ca,ca)));
 return max(u,max(v,w));
}
float cell(vec2 x,vec2 a,vec2 b,vec2 halfChord){
 vec2 edge=b-a,p=x-(a+b)*.5;
 float det=abs(cross2(edge,halfChord));
 float across=(abs(cross2(p,halfChord))-det*.5)*inversesqrt(max(.001,dot(halfChord,halfChord)));
 float along=(abs(cross2(edge,p))-det)*inversesqrt(max(.001,dot(edge,edge)));
 return max(across,along);
}
float projectedShadow(vec3 loc,float shade){
  vec3 offset=loc-pilot.xyz;
  float travel=-dot(offset,sun);
  if(travel< -1.4||travel>106.||shade<=.02)return 1.;
  vec2 x=vec2(dot(offset,sunX),dot(offset,sunY));
  float dist2=dot(x,x),span=pilot.w;
  if(dist2>(span>0.?224.:5.))return 1.;
  float blur=.044+max(0.,travel)*.0052;
  float alpha=0.;
  if(dist2<5.){
    vec2 head=outline[0],feet=outline[1],left=outline[2],right=outline[3];
    vec2 shoulders=mix(head,feet,.24);
    float body=rod(x,head,feet)-.171;
    float arms=min(rod(x,shoulders,left),rod(x,shoulders,right))-.092;
    vec2 tail=mix(feet,head,.065);
    float wings=panel(x,tail,left,right);
    float front=panel(x,shoulders,left,right);
    float shape=min(min(body,arms),min(wings,front));
    alpha=(1.-smoothstep(-blur,blur,shape))*(1.-smoothstep(9.,84.,travel));
  }
  if(span>0.){
    vec2 l=outline[4],m=outline[5],r=outline[6],halfChord=outline[7];
    float s=min(cell(x,l,m,halfChord),cell(x,m,r,halfChord));
    float shadow=(1.-smoothstep(-blur,blur,s-.04))*outline[8].x;
    alpha=max(alpha,shadow*(1.-smoothstep(42.,105.,travel)));
  }
  return 1.-.68*alpha*shade;
}
`;var Rx=`
uniform vec3 sun,skyTop,haze;
uniform sampler2D panorama;
uniform float horizon;
varying vec3 sight;
vec3 distant(vec3 ray){
  float x=atan(ray.x*HORIZONTAL,-ray.z)*.318309886+.5;
  float y=asin(clamp(ray.y,-1.,1.))*VERTICAL+horizon;
  vec2 uv=vec2(1.-abs(1.-abs(x)),clamp(y,.005,.995));
  vec3 col=texture2D(panorama,uv).rgb;
  col=mix(col,skyTop,smoothstep(.91,1.34,y));
  col=mix(haze,col,smoothstep(.026,.415,y));
  float l=max(dot(ray,sun),0.);
  vec3 light=vec3(.98,.85,.68);
  float f=pow(l,39.);
  float glare=f*f*f;
  return col+light*(f*.169+glare*.16+pow(glare,13.)*.5+smoothstep(.99983,.999906,l));
}
`,bd=`
uniform vec3 haze,sun,skyTop;
uniform float level, snow,treeline,altitude;
uniform vec3 stone,lit;
uniform vec4 pilot;
uniform vec3 target;
varying vec3 loc;
varying vec4 light;
vec3 aerial(vec3 rgb,vec3 ray, float d){
  float golden=max(dot(ray,sun)/max(1.,d),0.);
  float mist=1.-exp2(-d*.000385);
  float glow=golden*golden*golden;
  vec3 m=mix(haze*.66+skyTop*.18,haze,clamp(mist*1.25+glow*.69,0.,1.));
  return mix(rgb,m,mist*(.94+.06*glow));
}
`,_d=`
attribute vec4 geom;
varying vec3 loc;
varying vec4 light;
void main(){
  loc=position;light=geom;
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
}
`,Ix=bd+yd+`
uniform sampler2D rockMap,earthMap,meadowMap,veinMap,orthophoto,panorama;
uniform float horizon;
uniform vec3 turf;
uniform float climate;
void main(){
  vec3 ray=loc-cameraPosition;
  float d=length(ray);
  vec3 n=normalize(light.xyz);
  vec2 sites=(loc.xz*vec2(1.,-1.)+vec2(2048.,256.))/vec2(4096.,6144.);
  vec4 local=texture2D(orthophoto,clamp(sites,.001,.999))*smoothstep(0.,.047,min(min(sites.x,1.-sites.x),min(sites.y,1.-sites.y)));
  vec2 ground=loc.xz;
  float up=n.y;
  vec2 broadUv=(loc.xz+vec2(.22,-.32)*loc.y)*.00378;
  vec3 macro=texture2D(earthMap,broadUv).rgb;
  float fold=dot(macro,vec3(.26,.60,.14))-.52;
  // Strata follow the cliff on both axes, intersecting near fault lines.
  vec3 block=loc*vec3(.023,.022,.023);
  block.y+=dot(loc.xz,vec2(.0017,.00315))+fold*.086;
  #ifdef SANDSTONE
    block.y=loc.y*.057+.0008*loc.x-.0013*loc.z+fold*.03;
  #endif
  vec3 du=dFdx(block),dv=dFdy(block);
  vec2 scree=(loc.xz+vec2(.28,-.48)*loc.y)*.0198;
  vec3 rough=texture2D(earthMap,scree).rgb;
  vec2 sx=dFdx(scree)*.61,sy=dFdy(scree)*.61;
  vec2 uv=loc.xz*vec2(.113,.109)+loc.y*vec2(.037,.093);
  // Flat cultivated areas have short grass with occasional dry stalks.
  // Keep a stable physical scale, using the same cost as the fracture layer.
  float sod=smoothstep(.825,.991,up)*smoothstep(-92.,85.,min(treeline,snow-80.)-loc.y);
  #ifdef SANDSTONE
    sod=0.;
  #endif
  vec2 st=loc.xz*mat2(.584,.389,-.389,.584)+.28*loc.y;
  vec2 tx=dFdx(st),ty=dFdy(st),vx=dFdx(uv),vy=dFdy(uv);
  vec3 veins=vec3(.51,.632,.50);
  if(sod<1.)veins=textureGrad(veinMap,uv,vx,vy).rgb;
  float blades=.312;
  if(sod>0.)blades=textureGrad(meadowMap,st,tx,ty).r;

  float fine=(veins.g-.49)*.89+(veins.b-.51)*.25;
  // Sub-metre material scale on the take-off ledge. The map layers are
  // sharpened here only over the first metres of the visible surface.
  fine=mix(fine,.123+(blades-.312)*1.5,sod);
  vec2 nearUv=loc.xz*vec2(.53,.48)+loc.y*vec2(.24,.32);
  vec2 nx=dFdx(nearUv),ny=dFdy(nearUv);
  if(d<22.&&sod<1.){
    vec3 grain=textureGrad(earthMap,nearUv,nx,ny).rgb;
    vec3 fractures=textureGrad(rockMap,nearUv*.55,nx*.55,ny*.55).rgb;
    fine+=((grain.g-.553)*.66+(fractures.g-.58)*.89)*(1.-smoothstep(4.,22.,d))*(1.-sod);
  }
  float granular=(rough.g-.55)*.50;
  float erode=fold*.77+granular+fine*.14;
  float slab=smoothstep(.385,.838,up+erode*.76);
  float snowline=smoothstep(-42.,119.,loc.y-snow+erode*235.-max(0.,.82-up)*306.);
  float timber=smoothstep(-170.,104.,treeline-loc.y-erode*410.);
  float vegetation=clamp(.1+.86*timber,0.,1.)*smoothstep(.49,.87,up+erode*.44);
  vec3 cliff=vec3(0.);
  if(slab<1.){
    float blend=smoothstep(-.38,.38,abs(n.z)-abs(n.x));
    vec3 rockX=vec3(0.),rockZ=vec3(0.);
    if(blend<1.)rockX=textureGrad(rockMap,block.zy,du.zy,dv.zy).rgb;
    if(blend>0.)rockZ=textureGrad(rockMap,block.xy,du.xy,dv.xy).rgb;
    cliff=mix(rockX,rockZ,blend);
  }
  vec3 grass=vec3(0.);
  if(vegetation>0.)grass=textureGrad(meadowMap,scree*.61,sx,sy).rgb;
  float schist=dot(cliff,vec3(.24,.64,.12));
  float mineral=dot(rough,vec3(.22,.62,.16));
  vec3 rock=stone*(.253+schist*1.37+fold*.68);
  vec3 alpine=mix(vec3(.58,.575,.52),stone,.56)*(.18+mineral*1.43+fold*.70);
  float field=grass.g*1.84+grass.r*.26;
  vec3 moss=turf*(.52+field*.86+fold*.78+granular);
  float grit=clamp((grass.r-grass.g)*5.+fold+rough.b*.49,0.,1.);
  moss=mix(moss,alpine,grit*.63);
  #ifdef SANDSTONE
   rock*=.84+.29*veins.b;
   alpine=mix(alpine,vec3(.96,.58,.36),.28);
   moss=alpine*.84;
  #endif
  vec3 col=mix(mix(rock,alpine,slab),moss,vegetation);
  float frost=snowline*smoothstep(.19,.86,up+erode*.54);
  col=mix(col,vec3(.968,.972,.992)*(.97+granular*.35+fold*.17),frost);
  vec2 lz=ground-target.xz;
  float r2=dot(lz,lz), deltaY=abs(loc.y-altitude);
  if(local.b>.02&&deltaY<218.&&up>.92){
    float farm=local.b*smoothstep(.92,.99,up)*(1.-smoothstep(42.,218.,deltaY));
    farm*=smoothstep(117.,220.,sqrt(r2));
    col*=mix(vec3(1.),mix(vec3(.63,.69,.567),vec3(1.22,.94,.583),farm),smoothstep(.02,.17,farm));
  }
  col*=1.+fine*(1.-.57*frost);
  col*=1.-vec3(.61,.47,.34)*local.a;
  col=mix(col,vec3(.621,.578,.496)*(.88+fine*.4+granular),local.g*.776);
  float sand=smoothstep(-.25,3.5,loc.y-level+erode*2.);
  col=mix(vec3(.82,.73,.54)*(.97+fold+granular),col,sand);
  float shade=clamp((light.w-.232)*1.3,0.,1.);
  float ao=.87+.13*smoothstep(.11,.29,light.w);
  float diffuse=max(0.,dot(n,sun)+fine*.17+granular*.16);
  float sunlit=shade*diffuse;
  // Balanced cool indirect light and warm directional light. The shadow
  // field stores baked visibility, not a texture projected from the camera.
  vec3 ambient=vec3(.412,.512,.632)*(.74+.26*up);
  #ifdef EVENING
    ambient=vec3(.49,.44,.61)*(.77+.23*up);
  #endif
  #ifdef POLAR
    ambient=vec3(.153,.284,.47)*(.72+.28*up);
  #endif
  vec3 illum=ambient*ao+lit*sunlit*.887;
  float facing=clamp(1.+dot(n,ray)/max(d,.01),0.,1.);
  vec3 color=col*illum+vec3(.056,.066,.072)*facing*facing*.66;
  color*=1.-vec3(.57,.477,.335)*local.r;
  float depth=level-loc.y;
  if(depth>0.){
    float surf=clamp(depth*.069,.0,1.);
    float ripple=veins.g+fold;
    color=mix(vec3(.109,.63,.61)*(.62+.42*ripple),vec3(.037,.225,.319),surf)*illum;
  }
  // The landing cloth lives on the terrain; never floats over hills or trees.
  if(r2<target.y*target.y && deltaY<8.){
    float r=sqrt(r2);
    vec2 a=abs(lz);
    float line=max(min(a.x,a.y),abs(max(a.x,a.y)-54.)*.14);
    float edge=min(abs(r-20.)*.94, min(line,abs(r-46.)+step(.145,abs(sin(atan(lz.x,lz.y)*6.)))*3.));
    float cloth=1.-smoothstep(.7,1.15,edge);
    vec3 tape=mix(vec3(1.,.994,.949),vec3(1.,.31,.056),1.-step(8.,r));
    color=mix(color,tape*illum, max(cloth,1.-smoothstep(9.9,10.1,r)));
  }
  color*=projectedShadow(loc,shade);
  color=aerial(color,ray,d);
  if(d>3820.){
    float u=.5+atan(ray.x*HORIZONTAL,-ray.z)*.318309886;
    float v=asin(clamp(ray.y/d,-1.,1.))*VERTICAL+horizon;
    vec3 distant=textureLod(panorama,vec2(1.-abs(1.-abs(u)),clamp(v,.002,.998)),0.).rgb;
    distant=mix(haze,distant,smoothstep(.026,.415,v));
    color=mix(color,distant,smoothstep(3820.,6350.,d));
  }
  gl_FragColor=vec4(color,1.);
}
`,Px=bd+`
uniform sampler2D veinMap;
uniform float clock;
void main(){
 vec3 v=loc-cameraPosition;float d=length(v);
 vec3 eye=v/max(d,.1);
 vec2 uv=loc.xz*.007;
 vec2 ripple=texture2D(veinMap,uv+clock*vec2(.009,-.007)).rb+
   texture2D(veinMap,(uv.yx-.2)*4.3-clock*vec2(.018,.003)).br-1.;
 vec3 n=normalize(vec3(ripple.x*.19,1.,ripple.y*.18));
 vec3 reflection=reflect(eye,n);
 float sheen=pow(1.-max(0.,dot(n,-eye)),3.)*.83;
 float light=max(dot(sun,reflection),0.);
 vec3 col=mix(vec3(.024,.296,.44),haze,sheen)+vec3(.99,.89,.77)*pow(light,96.);
 gl_FragColor=vec4(aerial(col,v,d),.61*(1.-smoothstep(3180.,5130.,d)));
}
`,Br=i=>new Jt(i).convertLinearToSRGB();function Md(i,t){let e=new ze(i);return t&&(e.wrapS=e.wrapT=Ts),e.minFilter=Un,e.magFilter=He,e.anisotropy=t?2:1,e.needsUpdate=!0,e}function Sd(i){let{sky:t,maps:e,info:n,world:s}=i,r=n.id,o=e.map(v=>Md(v,!0)),a=Md(t,!1),l={haze:Br(n.haze),skyTop:Br(n.zenith),sun:new V(...n.sun),lit:Br(n.sunlight),stone:Br(n.stone),snow:n.snow,treeline:n.trees,level:s.water,altitude:s.lz.y,climate:r,turf:Br([7835971,12026710,5145658,8358738,9673589,8561739,9926449,6783356][r]),target:new V(s.lz.x,s.lz.r,s.lz.z),pilot:new Zt(0,0,0,1),rockMap:o[0],earthMap:o[1],meadowMap:o[2],veinMap:o[3],treeMap:o[4],townMap:o[5],panorama:a,clock:0,horizon:.495},c={};for(let v in l)c[v]={value:l[v]};let h={HORIZONTAL:r===3||r===5?"1.84":"1.",VERTICAL:r===3||r===5?"1.60":r===2?"1.19":"1.045"},u=r===1?{SANDSTONE:1,EVENING:1}:r===3||r===6?{EVENING:1}:r===7?{POLAR:1}:{},f=new ye({name:"Baked escarpment",uniforms:c,defines:{...h,...u},vertexShader:_d,fragmentShader:Ix,toneMapped:!1}),d=new ye({name:"Water table",uniforms:c,vertexShader:_d,fragmentShader:Px,transparent:!0,depthWrite:!1,toneMapped:!1}),g=new ye({name:"Atmosphere",uniforms:c,defines:h,vertexShader:`
  varying vec3 sight;
  void main(){
    gl_Position=vec4(position.xy,1.,1.);
    vec3 view=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.);
    sight=view*mat3(viewMatrix);
  }`,fragmentShader:Rx+`
  void main(){gl_FragColor=vec4(distant(normalize(sight)),1.);}
 `,toneMapped:!1,depthWrite:!1});return{land:f,river:d,skyMaterial:g,uniforms:c,project:xd(c),dispose(){f.dispose(),d.dispose(),g.dispose(),a.dispose();for(let v of o)v.dispose()}}}function Lx(i,t,e){let n=Math.min(3,e,Math.sqrt(3133440/(i*t)));return[Math.max(1,Math.round(i*n)),Math.max(1,Math.round(t*n))]}function Dx(i,t){let e=[],n=[];for(let r of i){if(r.y-r.ry>=t)continue;let o=r.x-r.rx,a=r.x+r.rx,l=r.z+r.rz,c=r.z-r.rz,h=e.length/3;e.push(o,t,l,a,t,l,o,t,c,a,t,c),n.push(h,h+1,h+2,h+2,h+1,h+3)}if(!n.length)return null;let s=new Te;return s.setAttribute("position",new ce(e,3)),s.setIndex(n),s.computeBoundingSphere(),s}var sl=class{constructor(t,e=()=>{}){this.canvas=t;let n={alpha:!1,antialias:!0,depth:!0,stencil:!1,powerPreference:"high-performance",preserveDrawingBuffer:!1},s=t.getContext("webgl2",n);if(!s)throw Error("WebGL 2 unavailable");let r=s.getExtension("WEBGL_debug_renderer_info");this.device=r?s.getParameter(r.UNMASKED_RENDERER_WEBGL):"WebGL 2";let o=this.renderer=new qa({canvas:t,context:s,...n});o.autoClear=!0,o.setClearColor(10205917,1),this.lens=new Ne(75,1,.062,13200),this.follow=new qs,this.resize(innerWidth,innerHeight),t.addEventListener("webglcontextlost",a=>{a.preventDefault(),e(!1)}),t.addEventListener("webglcontextrestored",()=>e(!0))}resize(t,e){this.aspect=t/e;let[n,s]=Lx(t,e,devicePixelRatio||1);(this.canvas.width!==n||this.canvas.height!==s)&&this.renderer.setSize(n,s,!1)}pilotAt(t){this.pilot&&(this.scene.remove(this.pilot.group),this.pilot.dispose());let e=this.pilot=new tl(t,!1);e.light(this.data.info.sun,this.data.info.haze),this.scene.add(e.group)}load(t,e=0){this.clear(),this.data={world:t.world,info:t.info};let n=this.scene=new xr,s=this.fx=Sd(t),{xyz:r,attrs:o,patches:a}=t.mesh||Vs(t.world.relief,t.shade),l=this.tiles=new Bs(a,r),c=new Te;c.setAttribute("position",new Se(r,3)),c.setAttribute("geom",new Se(o,4,!0));let h=new Se(l.indices,1);h.setUsage(Dr),c.setIndex(h),c.setDrawRange(0,0);let u=this.ground=new ve(c,s.land);u.frustumCulled=!1,n.add(u);let f=new ve(new jn(2,2),s.skyMaterial);f.frustumCulled=!1,f.renderOrder=110,n.add(f);let d=Dx(a,t.world.water);d&&n.add(new ve(d,s.river)),this.detail=vd(t,s),n.add(...this.detail.batches),this.pilotAt(e),this.follow.reset(),this.horizon=[.492,.418,.441,.585,.545,.57,.401,.503][t.info.id]}clear(){if(this.data){this.scene.remove(this.pilot.group),this.pilot.dispose(),this.pilot=null;for(let t of this.scene.children)t.geometry?.dispose();this.detail.dispose(),this.detail=null,this.fx.dispose(),this.data=null,this.scene=null,this.ground=null,this.tiles=null}}draw(t,e,n,s){let r=n.first,o=n.motion,a=this.data.world,l=this.pilot.update(t,r,s,o,this.aspect),c=this.follow.follow(a,t,l,e,this.aspect,r,n.look,s,o),h=this.lens;if(h.position.set(c.x,c.y,c.z),h.rotation.set(c.pitch,-c.yaw,-c.bank,"YXZ"),h.fov=c.fov,h.aspect=c.aspect,h.near=r?.062:.16,h.updateProjectionMatrix(),this.tiles.refresh(c)){let f=this.ground.geometry;f.index.clearUpdateRanges(),f.index.addUpdateRange(0,this.tiles.used),f.index.needsUpdate=!0,f.setDrawRange(0,this.tiles.used)}this.detail.refresh(c);let u=this.fx.uniforms;return u.clock.value=s,u.horizon.value=this.horizon+.055*(t.y-a.lz.y)/a.site.drop,this.fx.project(t,this.pilot.pose,this.pilot.canopy.frame),this.renderer.render(this.scene,h),c}dispose(){this.clear(),this.renderer.dispose()}};var rl=28,ch=(i,t=1)=>"rgb("+[16,8,0].map(e=>Math.round((i>>e&255)*t)).join(",")+")",ts="#182431",ol="#fff8ec";function hh(i,t,e){t.d>.08&&e.d>.08&&(i.moveTo(t.x,t.y),i.lineTo(e.x,e.y))}function Xe(i,t,e,n,s,r,o){i.beginPath();for(let a=s;a<=r;a++){let l=t[a][e];if(l.d<.08)return;a===s?i.moveTo(l.x,l.y):i.lineTo(l.x,l.y)}for(let a=r;a>=s;a--){let l=t[a][n];if(l.d<.08)return;i.lineTo(l.x,l.y)}i.closePath(),i.fillStyle=o,i.fill()}var uh=[0,.05,.09,.26,.5,.78,.87,.97,1,.27,.36,.46,.53,.46,.09],al=class{constructor(t){this.frame={},this.mesh=Array.from({length:rl+1},()=>uh.map(()=>({}))),this.pins=Array.from({length:7},()=>({})),this.tint=ch(t.color),this.shade=ch(t.color,.76),this.edge=ch(t.accent)}at(t,e,n,s){let r=this.frame,o=r.cos*t+r.sin*e;return ai(this.cam,this.f.x+o*this.cy-n*this.sy,this.f.y+r.cos*e-r.sin*t,this.f.z+o*this.sy+n*this.cy,this.w,this.h,s)}draw(t,e,n,s,r,o,a,l){this.cam=s,this.f=e,this.w=r,this.h=o;let c=Qs(e,this.frame);this.sy=Math.sin(e.yaw||0),this.cy=Math.cos(e.yaw||0);let h=this.at(c.x,c.y,c.z,this.pins[6]);if(l&&s.pitch<.08&&h.d<.12||l&&s.pitch<-.15&&c.air>.92&&c.fold===0&&Math.abs(e.bank)<.31)return;let u=this.mesh,f=1-c.air,d=1.08*(1-X((c.air-.03)/.6)),g=Math.cos(d),v=Math.sin(d);for(let x=0;x<=rl;x++){let _=2*x/rl-1,S=_*_,T=Math.abs(_),A=Math.abs(Math.cos(Math.PI*3.5*_)),C=et((e.flare||0)+.94*Math.sign(_)*(e.bank||0)),M=c.arc*S*(.69+.31*S),b=c.chord*(1-.115*S),R=.025*Math.sin(3.71*a+_*Math.PI),L=_*c.half+c.x,D=c.fold*(.56*Math.sin(5.8*_)+.3*Math.sin(17*_));for(let z=0;z<uh.length;z++){let F=uh[z];z>=9&&z<=12&&(F+=(z===9?.74:z===10?.56:z===11?.7:.56)*T);let k=C*X((F-.5)/.49)*(.32+.69*T)*c.air,q=(.106*Math.sin(Math.PI*Math.sqrt(F))+.025*(1-F)+.0025)*b*(.73+.29*A),N=-(z>=13?-1:1)*q+(.053+.03*A)*b*Math.sin(Math.PI*F),J=(1-c.fold)*(N-M+.115*b*(F-.37)-.54*k+R)+c.fold*.084*A,tt=b*(F-.48)+.178*S*c.air-.109*k+D;this.at(L+f*.094*Math.sin(_*38+a*14+F*18),c.y+g*J+v*tt,c.z-v*J+g*tt,u[x][z])}}t.save();let m=et(o/620,.52,2.4),y=c.sin*((s.x-e.x)*this.cy+(s.z-e.z)*this.sy)+(s.y-e.y)*c.cos>c.y;Xe(t,u,0,8,0,rl,this.tint);for(let x=0;x<7;x++){let _=x*4,S=_+4,T=u[_][4],A=u[S][4],C=t.createLinearGradient(T.x,T.y,A.x,A.y);C.addColorStop(0,this.shade),C.addColorStop(.52,this.tint),C.addColorStop(.92,this.tint),C.addColorStop(1,this.shade),Xe(t,u,0,8,_,S,C)}for(let x=0;x<2;x++)Xe(t,u,0,8,x?21:0,x?28:7,ts),Xe(t,u,0,8,x?23:1,x?27:5,this.tint),Xe(t,u,0,8,x?22:5,x?23:6,this.edge);Xe(t,u,0,1,0,28,ts),Xe(t,u,1,2,0,28,ol),Xe(t,u,6,7,0,28,ts),Xe(t,u,9,10,7,21,ol),Xe(t,u,11,12,9,19,this.edge),y&&(Xe(t,u,8,13,0,28,this.shade),Xe(t,u,13,14,0,28,this.tint),Xe(t,u,14,0,0,28,ts),Xe(t,u,9,10,7,21,ol),Xe(t,u,11,12,9,19,this.edge)),t.strokeStyle="rgba(45,38,52,.53)",t.lineWidth=.98*m,t.beginPath();for(let x=0;x<=28;x+=4){let _=u[x];hh(t,_[0],_[4]),hh(t,_[4],_[8])}t.stroke();for(let x=-1;x<=1;x+=2){let _=x<0?0:3,S=x<0?0:16,T=c.fold*c.fold,A=this.at(.16*x,.49-1.44*T,.042+.7*T,this.pins[_]),C=this.at(.28*x+.122*c.x,.44-1.27*T+.13*c.y,.024+.13*c.z+.58*T,this.pins[_+1]),M=this.at(x*.33,.81-.29*et((e.flare||0)+x*(e.bank||0))-1.77*T,-.19+.97*T,this.pins[_+2]);l||(t.strokeStyle=ts,t.lineWidth=m*2.2,t.beginPath(),hh(t,A,C),t.stroke());for(let b=0;b<3;b++){t.beginPath();for(let R=S;R<=S+12;R+=4){let L=b===2?M:C,D=u[R][2<<b];Math.min(L.d,D.d)<.1||(t.moveTo(L.x,L.y),t.quadraticCurveTo((L.x+D.x)*.5,(L.y+D.y)*.5+c.fold*o*.083,D.x,D.y))}t.strokeStyle=b===0?"rgba(29,42,58,.77)":b===1?"rgba(253,246,228,.67)":this.shade,t.lineWidth=m*.78,t.stroke()}}if(c.air<.625&&h.d>.13){let x=this.at(c.x+.16*Math.sin(3.9*a),c.y+.36,c.z+.41,this.pins[0]),_=.316*o*s.focal*et(3*c.line)*(1-c.air*1.6)*(1-c.fold)/Math.max(.1,x.d);if(x.d>.25&&_>1){let S=t.createRadialGradient(-.31*_,-.45*_,.04*_,0,0,_);S.addColorStop(0,"rgba(255,249,234,.24)"),S.addColorStop(.46,"rgba(255,255,255,.06)"),S.addColorStop(1,"rgba(1,8,17,.48)"),t.translate(x.x,x.y),t.rotate(-.45+.13*Math.sin(a*3.9)),t.scale(.66,1);for(let T=0;T<8;T++)t.beginPath(),t.moveTo(0,0),t.arc(0,0,_,T*Math.PI*.25,(T+1)*Math.PI*.25),t.fillStyle=T%2?ol:ts,t.fill();t.beginPath(),t.arc(0,0,_,0,Math.PI*2),t.fillStyle=S,t.fill(),t.lineWidth=Math.max(.5,_*.052),t.strokeStyle=this.tint,t.stroke(),t.beginPath(),t.arc(0,0,_*.117,0,Math.PI*2),t.fillStyle=ts,t.fill(),t.stroke()}}t.restore()}};var Ed=Ze.map((i,t)=>"wing-pilot-base-"+t+".webp"),Ad=i=>[eo[i],Ed[i]],wd=8,ll=224,Cd=2.38,Ux=[.13,.36,.64,.84,1.02,1.14,1.25,1.37,1.48,1.63,1.89],Fx=[0,.16,.33,.48,.73,1.25],Td=[0,.71,1.325],Nx=[-.79,-.235,.345,.84,1.36];function cl(i,t){for(let e=1;e<i.length;e++)if(t<.5*(i[e-1]+i[e]))return e-1;return i.length-1}function Vr(i,t,e,n,s,r){i.drawImage(t,e%wd*ll+1,Math.floor(e/wd)*ll+1,ll-2,ll-2,n,s,r,r)}function zx(i,t,e,n,s,r){let o=Math.atan2(Math.sin(n.yaw-e.yaw),Math.cos(n.yaw-e.yaw));if(e.up>.5){if(e.grip<.54)return;let l=Math.min(s*1.16,r*1.03),c=X((-n.pitch-.18)/.92)*e.seat;if(c>.008){let u=.5*s-.5*l-et(o*r*n.focal,-s*.4,s*.4),f=Math.min(1,c*(2.1-1.15*Math.abs(o)));Vr(i,t,46,u,r-l*(.44+f*.36),l)}let h=Math.min(s*.79,r*.994);for(let u=0;u<2;u++){let f=u*2-1,d=X((f*o+f*e.turn*.69+.55*e.sweep-.29)/.58);if(d<.005)continue;let g=u?s-h*(.68+.32*d):-h*.32*(1-d),v=r-h+.24*r*(.74-e.sweep)+.23*r*n.pitch;Vr(i,t,47+u,g,Math.max(r-h,v),h)}return}let a=Math.min(.61*s,.69*r);for(let l=0;l<2;l++){let c=l*2-1,h=X((e.sweep+.064*c*e.turn-.53)/.49),u=X((o*c-.48)/.67),f=Math.max(h,u);if(f<.005)continue;let d=(.563+.326*u)*f,g=l?s-a*d:a*(d-1),v=r+a*(.025-.41*f-.436*u)+r*et(.18*(n.pitch-e.pitch),-.17,.094);Vr(i,t,44+l,g,v,a)}}function kx(i,t,e){let n=e.yaw-t.yaw,s=Math.atan2(Math.sin(n),Math.cos(n));return i.phase==="ready"?et(Math.round(3-(s+.5)/.42),0,6):i.phase==="exit"?et(Math.round(6+12*t.age/.85),7,17):i.phase==="opening"?18+cl(Ux,t.age):i.phase==="canopy"?t.seat<.47?36:Math.abs(i.bank)>.32&&Math.abs(s)<.33?i.bank<0?42:43:et(Math.round(32-(s+.081)/.38),29,35):i.phase==="landed"?36+cl(Fx,t.age):i.phase==="crashed"&&t.up>.47?38:-1}function Ox(i,t,e,n,s,r){let o=r.x-s.x,a=r.y-s.y,l=r.z-s.z,c=o*s.rx+a*s.ry+l*s.rz,h=-(o*s.fx+a*s.fy+l*s.fz),u=o*s.ux+a*s.uy+l*s.uz,f=Math.atan2(u,Math.hypot(c,h)),d=Math.atan2(Math.abs(c),h),g=cl(Nx,f),v=cl(Td,d),m=Td[v]*(c<0?-1:1),p=Math.cos(m),y=Math.sin(m),x=s.rx*p+s.fx*y,_=s.ry*p+s.fy*y,S=s.rz*p+s.fz*y,T=Math.atan2(-(x*r.ux+_*r.uy+S*r.uz),x*r.rx+_*r.ry+S*r.rz),A=Cd*n;i.save(),i.translate(e.x,e.y),i.rotate(T),m<0&&i.scale(-1,1),Vr(i,t,49+3*g+v,-.5*A,-.5*A,A),i.restore()}var hl=class{constructor(t=0,e={}){this.kit=Ze[t]?t:0,this.assets=e,this.pose={},this.spot={},this.tip={},this.hands={left:{},right:{}},this.frame={pilot:this.hands},this.chute=new al(Ze[this.kit])}eyeAt(t,e=t.time||0,n={}){return ji(t,wi(t,e,this.pose),n)}draw(t,e,n,s,r,o=e.time||0,a=!1){let l=wi(e,o,this.pose),c=this.assets[Ed[this.kit]];if((l.open>0||e.phase==="opening"&&l.age>.087)&&this.chute.draw(t,e,l,n,s,r,o,a),a){c&&zx(t,c,l,n,s,r);return}let h=ai(n,e.x,e.phase==="crashed"?l.y:e.y,e.z,s,r,this.spot);if(h.d<.16)return;let u=r*n.focal/h.d,f=kx(e,l,n);if(f>=0&&c){let v=Cd*u;t.save(),t.translate(h.x,h.y),t.rotate((f===42||f===43?0:l.bank)-n.bank),Vr(t,c,f,-.5*v,-.5*v,v),t.restore();return}let d=this.hands;oi(l.yaw,l.pitch,l.bank,d),d.x=e.x,d.y=l.y,d.z=e.z;let g=n.yaw-l.yaw+.22;if(c&&(Math.cos(g)<.91||n.pitch>l.pitch+.085||n.pitch<l.pitch-.511)){Ox(t,c,h,u,d,n);return}for(let v=-1;v<=1;v+=2){let m=no(e,v,o,this.tip),p=v<0?d.left:d.right;p.x=e.x+d.rx*m.x+d.ux*m.y-d.fx*m.z,p.y=l.y+d.ry*m.x+d.uy*m.y-d.fy*m.z,p.z=e.z+d.rz*m.x+d.uz*m.y-d.fz*m.z}this.frame.cam=n,Ll(t,this.assets,e,this.kit,h.x,h.y,2.05*u,l.bank-n.bank,o,this.frame)}dispose(){this.assets=null}};var Bx=[7835971,12026710,5145658,8358738,9673589,8561739,9926449,6783356];function fh(i){return[i>>>16&255,i>>8&255,i&255]}function Vx(i,t,e,n,s){let{sun:r,trees:o,snow:a,id:l}=n,c=fh(n.stone),h=fh(n.sunlight),u=fh(Bx[l]),f=l===3||l===1||l===6?[.49,.44,.61]:l===7?[.15,.284,.47]:[.412,.512,.632],{xyz:d,attrs:g}=t,v=d.length/3;for(let m=0;m<v;m++){let p=m*9,y=d[m*3],x=d[m*3+1],_=d[m*3+2],S=g[4*m]/127,T=g[4*m+1]/127,A=g[4*m+2]/127,C=(y-ah)*.5|0,M=(il-_)*.5|0,b=(C|M)<0||C>=On||M>=Qi?-4:(C+M*On)*4,R=b<0?0:e[b+3]*.0022,L=b<0?0:e[b+2]*.0021,D=b<0?0:e[b+1]/255,z=b<0?0:e[b]*.0016,F=x<s,k=g[4*m+3]/127,q=et((k-.23)*1.3)*Math.max(0,S*r[0]+T*r[1]+A*r[2]),N=X((T-.37)*1.87),J=X((x-a+50-Math.max(0,.83-T)*316)/170)*X((T-.25)*1.76),tt=l===1?0:X((o-x+174)/263)*X((T-.47)*2.44);i[p]=y,i[p+1]=F?s:x,i[p+2]=_,i[p+3]=y*.032+_*.017-x*.021,i[p+4]=_*.027-y*.013+x*(l===1?.058:.039);let lt=.84+.13*N+.105*Math.cos(y*.0235+x*.027+_*.0127);for(let mt=0;mt<3;mt++){let Et=c[mt]*(1-.27*N)+N*39,kt=u[mt]*(1.12-(mt===0?1:.91)*R+L*(mt===0?.33:-.28));Et+=tt*(kt-Et),Et+=(248-Et)*J,Et+=D*(156-Et)*.68,F&&(Et=mt===0?12:mt===1?110:149);let Ut=f[mt]*(.77+T*.23)+h[mt]*.00333*q;i[p+mt+5]=Math.min(250,Et*lt*(Ut*(1-z))+(F?22:8))}i[p+8]=F?2:l===1?0:N}}function Rd(i,t,e,n,s,r,o){let a=e.patches,l=i.memory,c=t(e.xyz.length*12),h=t(1089*i.point_size()),u=Jc.map(({layout:f,offsets:d})=>{let g=t(f.length*4);new Uint32Array(l.buffer,g,f.length).set(f);let v=t(d.length*4);return new Uint32Array(l.buffer,v,d.length).set(d),{addr:g,n:f.length,spans:v}});Vx(new Float32Array(l.buffer,c,e.xyz.length*3),e,n,s,r);for(let f of a)f.v=c+36*f.offset;o.indices=u,o.scratch=h}function Hx(i,t){let e=t===Ce,n=t===Oe,s=e?4:n?10:6,r=e?2:n?14:8,o=new Float32Array(i.length*9*s),a=new Uint32Array(i.length*3*r),l=nl(i,t),c=0,h=0;for(let u of i){let f=u.x,d=u.y,g=u.z,v=u.h,m=u.w,p=u.d,y=u.tile,x=(_,S,T,A,C,M,b,R,L=y)=>{o[c++]=_,o[c++]=S,o[c++]=T,o[c++]=A,o[c++]=C,o[c++]=M*u.light,o[c++]=b*u.light,o[c++]=R*u.light,o[c++]=L};if(e){let _=.25*(y%4)+.005,S=.005+.5*(1-(y>>2));x(f-m,d,g,_,S,156,170,172),x(f+m,d,g,_+.24,S,156,170,172),x(f+m,d+v,g+v*.238,_+.24,S+.49,304,323,312),x(f-m,d+v,g+v*.238,_,S+.49,304,323,312);for(let T of[0,1,2,0,2,3])a[h++]=T}else if(n){let _=v-u.roof+d,S=Math.max(1,Math.round(v/9)),T=0;for(let[A,C]of[[-m,p],[m,p],[m,-p],[-m,-p]])x(f+A,d,g+C,T++,0,146,153,191);T=0;for(let[A,C]of[[-m,p],[m,p],[m,-p],[-m,-p]])x(f+A,_,g+C,T++,S,237,211,189);x(f,d+v,g+p,.5,.5,253,150,112),x(f,d+v,g-p,2.5,.5,236,143,124);for(let A of[0,1,5,0,5,4,1,2,6,1,6,5,2,3,7,2,7,6,3,0,4,3,4,7,4,5,8,6,7,9,4,8,9,4,9,7,8,5,6,8,6,9])a[h++]=A}else{x(f,d,g,.5,0,91,97,102,0),x(f,d+v,g,.5,1,185,163,142,0),x(f-m,d+.45*v,g,0,.5,166,158,161,0),x(f+m,d+.55*v,g,1,.5,105,121,138,0),x(f,d+.6*v,g-p,.15,.21,143,137,133,0),x(f,d+.49*v,g+p,.72,.66,149,155,154,0);for(let _ of[2,5,1,5,3,1,3,4,1,4,2,1,5,2,0,3,5,0,4,3,0,2,4,0])a[h++]=_}}for(let u of l)for(let f=0;f<u.count;f++){let d=(u.base+f)*r*3;for(let g=0;g<r*3;g++)a[d+g]+=s*f}return{a:o,ids:a,groups:l,stride:s,triangles:r}}function Id(i,t,e){let n=[];for(let s of[Ce,Oe,Or]){let{a:r,ids:o,groups:a,stride:l,triangles:c}=Hx(e.filter(d=>d.type===s),s),h=t(r.byteLength),u=t(o.byteLength),f=t(Math.max(1,...a.map(d=>d.count*l))*i.point_size());new Float32Array(i.memory.buffer,h,r.length).set(r),new Uint32Array(i.memory.buffer,u,o.length).set(o);for(let d of a)d.v=h+d.base*l*36,d.ii=u+d.base*c*12,d.material=s===Ce?1:s===Oe?3:0,d.scratch=f,d.elements=c*3*d.count,d.limit=s===Ce?2140:s===Oe?3610:1150,n.push(d)}return n}function Pd(i){return"#"+i.toString(16).padStart(6,"0")}var Ld=(i,t)=>typeof OffscreenCanvas<"u"?new OffscreenCanvas(i,t):Object.assign(document.createElement("canvas"),{width:i,height:t});async function Dd(){let i=Uint8Array.from(atob("AGFzbQEAAAABIwVgAAF/YAR/f39/AGAFf39/f38AYAN/f38AYAZ/f39/f38AAwoJAAABAgICAwIEBAUBcAEBAQUDAQARBgkBfwFBgIDAAAsHQgcGbWVtb3J5AgAEYmFzZQAACnBvaW50X3NpemUAAQd0ZXh0dXJlAAIFYmVnaW4AAwZyZW5kZXIABAZyZWxpZWYACAqnNAkIAEHAgsCAAAsEAEEwCykAIABBOGwgAUEDdGoiAUGEgMCAAGogAzYCACABQYCAwIAAaiACNgIAC3cAQQAgADYCnILAgABBACAENgKYgsCAAEEAIAE2AqCCwIAAQQAgAjYCpILAgABBACADNgKogsCAAEEAIAKyQwAAAD+UOAKsgsCAAEEAIAOyQwAAAD+UOAKwgsCAACABQQAgAiADbEECdCIC/AsAIABBACAC/AsACycAQQBBACgCtILAgABBAWo2ArSCwIAAIAAgASACIAMgBBCFgICAAAunDggOfwN9AX8BewZ9AXsFfQF7I4CAgIAAQfAAayIFJICAgIAAAkAgA0UNACAFQegAakEEaiEGIAVB4ABqQQRqIQdBACEIA0AgAkEIaigCACIJQTBsIQogASACQQRqKAIAIgtBMGxqIQwCQCABIAIoAgAiDUEwbGoiDigCLEEAKAK0gsCAACIPRg0AIA4gACANQSRsaiAEEIaAgIAACyABIApqIQoCQCAMKAIsIA9GDQAgDCAAIAtBJGxqIAQQhoCAgAALAkAgCigCLCAPRg0AIAogACAJQSRsaiAEEIaAgIAACwJAIAwoAigiECAOKAIoIhFxIAooAigiEnENACAAIA1BJGxqKgIgIRMCQAJAAkAgBA0AAkACQCAAIAtBJGxqKgIgIhRDAACAP14gE0MAAIA/XmogACAJQSRsaioCICIVQwAAgD9eaiINQQFNDQBBAiENDAELAkAgDUUNAEEBIQ0MAQsCQCAUIBOSIBWSIhNDpptEPF9FDQBBACENDAELQQFBAyATQ2Q7P0BgGyENCyAQIBFyIBJyQQFxDQIgCioCBCAOKgIEIhOTIAwqAgAgDioCACIUk5QgDCoCBCATkyAKKgIAIBSTlF0NAQwDCyAT/AAhDSAQIBFyIBJyQQFxDQELIA4gDCAKIAQgDRCHgICAAAwBCwJAAkAgEUEBcUUNACAFIA42AmhBACEJIAVB4ABqIQtBASERIAYhFgwBCyAFIA42AmBBASEJQQAhESAFQegAaiEWIAchCwsgFiALIBBBAXEiDhsgDDYCACAFQegAaiARIA5qIgxBAnRqIAVB4ABqIAkgDkEBc2pBAnRqIBJBAXEiDhsgCjYCAAJAIAwgDmpBAUcNACAF/Qy4HgU+AAAAAAAAAAAAAAAAIhcgBSgCYCIKKgIMQwAAgD8gCioCCJUiE5QgBSgCaCIMKgIMIhiTQ7geBT4gDCoCCCIZkyIaIBMgGZOVIhSUIBiSIhv9IAEgCioCECATlCAMKgIQIhyTIBSUIBySIh39IAL9CwI4IAUgDzYCXCAFQQA2AlggBSAK/QACGCAM/QACGCIe/eUBIBT9E/3mASAe/eQB/QsCSCAMKgIAIRVBACoCrILAgAAhHyAKKgIAISAgDCoCBCEhQQAqArCCwIAAISIgCioCBCEjIAUgHUNjJ/ZAlDgCQCAFIBtDYyf2QJQ4AjwgBUHjztiHBDYCOCAFICIgISAjICKTIBOUICGTIBSUkkNjJ/ZAlJI4AjQgBSAfIBUgICAfkyATlCAVkyAUlJJDYyf2QJSSOAIwIAUgFyAYIAUoAmQiDCoCDEMAAIA/IAwqAgiVIhOUIBiTIBogEyAZk5UiFJSSIhj9IAEgHCAMKgIQIBOUIByTIBSUkiIc/SAC/QsCCCAFIA82AiwgBUEANgIoIAUgHiAM/QACGCAe/eUBIBT9E/3mAf3kAf0LAhggBSAiICEgDCoCBCAikyATlCAhkyAUlJJDYyf2QJSSOAIEIAUgHyAVIAwqAgAgH5MgE5QgFZMgFJSSQ2Mn9kCUkjgCACAFQePO2IcENgIIIAUgHENjJ/ZAlDgCECAFIBhDYyf2QJQ4AgwgBUEwaiAKIAwgBCANEIeAgIAAIAVBMGogBSAMIAQgDRCHgICAAAwBCyAF/Qy4HgU+AAAAAAAAAAAAAAAAIh4gBSgCYCIMKgIMQwAAgD8gDCoCCJUiE5QiGCAFKAJoIgoqAgwiFZNDuB4FPiAKKgIIIhSTIBMgFJOVIhSUIBWSIhz9IAEgDCoCECATlCIZIAoqAhAiFZMgFJQgFZIiGv0gAv0LAjggBSAPNgJcIAVBADYCWCAFIAz9AAIYIhcgCv0AAhgiJP3lASAU/RP95gEgJP3kAf0LAkggCioCACEhQQAqAqyCwIAAIRUgDCoCACEbIAoqAgQhIkEAKgKwgsCAACEfIAwqAgQhHSAFIBpDYyf2QJQ4AkAgBSAcQ2Mn9kCUOAI8IAVB487YhwQ2AjggBSAfICIgHSAfkyATlCIcICKTIBSUkkNjJ/ZAlJI4AjQgBSAVICEgGyAVkyATlCIiICGTIBSUkkNjJ/ZAlJI4AjAgBSAeIBggBSgCbCIKKgIMIhSTQ7geBT4gCioCCCIhkyATICGTlSITlCAUkiIU/SABIBkgCioCECIhkyATlCAhkiIh/SAC/QsCCCAFIA82AiwgBUEANgIoIAUgFyAK/QACGCIe/eUBIBP9E/3mASAe/eQB/QsCGCAFIB8gHCAKKgIEIhiTIBOUIBiSQ2Mn9kCUkjgCBCAFIBUgIiAKKgIAIh+TIBOUIB+SQ2Mn9kCUkjgCACAFQePO2IcENgIIIAUgIUNjJ/ZAlDgCECAFIBRDYyf2QJQ4AgwgBUEwaiAFIAwgBCANEIeAgIAACyACQQxqIQIgCEEDaiIIIANJDQALCyAFQfAAaiSAgICAAAuEBQQBfwt9A38CeyAAQQAoArSCwIAANgIsQQAoApiCwIAAIgMqAiwhBCADKgIoIQUgAyoCJCEGIAMqAiAhByADKgIcIQggAyoCGCEJIAAgAyoCECABKgIEIAMqAgSTIgqUIAMqAgwgASoCACADKgIAkyILlJIgAyoCFCABKgIIIAMqAgiTIgyUkiADKgIwIg2UIg44AgAgACAIIAqUIAkgC5SSIAcgDJSSIA2MlCIHOAIEIAAgDkEAKgKsgsCAACIIIAUgCpQgBiALlJIgBCAMlJIiCowiC5RdQQF0IApDuB4FPl0iD3IgDiAIIAqUXkECdHIgB0EAKgKwgsCAACIFIAqUXkEEdHIgByAFIAuUXUEDdHIgCiADKgI0IgtDPQqXP5ReQQV0cjYCKEMAAAAAIQRDAAAAAEMAAIA/QwAAAAAgCiALQ9ejsD+UlSILQwAAgD9eQQFxIhAbIAtDAAAAAF0iERsiDCAMIAsgEBsgERsiC0Ncj0K/lEOuR+E/kiALlCELQ+F6lD4hDAJAAkACQCACQX5qDgIBAAILIAEqAiBDAACAQV0NAUMK1yM/IQwLIAMqAjggDJQhBAsgASoCICEGIAP9XQI8IRIgAf1dAhQhEyADKgJEIQkgASoCHCEMIAD9DAAAAAAAAAAAAAAAAAAAAAAgCv0gACABKgIMIg39IAEgASoCECAEkiIE/SAC/QsCCCAAIBMgEiAT/eUBIAv9E/3mAf3kASAMIAkgDJMgC5SS/SACIAb9IAP9CwIYAkAgDw0AIABDAACAPyAKlSIKOAIIIAAgBCAKlDgCECAAIA0gCpQ4AgwgACAKIAeUIAWSOAIEIAAgCiAOlCAIkjgCAAsLkh4RBX8BfQN/AX0Cfwl9AnsBfQl7AX8IfQR/AX0GfwR9AX8BfQJAQQAoAqiCwIAAIgUgACABIAAqAgQgASoCBF4iBhsiByACIAcqAgQgAioCBF4iCBsiCSoCBCIKQwAAAL+SjfwAIgsgBSALSBsiDCACIAcgCBsiAiABIAAgBhsiASABKgIEIAIqAgReIgcbIg0qAgQiDkMAAAC/ko38ACIAQQAgAEEAShsiD0wNACABIAIgBxsiECoCACIRIA0qAgAiEpMiEyAKIA6TIhSUIBAqAgQiFSAOkyIWIAkqAgAiFyASkyIYlJMiGYtDrkdhPV0NACAJ/QACGCAN/QACGCIa/eUBIhtDAACAPyAZlSIcIBOU/RMiHf3mASAQ/QACGCAa/eUBIh4gHCAYjJT9EyIf/eYB/eQBISAgCf0AAggiISAN/QACCCIa/eUBIiIgHf3mASAQ/QACCCIjIBr95QEiJCAf/eYB/eQBISUgGyAcIBaMlP0TIh/95gEgHiAcIBSU/RMiG/3mAf3kASEdICIgH/3mASAkIBv95gH95AEhHkMAAFhCQwAANEJDAACiQiADQQNGGyADQQFGG0EAKAKYgsCAACICKgIwICMgGv3kASAh/eQB/R8AlJUiHEMAAOA/XiAcQ5qZaUBeaiAcQzMz80BeaiAcQwAAaEFeaiAcQwAA8EFeaiAcQwAAeEJeaiEAIA8gDCAVQwAAAL+SjfwAIgEgDCABSRsgDyABShshJiAYIBSVIScCQCADDQBDNIC3O0MXt9E6Q2UZ4jsgBEECRiIIGyAEQQFGIgEbIShDAAAGQ0MAAPxCQwAAF0MgCBsgARshKSAXIBGTIAogFZOVISpBBCABIAgbQThsIABBA3QiAWoiB0GEgMCAAGooAgAiCUF/aiEDIAdBgIDAgABqKAIAIQsgCbIhFEMAAAA/IA6TIStDAAAAPyASkyEsIBMgFpUhLUMAAIA/IAIqAjQiCpUhFyAKQ2ZmJj+UIS4gAEEEIABBBEkbQQN0IgBB9IHAgABqKAIAIi9Bf2ohMCABQbiAwIAAaigCACExIABB8IHAgABqKAIAITIgL0EFbLIhM0EAKAKcgsCAACE0QQAoAqCCwIAAITVBACgCpILAgAAhNkEBIQEDQAJAICYgDCABQQFxIjcbIjggDyAmIDcbIjlMDQAgLSAqIDcbIgogJyAZQwAAAABeIgEbITogJyAKIAEbITsgObJDAAAAP5IiHCANIBAgNxsiACoCBJMgCpQgACoCAJIiCiAcIA6TICeUIBKSIhwgARshPCAcIAogARshPSA2IDlsIT4DQAJAID1DAAAAv5KN/AAiAUEAIAFBAEobIgEgNiA8QwAAAL+SjfwAIgAgNiAASBsiAE4NACAgICsgObKS/RMiGv3mASAdICwgAbOS/RMiH/3mASAN/QACGP3kAf3kASEbICUgGv3mASAeIB/95gEgDf0AAgj95AH95AEhGiA2IDlsIgcgAWohAiAHIABqIQcgNCABID5qQQJ0IgFqIQAgNSABaiEBA0ACQCAa/R8AIhMgASoCAF8NAEMAAIA/IBOVIgogF5QiFkMAAKC/lEMAAIA/kiIVQwAAAABdIQUgCyADIAogGv0fAoyUIhggFJSO/ABxIAlsIAMgCiAa/R8BlCIRIBSUjvwAcWpBAnQiBmotAAGzICmTICiUIRwCQCAEQQNHDQAgMSAGai0AAUH6fmqyQzSAtzuUIByTQwAAgD9DAAAAACAb/R8DIj8gP0MAAAAAXRsiPyA/QwAAgD9eG5QgHJIhHAtDAAAAACAVIAUbIRUCQCAIDQAgCkMAALBBYA0AIApDC7wyuZRDj8J1O5IgMiAwIBggM5SO/ABxIC9sQQJ0aiAwIBEgM5SO/ABxQQJ0ai0AAUHzfmqylCAckiEcC0PNzEw9IBwgFZRDAACAP5IiHCAcQ83MTD1dG/0TIBv95gH9+AEiHyAf/YUBIh8gH/1m/RsAIQUCQAJAIAogLl9FDQAgBUGAgIB4ciEFDAELIAVB////B3FDAAAAAEMAAIA/QwAAAABDPQo3QCAWQz0KN0CUkyIKQwAAgD9eQQFxIgUbIApDAAAAAF0iBhsiHCAcIAogBRsgBhtDAAB/Q5T8AEEYdHIhBQsgASATOAIAIAAgBTYCAAsgAEEEaiEAIAFBBGohASAdIBv95AEhGyAeIBr95AEhGiACQQFqIgIgB0gNAAsLIDwgOpIhPCA9IDuSIT0gPiA2aiE+IDlBAWoiOSA4Rw0ACwtBACEBIDcNAAwCCwsCQCADQQFHDQAgFyARkyAKIBWTlSE9QwAAAD8gDpMhP0MAAAA/IBKTITwgEyAWlSE6QwAAgD8gAioCNCIKlSEoIApDZmYmP5QhKSAAQQN0IgFB9IDAgABqKAIAIgZBf2ohAyABQfCAwIAAaigCACEIIAayIhOMIRRBACgCnILAgAAhMkEAKAKggsCAACE2QQAoAqSCwIAAIQkgBEEQSCELQQEhAQNAAkAgJiAMIAFBAXEiORsiMSAPICYgORsiBEwNACA6ID0gORsiCiAnIBlDAAAAAF4iARshLiAnIAogARshMyAEskMAAAA/kiIcIA0gECA5GyIAKgIEkyAKlCAAKgIAkiIKIBwgDpMgJ5QgEpIiHCABGyEYIBwgCiABGyERIAkgBGwhLwNAAkAgEUMAAAC/ko38ACIBQQAgAUEAShsiASAJIBhDAAAAv5KN/AAiACAJIABIGyIATg0AICAgPyAEspL9EyIa/eYBIB0gPCABs5L9EyIf/eYBIA39AAIY/eQB/eQBIRsgJSAa/eYBIB4gH/3mASAN/QACCP3kAf3kASEaIAkgBGwiByABaiECIAcgAGohByAyIAEgL2pBAnQiAWohACA2IAFqIQEDQAJAIBr9HwAiCiABKgIAXw0AIAggAyAa/R8CIBSUQwAAgD8gCpUiHJSO/ABxIAZsQQJ0aiADIBwgE5QgGv0fAZSO/ABxQQJ0aigCACIFQX9KDQBDAAAAACAcICiUIhZDAACgv5RDAACAP5IiFSAVQwAAAABdGyEVAkACQCALDQBDAACAP0MAAAAAIAVBCHZB/wFxQfV+arJDWDm0PJQiFyAXQwAAAABdGyIXIBdDAACAP14bQ3sULj+UIAVB/wFxQYB/arJD0ETYOpSSIBWU/RP9DAAAdEMAAH9DAAB/QwAAAAAgG/3lAf3mASAb/eQBIR8MAQsgFUMnoIk7lP0TIAVB////B3H9Ef2JAf2pAf37Af3mAUMAAIA/IBWT/RP95AEgG/3mASEfCyAf/fgBIh8gH/2FASIfIB/9Zv0bACEFAkACQCAcIClfRQ0AIAVBgICAeHIhBQwBCyAFQf///wdxQwAAAABDAACAP0MAAAAAQz0KN0AgFkM9CjdAlJMiHEMAAIA/XkEBcSIFGyAcQwAAAABdIjAbIhUgFSAcIAUbIDAbQwAAf0OU/ABBGHRyIQULIAEgCjgCACAAIAU2AgALIABBBGohACABQQRqIQEgHSAb/eQBIRsgHiAa/eQBIRogAkEBaiICIAdIDQALCyAYIC6SIRggESAzkiERIC8gCWohLyAEQQFqIgQgMUcNAAsLQQAhASA5DQAMAgsLIANBAkYiASAEQQ9KciEIIBcgEZMgCiAVk5UhPSADQQNGIARBEEhxIQlB4AFBqAEgARsgAEEDdGoiAUGEgMCAAGooAgAiBkF/aiELIAZBAnUiAEEDIARBAnVrbCEwIAAgBEEDcWwhLyABQYCAwIAAaigCACEEIAayIhWMIShDAAAAPyAOkyE/QwAAAD8gEpMhPCATIBaVITpDAACAPyACKgI0IgqVIRYgCkNmZiY/lCEYQQAoApyCwIAAIT5BACgCoILAgAAhOEEAKAKkgsCAACExQQEhAQNAAkAgJiAMIAFBAXEiNBsiOSAPICYgNBsiMkwNACA6ID0gNBsiCiAnIBlDAAAAAF4iARshLiAnIAogARshMyAyskMAAAA/kiIcIA0gECA0GyIAKgIEkyAKlCAAKgIAkiIKIBwgDpMgJ5QgEpIiHCABGyEpIBwgCiABGyEXIDEgMmwhNgNAAkAgF0MAAAC/ko38ACIBQQAgAUEAShsiASAxIClDAAAAv5KN/AAiACAxIABIGyIATg0AICAgPyAyspL9EyIa/eYBIB0gPCABs5L9EyIf/eYBIA39AAIY/eQB/eQBIRsgJSAa/eYBIB4gH/3mASAN/QACCP3kAf3kASEaIDEgMmwiByABaiECIAcgAGohAyA+IAEgNmpBAnQiAWohACA4IAFqIQEDQAJAIBr9HwAiCiABKgIAXw0AQwAAgD8gCpUiHCAa/R8ClCETIBwgGv0fAZQhFAJAAkAgCUUNACAwIBOOIBOTQxBYeT6UQwisfD6SIBWU/ABqIQcgLyAUIBSOk0MQWHk+lEP0/VQ7kiAVlPwAaiEFDAELIAsgEyAolI78AHEhByALIBQgFZSO/ABxIQULQwAAAAAgHCAWlCIUQwAAoL+UQwAAgD+SIhMgE0MAAAAAXRshEyAEIAcgBmxBAnRqIAVBAnRqKAIAIQcCQAJAIAhFDQBDAACAP0MAAAAAIAdBCHZB/wFxQfV+arJDWDm0PJQiESARQwAAAABdGyIRIBFDAACAP14bQ3sULj+UIAdB/wFxQYB/arJD0ETYOpSSIBOU/RP9DAAAdEMAAH9DAAB/QwAAAAAgG/3lAf3mASAb/eQBIR8MAQsgE0M7x4A7lP0TIAdB////B3H9Ef2JAf2pAf37Af3mAUMAAIA/IBOT/RP95AEgG/3mASEfCyAf/fgBIh8gH/2FASIfIB/9Zv0bACEHAkACQCAcIBhfRQ0AIAdBgICAeHIhBwwBCyAHQf///wdxQwAAAABDAACAP0MAAAAAQz0KN0AgFEM9CjdAlJMiHEMAAIA/XkEBcSIHGyAcQwAAAABdIgUbIhMgEyAcIAcbIAUbQwAAf0OU/ABBGHRyIQcLIAEgCjgCACAAIAc2AgALIABBBGohACABQQRqIQEgHSAb/eQBIRsgHiAa/eQBIRogAkEBaiICIANIDQALCyApIC6SISkgFyAzkiEXIDYgMWohNiAyQQFqIjIgOUcNAAsLQQAhASA0DQALCwuJAQEBf0EAQQAoArSCwIAAQQFqNgK0gsCAAAJAAkAgBUUNACAFQf//A0YNAQNAIAAgASACIAQgBWgiA0ECdGooAgAiBkECdGogBCAFIAN2QX9zaCADaiIDQQJ0aigCACAGa0EAEIWAgIAAQX8gA3QgBXEiBQ0ACwsPCyAAIAEgAiADQQAQhYCAgAAL"),e=>e.charCodeAt(0)),{instance:t}=await WebAssembly.instantiate(i);return t.exports}var ul=class{constructor(t,e){this.canvas=t,this.g=t.getContext("2d",{alpha:!1,desynchronized:!0}),this.layer=Ld(1,1),this.ctx=this.layer.getContext("2d"),this.api=e,this.point={},this.projected={},this.items=[],this.mem=e.memory}init(t,e,n){let{api:s}=this,{info:r,world:o,shade:a,maps:l}=t;this.info=r,this.world=o,this.pilot=new hl(e,n),this.sky=t.sky,this.skyColor=Pd(r.zenith),this.mist=Pd(r.haze),this.horizon=[.492,.418,.441,.585,.545,.57,.401,.503][r.id],this.lights=r.sun,this.tint=r.id===7?"#c3e2ff":"#f9f5ff";let c=s.base(),h=v=>{let m=c;return c+=v+15&-16,c>s.memory.buffer.byteLength&&s.memory.grow(Math.ceil((c-s.memory.buffer.byteLength)/65536)),m},u=t.mesh||Vs(o.relief,a);Rd(s,h,u,t.photo,r,o.water,this),this.tiles=new Bs(u.patches,u.xyz,{orderOnly:!0}),this.objects=Id(s,h,t.features);let f=Ld(1024,1024),d=f.getContext("2d",{willReadFrequently:!0});d.globalCompositeOperation="copy",d.imageSmoothingQuality="high";let g=0;for(let v of[0,1,4,5,3]){let m=l[v];for(let p=0;p<=6;p++){let y=1024>>p;d.drawImage(m,0,0,y,y);let x=h(y*y*4);new Uint8Array(s.memory.buffer,x,y*y*4).set(d.getImageData(0,0,y,y).data),s.texture(g,p,x,y)}g++}f.width=f.height=1,this.eye=h(72),this.color=c,this.w=this.h=0}resize(t,e){if(this.w===t&&this.h===e)return;this.w=this.canvas.width=this.layer.width=t,this.h=this.canvas.height=this.layer.height=e,this.depth=this.color+t*e*4;let n=this.depth+t*e*4,{mem:s}=this;n>s.buffer.byteLength&&s.grow(Math.ceil((n-s.buffer.byteLength)/65536)),this.view=new Float32Array(s.buffer,this.eye,18),this.z=new Float32Array(s.buffer,this.depth,t*e),this.frame=new ImageData(new Uint8ClampedArray(s.buffer,this.color,t*e*4),t,e)}backdrop(t,e){let n=this.w,s=this.h,r=this.g,o=t.focal*s,a=this.info.id,l=et(t.pitch,-1.3,1.3),h=a===3||a===5?1.6:a===2?1.19:1.045,u=1/Math.max(.78,Math.cos(l)),f=Math.PI*o*u,d=o/h*u,g=this.horizon+.055*(e.y-this.world.lz.y)/this.world.site.drop,v=Math.atan2(Math.sin(t.yaw),Math.cos(t.yaw)),m=f*(.5+v/Math.PI),p=d*(1-g-h*l);r.fillStyle=t.pitch<-.5?this.mist:this.skyColor,r.fillRect(0,0,n,s),r.save(),r.translate(n*.5,s*.5),r.rotate(-t.bank),r.drawImage(this.sky,-m,-p,f+.5,d),r.scale(-1,1),m<Math.max(n,s)&&r.drawImage(this.sky,m,-p,f+.75,d),f-m<Math.max(n,s)&&r.drawImage(this.sky,m-f*2,-p,f+.75,d),r.scale(-1,1);let y=r.createLinearGradient(0,d*.57-p,0,d*.969-p);if(y.addColorStop(0,this.mist+"00"),y.addColorStop(1,this.mist),r.fillStyle=y,r.fillRect(-2*n,d*.57-p,n*4,s*3+d),p<.75*s){let x=r.createLinearGradient(0,-p,0,d*.152-p);x.addColorStop(0,this.skyColor),x.addColorStop(1,this.skyColor+"00"),r.fillStyle=x,r.fillRect(-n,-p-1,n*2,d*.154)}r.restore()}draw(t,e,n,s,r,o){this.resize(n,s);let{g:a,api:l,view:c,tiles:h,info:u}=this;c[0]=e.x,c[1]=e.y,c[2]=e.z,c[3]=e.rx,c[4]=e.ry,c[5]=e.rz,c[6]=e.ux,c[7]=e.uy,c[8]=e.uz,c[9]=e.fx,c[10]=e.fy,c[11]=e.fz,c[12]=s*e.focal,c[13]=6150,c[14]=r,c[15]=u.haze>>>16,c[16]=u.haze>>8&255,c[17]=u.haze&255,h.refresh(e),l.begin(this.color,this.depth,n,s,this.eye);for(let f of h.order){if(!f.mask)continue;let d=this.indices[f.key];l.relief(f.v,this.scratch,d.addr,d.n,d.spans,f.mask)}for(let f of this.objects){let d=f.x-e.x,g=f.y-e.y,v=f.z-e.z;Hs(f,d,g,v)>f.limit||!Za(f,e,d,g,v,0)||l.render(f.v,f.scratch,f.ii,f.elements,f.material)}this.backdrop(e,t),this.ctx.putImageData(this.frame,0,0),a.drawImage(this.layer,0,0),this.paintLanding(t,e),this.pilot.draw(a,t,e,n,s,r,o)}paintLanding(t,e){let{lz:n}=this.world,s=this.w,r=this.h,o=this.g,a=ai(e,n.x,n.y+.088,n.z,s,r,this.projected);if(a.d<1||a.d>3850||a.x<-.5*s||a.x>s*1.5||a.y<-.7*r||a.y>1.6*r)return;let l=this.z[et(a.y|0,0,r-1)*s+et(a.x|0,0,s-1)];if(l>0&&1/l<a.d-22)return;let c=e.focal*r/a.d;o.save(),o.translate(a.x,a.y),o.rotate(-e.bank),o.scale(c,c*et((e.y-n.y)/a.d,.02,1.25)),o.fillStyle="#ef5522",o.strokeStyle="#fff",o.lineWidth=2,o.beginPath(),o.arc(0,0,9,0,Math.PI*2),o.fill(),o.stroke(),o.beginPath(),o.arc(0,0,20,0,Math.PI*2),o.stroke(),o.fillStyle="#fff";for(let h=0;h<4;h++)o.fillRect(-1,45,2,16),o.rotate(Math.PI*.5);o.restore()}dispose(){this.pilot?.dispose(),this.layer.width=1,this.world=null}};/*!
fflate - fast JavaScript compression/decompression
<https://101arrowz.github.io/fflate>
Licensed under MIT. https://github.com/101arrowz/fflate/blob/master/LICENSE
version 0.8.2
*/var ln=Uint8Array,Ys=Uint16Array,Gx=Int32Array,Ud=new ln([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0,0,0,0]),Fd=new ln([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,0,0]),Wx=new ln([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]),Nd=function(i,t){for(var e=new Ys(31),n=0;n<31;++n)e[n]=t+=1<<i[n-1];for(var s=new Gx(e[30]),n=1;n<30;++n)for(var r=e[n];r<e[n+1];++r)s[r]=r-e[n]<<5|n;return{b:e,r:s}},zd=Nd(Ud,2),kd=zd.b,Xx=zd.r;kd[28]=258,Xx[258]=28;var Od=Nd(Fd,0),qx=Od.b,QS=Od.r,mh=new Ys(32768);for(te=0;te<32768;++te)si=(te&43690)>>1|(te&21845)<<1,si=(si&52428)>>2|(si&13107)<<2,si=(si&61680)>>4|(si&3855)<<4,mh[te]=((si&65280)>>8|(si&255)<<8)>>1;var si,te,Hr=(function(i,t,e){for(var n=i.length,s=0,r=new Ys(t);s<n;++s)i[s]&&++r[i[s]-1];var o=new Ys(t);for(s=1;s<t;++s)o[s]=o[s-1]+r[s-1]<<1;var a;if(e){a=new Ys(1<<t);var l=15-t;for(s=0;s<n;++s)if(i[s])for(var c=s<<4|i[s],h=t-i[s],u=o[i[s]-1]++<<h,f=u|(1<<h)-1;u<=f;++u)a[mh[u]>>l]=c}else for(a=new Ys(n),s=0;s<n;++s)i[s]&&(a[s]=mh[o[i[s]-1]++]>>15-i[s]);return a}),Gr=new ln(288);for(te=0;te<144;++te)Gr[te]=8;var te;for(te=144;te<256;++te)Gr[te]=9;var te;for(te=256;te<280;++te)Gr[te]=7;var te;for(te=280;te<288;++te)Gr[te]=8;var te,Bd=new ln(32);for(te=0;te<32;++te)Bd[te]=5;var te;var Yx=Hr(Gr,9,1);var Zx=Hr(Bd,5,1),dh=function(i){for(var t=i[0],e=1;e<i.length;++e)i[e]>t&&(t=i[e]);return t},wn=function(i,t,e){var n=t/8|0;return(i[n]|i[n+1]<<8)>>(t&7)&e},ph=function(i,t){var e=t/8|0;return(i[e]|i[e+1]<<8|i[e+2]<<16)>>(t&7)},Jx=function(i){return(i+7)/8|0},$x=function(i,t,e){return(t==null||t<0)&&(t=0),(e==null||e>i.length)&&(e=i.length),new ln(i.subarray(t,e))};var Kx=["unexpected EOF","invalid block type","invalid length/literal","invalid distance","stream finished","no stream handler",,"no callback","invalid UTF-8 data","extra field too long","date not in range 1980-2099","filename too long","stream finishing","invalid zip data"],Tn=function(i,t,e){var n=new Error(t||Kx[i]);if(n.code=i,Error.captureStackTrace&&Error.captureStackTrace(n,Tn),!e)throw n;return n},jx=function(i,t,e,n){var s=i.length,r=n?n.length:0;if(!s||t.f&&!t.l)return e||new ln(0);var o=!e,a=o||t.i!=2,l=t.i;o&&(e=new ln(s*3));var c=function(Ot){var he=e.length;if(Ot>he){var P=new ln(Math.max(he*2,Ot));P.set(e),e=P}},h=t.f||0,u=t.p||0,f=t.b||0,d=t.l,g=t.d,v=t.m,m=t.n,p=s*8;do{if(!d){h=wn(i,u,1);var y=wn(i,u+1,3);if(u+=3,y)if(y==1)d=Yx,g=Zx,v=9,m=5;else if(y==2){var T=wn(i,u,31)+257,A=wn(i,u+10,15)+4,C=T+wn(i,u+5,31)+1;u+=14;for(var M=new ln(C),b=new ln(19),R=0;R<A;++R)b[Wx[R]]=wn(i,u+R*3,7);u+=A*3;for(var L=dh(b),D=(1<<L)-1,z=Hr(b,L,1),R=0;R<C;){var F=z[wn(i,u,D)];u+=F&15;var x=F>>4;if(x<16)M[R++]=x;else{var k=0,q=0;for(x==16?(q=3+wn(i,u,3),u+=2,k=M[R-1]):x==17?(q=3+wn(i,u,7),u+=3):x==18&&(q=11+wn(i,u,127),u+=7);q--;)M[R++]=k}}var N=M.subarray(0,T),J=M.subarray(T);v=dh(N),m=dh(J),d=Hr(N,v,1),g=Hr(J,m,1)}else Tn(1);else{var x=Jx(u)+4,_=i[x-4]|i[x-3]<<8,S=x+_;if(S>s){l&&Tn(0);break}a&&c(f+_),e.set(i.subarray(x,S),f),t.b=f+=_,t.p=u=S*8,t.f=h;continue}if(u>p){l&&Tn(0);break}}a&&c(f+131072);for(var tt=(1<<v)-1,lt=(1<<m)-1,mt=u;;mt=u){var k=d[ph(i,u)&tt],Et=k>>4;if(u+=k&15,u>p){l&&Tn(0);break}if(k||Tn(2),Et<256)e[f++]=Et;else if(Et==256){mt=u,d=null;break}else{var kt=Et-254;if(Et>264){var R=Et-257,Ut=Ud[R];kt=wn(i,u,(1<<Ut)-1)+kd[R],u+=Ut}var Y=g[ph(i,u)&lt],K=Y>>4;Y||Tn(3),u+=Y&15;var J=qx[K];if(K>3){var Ut=Fd[K];J+=ph(i,u)&(1<<Ut)-1,u+=Ut}if(u>p){l&&Tn(0);break}a&&c(f+131072);var pt=f+kt;if(f<J){var Ct=r-J,xt=Math.min(J,pt);for(Ct+f<0&&Tn(3);f<xt;++f)e[f]=n[Ct+f]}for(;f<pt;++f)e[f]=e[f-J]}}t.l=d,t.p=mt,t.b=f,t.f=h,d&&(h=1,t.m=v,t.d=g,t.n=m)}while(!h);return f!=e.length&&o?$x(e,0,f):e.subarray(0,f)};var Qx=new ln(0);var ty=function(i){(i[0]!=31||i[1]!=139||i[2]!=8)&&Tn(6,"invalid gzip data");var t=i[3],e=10;t&4&&(e+=(i[10]|i[11]<<8)+2);for(var n=(t>>3&1)+(t>>4&1);n>0;n-=!i[e++]);return e+(t&2)},ey=function(i){var t=i.length;return(i[t-4]|i[t-3]<<8|i[t-2]<<16|i[t-1]<<24)>>>0};function Vd(i,t){var e=ty(i);return e+8>i.length&&Tn(6,"invalid gzip data"),jx(i.subarray(e,-8),{i:2},t&&t.out||new ln(ey(i)),t&&t.dictionary)}var ny=typeof TextDecoder<"u"&&new TextDecoder,iy=0;try{ny.decode(Qx,{stream:!0}),iy=1}catch{}var es=new Map;function Hd(i,t){for(let e of es.keys())e!==i&&!el.includes(e)&&!t.includes(e)&&es.delete(e)}function fl(i){if(!es.has(i)){let t=new Promise((e,n)=>{let s=new Image;s.decoding="async",s.onload=async()=>{s.decode&&await s.decode().catch(()=>{}),e(s)},s.onerror=()=>{es.get(i)===t&&es.delete(i),n(Error("Could not load "+i))},s.src=kn(i)});es.set(i,t)}return es.get(i)}async function sy(i){if(globalThis.packed?.[i]){let e=atob(globalThis.packed[i].split(",")[1]),n=new Uint8Array(e.length);for(let s=0;s<e.length;s++)n[s]=e.charCodeAt(s);return n}let t=await fetch(kn(i));if(!t.ok)throw Error("Site data "+t.status);return new Uint8Array(await t.arrayBuffer())}async function Gd(i){let t=await sy(pd(i)),e;if(t[0]===87)e=t;else if(typeof DecompressionStream=="function"){let r=new Blob([t]).stream().pipeThrough(new DecompressionStream("gzip"));e=new Uint8Array(await new Response(r).arrayBuffer())}else e=Vd(t);let{dem:n,shade:s}=Oh(e,i);return{world:jr(new hs(i),new ls(n)),shade:s}}function Wd(i,t,e){let n=Sn[i],s=jr(new hs(i),new ls(t)),r=Vs(s.relief,e),{features:o,paths:a}=rh(s,e),l=lh(s,o,a,n);return{world:s,features:o,mesh:r,photo:l,info:n}}var ry={guide:"M3 18V5q4-2 9 .2 5-2.2 9-.2v13q-4-1.8-9 .5Q7 16.2 3 18ZM12 5v13M6 9h3m6 0h3",sound:"M11 4 5 9H2v6h3l6 5zM15 8c2.5 2 2.5 6 0 8M18 5c4.5 4 4.5 10 0 14",muted:"M11 4 5 9H2v6h3l6 5zM16 9l6 6m0-6-6 6",settings:"M9.6 4.4 10.4 2h3.2l.8 2.4 2.7 1.5 2.5-.5 1.7 2.8-1.7 1.9v3.8l1.7 1.9-1.7 2.8-2.5-.5-2.7 1.5-.8 2.4h-3.2l-.8-2.4-2.7-1.5-2.5.5-1.7-2.8 1.7-1.9v-3.8L2.7 8.2l1.7-2.8 2.5.5zM15.5 12a3.5 3.5 0 1 0-7 0 3.5 3.5 0 0 0 7 0",expand:"M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5",collapse:"M3 8h5V3m8 0v5h5M3 16h5v5m8 0v-5h5",back:"M11 4 3 12l8 8M3 12h18",arrow:"M14 5l7 7-7 7M3 12h18",right:"M9 5l7 7-7 7",close:"M5 5l14 14M19 5 5 19",suit:"M8 3 2 6v8l5-3v10l5-4 5 4V11l5 3V6l-6-3c-.6 4-7.4 4-8 0ZM12 7v10",book:"M4 6a3 3 0 0 1 3-3h13v14H7a3 3 0 0 0-3 3ZM4 18q0 3 3 3h13M9 7h7m-7 4h4",mountain:"M2 19 9 5l4 7 3-5 6 12zM6.2 10.6 9 13l2.8-2.4",pilot:"M6 18C1 9 6 3 12 3s11 6 6 15l-6 3zM4 9h16l-3 5H7z",perspective:"M12 2 1.8 7.7 12 13.6l10.2-5.9ZM2 12l10 6 10-6M2 16l10 6 10-6",camera:"M8 6l2-3h4l2 3h4q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V8q0-2 2-2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0",hud:"M3 9V4h5M21 9V4h-5M3 15v5h5m13-5v5h-5M7 12h3m4 0h3m-5 3v-1",agl:"M12 3v14m-4-9 4-5 4 5m-8 5 4 4 4-4M3 21h18",descend:"M12 3v17m-7-7 7 7 7-7",chute:"M2 12a10 10 0 1 1 20 0q-3-2-6.5 0-3.5-2-7 0Q5 10 2 12Zm0 0 10 9 10-9M8.5 12q-.3-7 3.5-10 3.8 3 3.5 10L12 21z",wind:"M3 8h10a3 3 0 1 0-3-3M2 12h18a2 2 0 1 0-2-2M4 16h10a3 3 0 1 1-3 3",launch:"M3 8l7-2 11-4-4 12-2 7-4-8-8-5Zm8 5L21 2",retry:"M3 4v6h6M3.5 10a9 9 0 1 1 .5 6",home:"M3 10 12 3l9 7v11h-6v-7H9v7H3Z",check:"M3 12l6 6L21 5",landmark:"M12 22Q4 14 4 9a8 8 0 1 1 16 0q0 5-8 13ZM12 6a3 3 0 1 0 0 6 3 3 0 0 0 0-6",globe:"M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0Zm0 0h20M12 2a15 15 0 0 0 0 20 15 15 0 0 0 0-20Z",watch:"M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM10 10l5 2.6-5 2.6z",compass:"M2 12a10 10 0 1 1 20 0 10 10 0 1 1-20 0ZM8 16l2.1-6L16 8l-2.1 6z",hand:"M4 12q-1-2 1-2l3 2V5a1.5 1.5 0 0 1 3 0V3a1.5 1.5 0 0 1 3 0v2a1.5 1.5 0 0 1 3 0v3a1.5 1.5 0 0 1 3 0v6q0 7-7 7t-9-9Z"},Xd={wing:"M0 4h8l4 6 4-6h8l-3 4h-4l-5 10L7 8H3zM3 10h3l2 4H6zm18 0h-3l-2 4h2zM12 3a2 2 0 1 0 0 4 2 2 0 1 0 0-4Z",pause:"M5 3h5v18H5zm9 0h5v18h-5z",play:"M5 2l16 10L5 22z",direction:"m12 1 9 21-9-5-9 5Z"};function Re(i){return'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" '+(Xd[i]?'fill="currentColor"':'fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"')+'><path d="'+(Xd[i]||ry[i]||"")+'"/></svg>'}function qd(i){for(let t of i.querySelectorAll("[data-icon]"))t.innerHTML=Re(t.dataset.icon)}var ht=i=>document.getElementById(i),Ei=i=>Math.round(i).toLocaleString("en-US"),Yd=i=>String(i).padStart(2,"0"),Ai=i=>Yd(Math.floor(i/60))+":"+Yd(Math.floor(i%60)),Zs=i=>i>=1e3?(i/1e3).toFixed(2)+" km":Math.round(i)+" m",Zd=i=>(i*180/Math.PI%360+360)%360,dl=(i,t)=>{i.hidden===t&&(i.hidden=!t)},qe=(i,t)=>{let e=ht(i),n=String(t);e.textContent!==n&&(e.textContent=n)};function oy(i,t){i.style.transform="rotate("+t.toFixed(1)+"deg)"}var Jd={exit:"",flight:"",stall:"\uC2E4\uC18D  \xB7  \uC2A4\uD2F1\uC744 \uC911\uB9BD\uC73C\uB85C",recover:"\uAE30\uB958 \uD68C\uBCF5",deploy:"\uB099\uD558\uC0B0 \uC804\uAC1C",canopy:"\uC88C\uC6B0\uB85C \uCC29\uC9C0 \uC9C0\uC810 \uC870\uC815",crash:"",landed:""},pl=class{constructor(){this.p={},this.time=0,this.message="",this.stamp=0,this.stalled=!1}notify(t,e=1.7,n=""){let s=ht("beacon");s.hidden=!t,s.textContent=t,s.className=n,this.message=t,this.time=e}reset(t,e,n,s){this.notify(""),this.stamp=0,this.flareTip=!1,this.lastChance=!1,this.mid=!1,this.stalled=!1,this.lastPhase="",ht("hud").dataset.phase=n==="ready"?"ready":"exit",ht("hud").classList.remove("low"),this.world=t,this.cadence=0,this.sync(e),ht("takeoff").hidden=n!=="ready",ht("deploy").hidden=!0,this.markerVisible=!1,ht("aim").hidden=!0,ht("way").hidden=!0,ht("tape").hidden=n!=="replay",ht("edge-name").textContent=t.site.name,ht("edge-alt").textContent=Ei(t.site.altitude)+" m";let r=t.wind(0,t.exit.y,-174,0);ht("edge-wind").innerHTML=Re("wind")+Math.hypot(r.x,r.z).toFixed(1)+" m/s";let o=s.touched?"\uC67C\uCABD \uC2A4\uD2F1":"\uBC29\uD5A5\uD0A4";ht("launch-tip").textContent=o+(e.reverse?" \uC544\uB798\uB85C \uAE09\uAC15\uD558 \xB7 \uC704\uB85C \uC0C1\uC2B9":" \uC704\uB85C \uAE09\uAC15\uD558 \xB7 \uC544\uB798\uB85C \uC0C1\uC2B9");let a=n==="replay";ht("pause").innerHTML=Re(a?"close":"pause"),ht("pause").setAttribute("aria-label",a?"\uB9AC\uD50C\uB808\uC774 \uB2EB\uAE30":"\uC77C\uC2DC\uC815\uC9C0"),qe("velocity",0),qe("timer","00:00"),qe("clearance",1),qe("sink","0"),qe("msl",Ei(t.exit.y)),qe("glide","\u2013"),ht("meter").textContent=""}sync(t){ht("hud").dataset.view=t.first?"first":"quarter",ht("hud").classList.toggle("clean",!t.hud),ht("camera").setAttribute("aria-label",t.first?"\uCFFC\uD130\uBDF0\uB85C \uC804\uD658":"1\uC778\uCE6D\uC73C\uB85C \uC804\uD658"),ht("camera").innerHTML=Re(t.first?"perspective":"pilot"),ht("toggle").setAttribute("aria-pressed",String(t.hud)),ht("meter").hidden=!t.fps}event(t){t.type==="deploy"&&t.auto?this.notify("\uB099\uD558\uC0B0 \uC790\uB3D9 \uC804\uAC1C",1.85):Jd[t.type]&&this.notify(Jd[t.type],t.type==="canopy"?2.8:1.75,t.type==="stall"?"warn":"")}update(t,e,n,s,r,o,a){let l=o==="replay",c=t.phase==="ready",h=this.world.lz;if(this.time>0&&(this.time-=s)<=0&&(ht("beacon").hidden=!0),c)return;if(!l&&t.phase==="flight"&&t.clearance>10&&t.y-h.y<260&&!this.lastChance&&(this.lastChance=!0,this.notify(n.autoDeploy?"\uD3C9\uC9C0\uC5D0\uC11C \uB099\uD558\uC0B0 \uC790\uB3D9 \uC804\uAC1C":"\uB099\uD558\uC0B0\uC744 \uC804\uAC1C\uD558\uC138\uC694",2.7,n.autoDeploy?"":"warn")),!l&&t.phase==="canopy"&&t.clearance<12&&!this.flareTip&&(this.flareTip=!0,this.notify(n.reverse?"\uC704\uB85C \uBC00\uC5B4 \uAC10\uC18D":"\uC544\uB798\uB85C \uB2F9\uACA8 \uAC10\uC18D",2.4,"calm")),t.phase!==this.lastPhase&&(ht("hud").dataset.phase=t.phase,ht("deploy").hidden=l||t.phase!=="flight",this.lastPhase=t.phase),a-this.stamp>63||this.stamp===0){if(ht("deploy").classList.toggle("now",!n.autoDeploy&&t.y-h.y<225),this.stamp=a,!n.hud)return;let m=Math.max(0,t.clearance);qe("velocity",Math.round(t.v*3.6)),qe("clearance",m<10?m.toFixed(1):Ei(m)),qe("sink",Math.abs(t.vertical).toFixed(1)),ht("vsi").classList.toggle("up",t.vertical<-.2),qe("glide",t.vertical>.8?Math.min(t.glide,99).toFixed(1):"\u2013"),qe("msl",Ei(t.y)),qe("timer",Ai(t.time)),ht("hud").classList.toggle("low",m<20);let p=Zd(t.yaw);qe("bearing",String(Math.round(p)%360).padStart(3,"0")+"\xB0"),ht("ticks").style.transform="translate3d("+(-p%30*2-13)+"px,0,0)"}if(!n.hud||!e)return;if(!(t.opening>.35||t.y-h.y<315)){this.markerVisible&&(dl(ht("aim"),!1),dl(ht("way"),!1),this.markerVisible=!1);return}this.markerVisible=!0;let f=ai(e,h.x,h.y+2,h.z,innerWidth,innerHeight,this.p),d=f.d>2&&f.x>38&&f.x<innerWidth-38&&f.y>89&&f.y<innerHeight-36&&t.clearance>13,g=Math.hypot(h.x-t.x,h.z-t.z);dl(ht("aim"),d),d&&(ht("aim").style.transform="translate3d("+f.x.toFixed(1)+"px,"+f.y.toFixed(1)+"px,0)",qe("range",Zs(g)));let v=!d&&g>35&&t.clearance>10;if(dl(ht("way"),v),v){let m=ht("way"),p=Zs(g);m.lastElementChild.textContent!==p&&(m.lastElementChild.textContent=p),oy(m.firstElementChild,Zd(Math.atan2(h.x-t.x,t.z-h.z)-e.yaw))}}stats(t,e){if(ht("meter").hidden||e-this.cadence<500)return;this.cadence=e;let n=t.summary();n.count>5&&qe("meter",n.hz.toFixed(1)+" FPS \xB7 P95 "+n.p95.toFixed(1)+" ms")}};var gh=()=>new Promise(requestAnimationFrame),ml="",vh=()=>{let i=document.createElement("canvas");return i.id="scene",i.setAttribute("aria-label","3D \uC719\uC288\uD2B8 \uBE44\uD589"),ht("world").replaceChildren(i),i};async function ay(i){let t={};for(let[e,n]of Object.entries(i))t[e]=await createImageBitmap(n);return t}var gl=class{constructor(t){this.engine=null,this.error=t,this.gen=0,this.scenery=-1,this.clock=new us,this.follow=new qs,this.eye={},this.pose={},this.stats={},this.received=0,this.pending=null,this.delay=0,this.revision=0}resize(){this.w=innerWidth,this.h=innerHeight,this.aspect=this.w/this.h,this.viewport?.resize(this.w,this.h),this.scale=Math.min(devicePixelRatio||1,2,Math.sqrt(1048576/(this.w*this.h))),this.pw=Math.round(this.w*this.scale),this.ph=Math.round(this.h*this.scale)}init(){if(!this.engine){if(ml!=="cpu"&&ml!=="local"){let t=vh(),e={powerPreference:"high-performance",alpha:!1,antialias:!0,depth:!0,stencil:!1},n=t.getContext("webgl2",e);if(n){let s=n.getExtension("WEBGL_debug_renderer_info"),r=s?n.getParameter(s.UNMASKED_RENDERER_WEBGL):"";!/swiftshader|llvmpipe|softpipe|lavapipe|software rasterizer|microsoft basic render/i.test(r)||ml==="gpu"?(this.viewport=new sl(t,a=>{t===this.canvas&&this.viewport&&this.onLost(a)}),this.canvas=t,this.engine="webgl"):n.getExtension("WEBGL_lose_context")?.loseContext()}}if(this.viewport||(this.canvas=vh(),this.engine=ml!=="local"&&typeof Worker<"u"&&typeof OffscreenCanvas<"u"&&typeof createImageBitmap=="function"?"worker":"local",this.engine==="worker"&&(this.mail=this.canvas.getContext("bitmaprenderer",{alpha:!1}),this.mail||(this.blit=this.canvas.getContext("2d",{alpha:!1})))),typeof Worker<"u"&&this.engine!=="local")try{this.workerUrl=URL.createObjectURL(new Blob([`(()=>{var F=(o,t=0,s=1)=>Math.max(t,Math.min(s,o)),_=(o,t,s)=>o+(t-o)*s,z=o=>(o=F(o),o*o*(3-2*o));function ht(o){return()=>(o=Math.imul(o,1664525)+1013904223>>>0)/4294967296}var vs=Math.PI*2;var V0=[["peak",12048626,1461900,[-.86,.75,-.31],12103590,16773594,2150,2630],["wing-canyon",15510915,4274539,[-.83,.36,-.52],13528651,16763529,1300,4900],["wing-fjord",11918054,2253728,[.74,.63,-.58],9013650,16773844,1e3,1390],["newyork",16169902,7821223,[.63,.34,-.69],11506309,16759941,1830,2690],["himalaya",12049395,1071006,[-.86,.79,.18],11838617,16773339,2150,2090],["sydney",12969194,2258356,[-.73,.86,-.24],13473645,16773069,1310,2600],["wing-maple",15382943,3230329,[.78,.42,-.31],9602419,16761221,2030,2590],["night",3431310,597058,[.49,.54,-.84],8166081,8043263,1040,1390]],ft=V0.map(([o,t,s,e,n,a,c,r],h)=>({id:h,sky:o+".webp",haze:t,zenith:s,sun:e.map(i=>i/Math.hypot(...e)),stone:n,sunlight:a,trees:c,snow:r}));function X0(){let o=[];function t(e,n,a){let c=Math.max(0,Math.abs(e+a*.5)-a*.5),r=n+a;if(c<16&&r>-12&&n<30&&a>8||c<48&&r>-16&&n<64&&a>16||c<128&&r>-32&&n<160&&a>32||c<240&&r>-96&&n<320&&a>64||c<448&&r>-128&&n<2048&&a>128||c<832&&r>-256&&n<2816&&a>256||c<1800&&r>-768&&n<4608&&a>512||c<3328&&r>-1024&&n<5632&&a>1024||a>2048){let i=a*.5;return{x:e+i,z:n+i,c:[t(e,n,i),t(e+i,n,i),t(e,n+i,i),t(e+i,n+i,i)]}}let h={x:e,z:n,size:a,id:o.length,step:a/32,offset:o.length*1089};return o.push(h),h}let s=t(-8192,-4096,16384);if(o.length!==526)throw Error("Survey format mismatch");return{root:s,leaves:o}}function Yt(o,t,s){let e=o;for(;e.c;)e=e.c[(t>=e.x?1:0)+(s>=e.z?2:0)];return e}var ut=526*1089,lt=class{constructor(t){Object.assign(this,X0()),this.dem=t}tile(t,s){return Yt(this.root,t,s)}ground(t,s){let e=-s,n=Yt(this.root,t,e),a=this.dem,c=Math.max(0,Math.min(32,(t-n.x)/n.step)),r=Math.max(0,Math.min(32,(e-n.z)/n.step)),h=Math.min(31,c|0),i=Math.min(31,r|0),l=c-h,u=r-i,d=n.offset+i*33+h;return l+u<1?a[d]+l*(a[d+1]-a[d])+u*(a[d+33]-a[d]):a[d+33+1]+(1-l)*(a[d+33]-a[d+33+1])+(1-u)*(a[d+1]-a[d+33+1])}},Ps=ut*2;function Jt(o,t){return o.ground=t.ground.bind(t),o.relief=t,o}var Z=0,K=1,vt=2;function Z0(o,t){return o+t*4096}function $t(o,t){let s=o.theme,e=ft[s],n=ht(779+s*34057),a=[],c=[],r=o.lz,h=o.relief,i=(k,S)=>{let I=h.tile(k,-S);return .535+.465*(t[I.offset+Math.round((k-I.x)/I.step)+33*Math.round((-S-I.z)/I.step)]>>3)/31},l=(k,S,I,E,T,A,C,P,j=0)=>a.push({type:k,x:S,y:I,z:E,w:T,h:A,d:C,tile:P,roof:j,light:i(S,E)*(.84+.25*n())}),u=s===1,d=s===7,f=s===4,p=s===3,m=s===5,x=d||f,M=new Set,g=(k,S)=>Z0(Math.floor(k/8),Math.floor(S/8)),y=(k,S)=>{let I=Math.abs(k-r.x);return Math.abs(S-r.z)<195&&I<175||S>-2150&&S<0&&Math.abs(k)<34};function b(k,S,I=!1){if(y(k,S))return!1;let E=o.ground(k,S);if(E<o.water+1.7||E>r.y+(I?121:245))return!1;let T=I?8.8+n()*6:3+n()*3.25,A=I?8.7+n()*5.6:3+n()*4.65,C=E,P=E;for(let U=-1;U<=1;U+=2)for(let O=-1;O<=1;O+=2){let N=o.ground(k+U*T,S+O*A);C=Math.min(N,C),P=Math.max(N,P)}if(P-C>(I?10.5:4.95)||C<o.water+1)return!1;for(let U=-T-2;U<T+9;U+=6)for(let O=-A-2;O<A+9;O+=6)if(M.has(g(k+U,S+O)))return!1;let j=I?0:1.8+n()*2.85,D=I?14+Math.pow(n(),2.8)*Math.max(28,259-Math.abs(S-r.z+500)*.118):(n()<.72?4:7.35)+j+n()*1.55;for(let U=-T;U<T+5;U+=7.5)for(let O=-A;O<A+5;O+=7.5)M.add(g(k+U,S+O));return l(K,k,C-.6,S,T,P-C+D+.6,A,I?Math.floor(n()*4)+8:[0,3,4,5,7,12][Math.floor(n()*6)],j),!0}let w=d?3:u?9:p?17:x?9:32;for(let k=0;k<w;k++){let S=r.x+(k%2?-1:1)*(232+n()*1020),I=r.z+621-n()*1640;k<2&&(S=r.x+(k%2?-247:272),I=r.z-110);let E=n()*Math.PI,T=Math.cos(E),A=Math.sin(E),C=7+Math.floor(n()*11),P=null;for(let j=-C;j<=C;j++){let D=S+T*j*16+A*9*Math.cos(j*.41),U=I+A*j*16-T*9*Math.cos(j*.41),O=o.ground(D,U);if(O<o.water+1||O>r.y+165){P=null;continue}if(!y(D,U)){P&&!y(P.x,P.z)&&c.push([P.x,P.z,D,U,5.3]),P={x:D,z:U};for(let N=-1;N<=1;N+=2){if(n()<.38)continue;let H=N*(11+18*n());b(D-A*H,U+T*H)}}}}if(p)for(let k=-33;k<34;k++)for(let S=-31;S<=18;S++){if(n()<.36)continue;let I=k*44-18,E=r.z+S*46;E>r.z-181&&Math.abs(I)<355||b(I,E,!0)&&c.push([I-21,E+21,I+22,E+21,8],[I-21,E+21,I-21,E-26,8])}for(let k=0;k<1290;k++){let S=k<440,I=(n()-.5)*(S?135:660),E=S?10-n()*247:-100-n()*1800;if(Math.abs(I)<3.9&&E>-37)continue;let T=o.ground(I,E);if(T<o.water+7)continue;let A=(S?.32:.87)+n()**2*(S?2.8:6.2);Math.max(Math.abs(o.ground(I+A,E)-T),Math.abs(o.ground(I,E-A)-T))>A*1.8||Math.abs(I)<3.2||l(vt,I,T-.65*A,E,A,1.4*A+A*n(),A*(.65+n()*.57),Math.floor(n()*32))}let v=d?0:u?160:x?440:p?575:1520;for(let k=0;k<v;k++){let S=(n()-.5)*2430,I=60-n()*6070,E=k%3===0;E&&(S=(n()-.5)*756,I=-345-n()*1875);let T=18+n()*100;for(let A=0;A<(E?35:45);A++){let C=S+T*(n()+n()-1),P=I+T*(n()+n()-1);if(y(C,P)||M.has(g(C,P)))continue;let j=o.ground(C,P);if(j<o.water+1.2||j>e.trees+72*n())continue;let D=o.ground(C+4,P),U=o.ground(C,P+4);if(Math.abs(j-D)+Math.abs(j-U)>5.15)continue;let O=f?2:s===6?n()<.12?0:3+Math.floor(n()*4):m?6+(n()>.81?1:0):u?6:n()<.56?0:n()<.79?1:7,N=(u?2:5)+(u?4:16)*(.07+n()**1.38)*(.62+.48*F((e.trees-j)/140)),H=N*(O>=4?.43:.268);l(Z,C,j-N*.11,P,H,N,H,O)}}let L=a.length;for(let k=0;k<L;k++){let S=a[k];if(S.type!==Z||Math.abs(S.x)<34||Math.abs(S.x)>=68||S.z>-1360||S.z<=-2147)continue;let I=S.x-Math.sign(S.x)*34,E=S.z+2.7;if(M.has(g(I,E))||E<r.z+600)continue;let T=o.ground(I,E);if(T<o.water+1.2||T>Math.min(r.y+145,e.trees)||Math.abs(o.ground(I+4,E)-T)+Math.abs(o.ground(I,E+4)-T)>5.15)continue;let A=.63+n()*.49;l(Z,I,T-S.h*A*.11,E,S.w*A,S.h*A,S.d*A,S.tile)}return{features:a,paths:c}}var Y=2048,nt=3072,At=-2048,dt=256;function t0(o,t,s,e){let n=new Uint8Array(Y*nt*4),a=ht(1997+o.theme),c=o.lz;if(![1,4,7].includes(o.theme)){let f=Math.round((dt-c.z)/2),p=(a()-.5)*1.12;for(let m=0;m<21;m++){let x=f-265+m*53,M=360;for(;M<1720;){let g=22+(80*a()|0),y=55+(200*a()|0);if(a()>.23)for(let b=x;b<x+51;b++){let w=M+Math.round(p*(b-f));for(let v=w;v<w+g-2;v++)v>0&&v<Y&&b>0&&b<nt&&(n[(b*Y+v)*4+2]=y-((v&3)===1?19:0))}M+=g}}}function h(f,p,m,x,M){let g=(f-At)*.5,y=(dt-p)*.5,b=Math.max(0,Math.ceil(g-m)),w=Math.min(Y-1,g+m|0),v=Math.max(0,Math.ceil(y-m)),L=Math.min(nt-1,y+m|0),k=1/(m*m);for(let S=v;S<=L;S++){let I=(S-y)*(S-y);for(let E=b;E<=w;E++){let T=(S*Y+E)*4+x,A=1-((E-g)*(E-g)+I)*k;A>0&&(n[T]=Math.max(n[T],Math.min(1,2.5*A)*M))}}}function i(f,p,m,x,M){let g=Math.ceil(Math.hypot(m-f,x-p)/1.42);for(let y=0;y<g;y++){let b=y/g;h(f+b*(m-f),p+b*(x-p),M*.34,1,236)}}for(let f of s)i(...f);for(let f=-1;f<=1;f+=2){let p,m;for(let x=c.z+990;x>c.z-2560;x-=10){let M=c.x+f*(283+97*Math.cos(.0048*x+f)+43*Math.sin(x*.007)+18*Math.sin(x*.012+f)),g=o.ground(M,x);if(g<o.water+2||g>c.y+115){p=null;continue}p!=null&&i(p,m,M,x,f===1?7.1:5.6),p=M,m=x}}let[l,u,d]=e.sun;for(let f of t){let p=f.type===Z,m=f.type===K,x=f.h/u,M=Math.max(1,p?f.w*.58:m?Math.max(f.w,f.d)*.65:f.w*.51),g=p?5:m?Math.max(4,Math.ceil(x/M*.7)):3;for(let y=0;y<g;y++){let b=y/g,w=M*(p&&f.tile<4?1.17-.63*b:1);h(f.x-l*b*x,f.z-d*b*x,w,0,m?219:183)}p&&h(f.x,f.z,1.3+M*2.19,3,137),m&&h(f.x,f.z,M+.6,1,156)}return n}var Tt=[];for(let o=1;o<=16;o*=2){let e=function(n,a){let c=s(n,a),r=c+o,h=c+o*33,i=h+o;if(o===1||n&&a&&n+o!==32&&a+o!==32){t.push(c,r,h,h,r,i);return}let l=s(n+(o>>1),a+(o>>1));function u(d,f,p,m){if(!m){t.push(d,f,l);return}for(let x=0;x<o;x++,d+=p)t.push(d,d+p,l)}u(c,r,1,a===0),u(r,i,33,n+o===32),u(i,h,-1,a+o===32),u(h,c,-33,n===0)},t=[],s=(n,a)=>a*33+n;for(let n=0;n<32;n+=o)for(let a=0;a<32;a+=o)e(a,n);Tt.push(Uint16Array.from(t))}function Q0(o,t){let s=[...o.leaves].sort((e,n)=>n.step-e.step);for(let e of s){let n=e.step,a=e.size*.5;for(let c=0;c<4;c++){let r=c===0?-1:c===1?1:0,h=c===2?-1:c===3?1:0,i=o.tile(e.x+a+r*(a+.001),e.z+a+h*(a+.001));if(i.step<=n)continue;let l=c===1?32:0,u=c===3?32:0,d=r?33:1,f=(e.offset+l+u*33)*4,p=(e.x+l*n-i.x)/i.step,m=(e.z+u*n-i.z)/i.step,x=r?m:p,M=i.offset+(r?p:m*33);for(let g=0;g<=32;g++,x+=n/i.step,f+=4*d){let y=Math.floor(x),b=x-y,w=4*(M+y*d),v=4*(M+Math.ceil(x)*d);for(let L=0;L<4;L++)t[f+L]=Math.round((1-b)*t[w+L]+b*t[v+L])}}}}function xt(o,t){let{leaves:s,dem:e}=o,n=new Float32Array(ut*3),a=new Int8Array(ut*4),c=[];for(let r of s){let h=-1e9,i=1e9,l=r.step;for(let d=0;d<=32;d++)for(let f=0;f<=32;f++){let p=r.offset+d*33+f,m=r.x+l*f,x=r.z+l*d,M=e[p];n[p*3]=m,n[p*3+1]=M,n[p*3+2]=-x,h=Math.max(h,M),i=Math.min(i,M);let g=f?e[p-1]:o.ground(m-l,-x),y=f<32?e[p+1]:o.ground(m+l,-x),b=d?e[p-33]:o.ground(m,l-x),w=d<32?e[p+33]:o.ground(m,-x-l),v=g-y,L=w-b,k=127/Math.sqrt(v*v+L*L+4*l*l);a[p*4]=Math.round(v*k),a[p*4+1]=Math.round(l*2*k),a[p*4+2]=Math.round(L*k),a[p*4+3]=Math.round(((t[p]>>3)/31*.75+.25)*(1-(t[p]&7)*.062)*127)}let u=r.size*.5;c.push({offset:r.offset,x:r.x+u,y:(h+i)*.5,z:-r.z-u,rx:u,ry:(h-i)*.5,rz:u,step:l})}return Q0(o,a),{xyz:n,attrs:a,patches:c}}function Pt(o,t,s,e,n,a=12){let c=s*t.fx+e*t.fy+n*t.fz,r=s*t.rx+e*t.ry+n*t.rz,h=s*t.ux+e*t.uy+n*t.uz,i=Math.abs,l=t.hw,u=t.hh,d=o.rx,f=o.ry,p=o.rz;return c+i(t.fx)*d+i(t.fy)*f+i(t.fz)*p>=-a&&r+c*l+i(t.rx+l*t.fx)*d+i(t.ry+l*t.fy)*f+i(t.rz+l*t.fz)*p>=-a&&-r+c*l+i(t.rx-l*t.fx)*d+i(t.ry-l*t.fy)*f+i(t.rz-l*t.fz)*p>=-a&&h+c*u+i(t.ux+u*t.fx)*d+i(t.uy+u*t.fy)*f+i(t.uz+u*t.fz)*p>=-a&&-h+c*u+i(t.ux-u*t.fx)*d+i(t.uy-u*t.fy)*f+i(t.uz-u*t.fz)*p>=-a}function mt(o,t,s,e){let n=Math.max(0,Math.abs(t)-o.rx),a=Math.max(0,Math.abs(s)-o.ry),c=Math.max(0,Math.abs(e)-o.rz);return Math.sqrt(n*n+a*a+c*c)}var Lt=Tt.map((o,t)=>{let s=t===4?1:4,e=Array.from({length:s*s},()=>[]),n=32/s;for(let r=0;r<o.length;r+=3){let h=o[r],i=o[r+1],l=o[r+2],u=Math.min(h%33,i%33,l%33),d=Math.floor(Math.min(h,i,l)/33),f=Math.floor(d/n)*s+Math.floor(u/n);e[f].push(h,i,l)}let a=new Uint16Array(o.length),c=[0];for(let r of e)a.set(r,c[c.length-1]),c.push(c[c.length-1]+r.length);return{layout:a,offsets:c}});function K0(o,t){let s=new Float32Array(32);for(let e=0;e<4;e++)for(let n=0;n<4;n++){let a=1/0,c=-1/0,r=o.offset+8*(n+e*33);for(let i=0;i<=8;i++,r+=33)for(let l=0;l<=8;l++){let u=t[3*(r+l)+1];a=Math.min(a,u),c=Math.max(c,u)}let h=(n+e*4)*2;s[h]=a-o.y,s[h+1]=c-o.y}return s}function Y0(o,t){let{fx:s,fy:e,fz:n,rx:a,ry:c,rz:r,ux:h,uy:i,uz:l}=t,u=t.hw+.034*(1+t.hw*t.hw)+.036*t.hh+.018,d=t.hh+.034*(1+t.hh*t.hh)+.036*t.hw+.018;et(o,0,s,e,n),et(o,5,u*s+a,u*e+c,u*n+r),et(o,10,u*s-a,u*e-c,u*n-r),et(o,15,d*s+h,d*e+i,d*n+l),et(o,20,d*s-h,d*e-i,d*n-l)}function et(o,t,s,e,n){o[t]=s,o[t+1]=e,o[t+2]=n,o[t+3]=Math.abs(s)+Math.abs(n),o[t+4]=Math.abs(e),o[25+t/5]=5.5*Math.sqrt(s*s+e*e+n*n)+.25}function J0(o,t,s,e,n,a,c){let r=0;for(let h=0;h<25;h+=5){let i=t*o[h]+s*o[h+1]+e*o[h+2]+c,l=n*o[h+3]+a*o[h+4];if(i<-l)return-1;i<l&&(r|=1<<h/5)}return r}function $0(o,t,s,e,n,a){let c=65535,r=s.rx*.25,h=s.boxes;for(let i=0;o;i++,o>>=1)if(o&1){let l=i*5,u=e*t[l]+n*t[l+1]+a*t[l+2]+r*t[l+3]+t[i+25],d=r*t[l],f=-r*t[l+2],p=t[l+1],m=u-3*(d+f);for(let x=0;x<16;x+=4,m+=2*f){let M=x*2+(p>0?1:0),g=0;m+h[M]*p<0&&(g=1),m+2*d+h[M+2]*p<0&&(g|=2),m+4*d+h[M+4]*p<0&&(g|=4),m+6*d+h[M+6]*p<0&&(g|=8),c&=~(g<<x)}}return c}function ts(o){if(o.cache===o.key)return;let{layout:t,offsets:s}=Lt[o.key],e=o.ids=new Uint32Array(t.length);for(let n=0;n<t.length;n++)e[n]=t[n]+o.offset;if(o.cache=o.key,o.parts=s.length>2?new Array(16):null,o.parts)for(let n=0;n<16;n++)o.parts[n]=e.subarray(s[n],s[n+1])}function ss(o,t){for(let s=0;s<25;s+=5){let e=o[s],n=o[s+1],a=o[s+2],c=e*t.fx+n*t.fy+a*t.fz,r=e*t.rx+n*t.ry+a*t.rz,h=e*t.ux+n*t.uy+a*t.uz;if(c<=t.hw*Math.abs(r)+t.hh*Math.abs(h))return!1}return!0}var s0=[0,89,195,392,737],os=(o,t)=>o.d-t.d,pt=class{constructor(t,s=null,{orderOnly:e=!1}={}){this.patches=t,this.order=[],this.used=0,this.keys=new Int8Array(t.length).fill(-1),this.indices=e?null:new Uint32Array(3*352*1024),this.planes=new Float64Array(30),this.crop=!!s,s&&(this.patches=t.map(n=>({offset:n.offset,x:n.x,y:n.y,z:n.z,rx:n.rx,ry:n.ry,rz:n.rz,step:n.step,v:n.v,boxes:K0(n,s),cache:-1,ids:null,parts:null,d:0,key:-1,mask:0,next:0})))}refresh(t){let s=!1,{keys:e,patches:n,order:a,indices:c,planes:r}=this;if(this.cx!==void 0){let l=(t.x-this.cx)**2+(t.y-this.cy)**2+(t.z-this.cz)**2,u=t.fx*this.fx+t.fy*this.fy+t.fz*this.fz,d=t.ux*this.ux+t.uy*this.uy+t.uz*this.uz;if(l<28&&u>.9997&&d>.9997&&t.hw<=this.hw+.01&&t.hh<=this.hh+.01&&t.hw>=this.hw-.06&&t.hh>=this.hh-.06&&ss(r,t))return!1}this.cx=t.x,this.cy=t.y,this.cz=t.z,this.fx=t.fx,this.fy=t.fy,this.fz=t.fz,this.ux=t.ux,this.uy=t.uy,this.uz=t.uz,this.hw=t.hw,this.hh=t.hh,Y0(r,t);let h=0;for(let l=0;l<n.length;l++){let u=n[l],d=u.x-t.x,f=u.y-t.y,p=u.z-t.z,m=mt(u,d,f,p),x=-1,M=m<6665?J0(r,d,f,p,u.rx,u.ry,17):-1;if(M>=0){let g=m/u.step;if(x=g<82?0:g<177?1:g<356?2:g<670?3:4,m>1200&&(x=Math.max(x,m>3700?3:m>2150?2:1)),e[l]>=0&&x===e[l]+1&&g<s0[x]&&m<1340&&(x=e[l]),u.key=x,u.d=m,a[h++]=u,this.crop){let y=M&&x!==4?$0(M,r,u,d,f,p):65535;y&~u.mask&&(s=!0),u.next=y}}x<0&&u.cache>=0&&u.cache<4&&m>u.step*s0[u.cache+1]+32&&(u.ids=null,u.parts=null,u.cache=-1),e[l]!==x&&(e[l]=x,s=!0)}if(a.length=h,!s)return!1;if(a.sort(os),!c){if(this.crop)for(let l of a)l.mask=l.next;return!0}let i=0;for(let l of a)if(this.crop){if(!l.next){l.mask=0;continue}if(l.mask=l.next,ts(l),l.mask===65535)c.set(l.ids,i),i+=l.ids.length;else for(let u=l.mask;u;u&=u-1){let d=l.parts[31-Math.clz32(u&-u)];c.set(d,i),i+=d.length}}else{let u=Tt[l.key];if(i+u.length>c.length)throw Error("Terrain index capacity exceeded");for(let d=0;d<u.length;d++)c[i++]=l.offset+u[d]}return this.used=i,!0}};var ns=[[[-49,24,42,95,-.22,18,.35,.74],[100,64,83,165,.23,45,.39,.66],[-164,237,129,371,-.34,176,.35,.66],[289,344,204,385,.07,112,.23,.45],[142,602,92,270,-.34,389,.34,.52],[-224,869,165,560,.11,326,.42,.48],[280,1088,239,574,.24,561,.35,.38],[-152,1328,131,344,-.31,625,.26,.44],[305,1502,327,506,.36,696,.43,.58],[-537,1360,395,788,-.4,454,.36,.42],[-803,420,384,928,-.4,-79,.31,.25],[438,295,203,535,-.19,-87,.61,.19],[-666,995,168,421,.37,90,.76,.2],[242,1219,192,593,.58,577,.412,.34],[892,558,468,999,.48,35,.31,.3],[-1453,2030,696,1510,-.64,224,.39,.26],[1328,1030,753,1127,.34,-134,.61,.22]],[[62,31,59,99,.18,9,.11,.86],[-53,1,32,50,-.38,-3,.13,.84],[-134,215,90,193,-.18,109,.16,.82],[247,284,154,300,.55,191,.18,.8],[-377,538,281,410,-.51,233,.09,.76],[127,649,62,235,-.36,383,.11,.8],[444,778,203,426,.51,211,.15,.69],[-158,949,82,355,.28,466,.23,.74],[237,1072,159,240,.24,475,.22,.81],[99,1390,47,184,-.32,639,.29,.69],[-292,1526,231,663,-.27,562,.25,.7],[590,1617,501,506,.06,595,.25,.67],[786,806,323,476,.58,92,.24,.75],[-1120,884,709,1202,.23,33,.11,.73],[1301,2741,395,770,-.22,408,.08,.76],[-723,3079,280,479,.77,519,.04,.68]],[[-54,35,43,103,-.12,2,.35,.76],[68,9,48,65,.25,37,.34,.68],[-236,242,176,560,-.07,14,.48,.59],[168,345,120,369,.3,234,.38,.55],[-154,675,106,322,.17,387,.25,.61],[679,883,212,411,.48,562,.49,.51],[-341,978,209,540,-.27,322,.34,.43],[176,1196,107,293,-.19,548,.47,.58],[-144,1377,117,357,.48,642,.29,.56],[-573,1556,418,920,.25,446,.5,.57],[-852,2316,455,386,.26,833,.45,.53],[-1062,865,553,1534,-.42,29,.27,.44],[971,2027,302,341,.43,958,.17,.28],[1529,2390,346,762,.24,1106,.04,.31],[2088,1231,852,1788,.54,-70,.24,.27]],[[47,20,41,94,.1,-2,.33,.72],[-65,21,44,91,-.31,27,.53,.74],[-152,327,102,410,-.15,105,.39,.38],[242,296,165,493,.12,108,.23,.34],[127,565,87,175,-.36,357,.4,.54],[-213,731,143,314,.29,348,.35,.53],[247,917,149,415,-.29,342,.27,.51],[-113,1131,58,183,-.34,507,.27,.61],[-431,1211,101,235,.6,589,.43,.51],[244,1487,174,465,.44,571,.25,.52],[481,1598,243,612,-.21,762,.48,.36],[865,1903,414,709,.59,699,.61,.27],[-894,202,611,1075,-.29,-42,.4,.33],[1077,864,789,1176,.19,-67,.31,.33],[-1398,1665,344,527,-.26,746,.28,.31]],[[-47,27,39,118,-.13,4,.63,.73],[108,47,81,175,.35,-36,.43,.67],[-200,278,153,416,-.3,47,.47,.52],[229,352,127,404,-.13,178,.29,.46],[-111,597,55,304,.21,337,.37,.58],[451,661,234,639,.48,75,.46,.36],[-268,856,178,464,-.24,240,.54,.43],[199,1016,151,491,-.2,478,.41,.52],[-187,1330,144,428,.39,549,.34,.49],[187,1527,110,435,-.34,681,.45,.46],[-456,1454,262,671,-.4,509,.49,.34],[486,1703,364,719,.63,716,.44,.44],[-802,786,460,1443,.28,-177,.23,.22],[916,942,378,1598,.19,-294,.47,.25],[-1371,2076,702,1525,-.58,-106,.36,.22],[1514,2366,469,1481,.38,219,.25,.2]],[[64,38,49,149,.22,19,.47,.76],[-42,6,29,64,-.21,21,.21,.8],[-196,337,148,417,-.42,214,.38,.72],[152,329,76,345,.12,99,.47,.61],[369,612,298,662,.48,186,.37,.62],[-164,682,128,319,-.36,419,.38,.73],[137,890,84,271,-.31,428,.46,.67],[-318,793,141,320,.45,468,.4,.52],[264,1307,215,601,.07,487,.54,.59],[-224,1214,71,214,.23,559,.38,.72],[587,1669,410,591,.33,577,.38,.55],[913,594,598,1230,.28,19,.39,.5],[-668,1339,133,184,-.77,776,.17,.72],[-913,1854,124,137,.58,992,.05,.69],[-623,2373,121,293,.53,1082,.11,.62],[-361,1600,115,186,.11,991,.17,.71],[-576,1545,83,157,.45,939,.18,.64],[-477,1436,68,85,-.11,1075,.15,.54],[-1372,3108,543,210,.21,1002,.18,.61]],[[56,24,49,98,.23,16,.51,.67],[-67,31,47,120,-.25,-2,.46,.72],[194,296,137,366,-.07,123,.32,.53],[-257,357,176,520,-.35,51,.32,.4],[-115,586,54,261,.29,369,.48,.65],[255,712,182,281,-.14,327,.44,.49],[-390,962,290,343,.4,388,.45,.41],[152,1049,88,348,.29,488,.46,.55],[-126,1272,77,369,-.31,552,.27,.49],[283,1448,225,492,-.45,616,.18,.53],[-522,1588,337,602,-.46,588,.39,.37],[864,785,467,933,.47,11,.25,.24],[-967,744,550,1215,-.45,46,.28,.25],[1257,1616,603,925,.21,501,.32,.31],[-1050,2427,505,901,.18,572,.29,.32]],[[-57,34,43,133,-.29,-3,.47,.78],[48,14,36,82,.29,15,.54,.71],[183,265,136,376,.29,136,.49,.62],[-184,361,96,401,.14,83,.42,.54],[136,602,79,359,-.24,359,.39,.68],[-309,758,239,555,-.1,304,.42,.63],[354,961,261,435,.21,361,.47,.6],[-140,1018,84,249,.26,481,.31,.71],[132,1309,87,426,-.3,573,.4,.56],[-253,1539,189,568,.35,596,.45,.58],[347,1662,235,421,.22,675,.29,.53],[-727,1274,442,1154,-.36,181,.42,.49],[1021,1124,551,1303,.36,-12,.31,.41],[-1251,437,754,1123,.62,-151,.37,.32],[1271,2464,504,533,-.24,797,.39,.58],[1952,3106,476,363,.48,913,.2,.42]]],es=[[[-22,56,21,66,.06,30,.56,.23],[-46,122,42,102,-.19,90,.43,.32],[42,212,45,105,-.09,137,.46,.19],[57,297,45,97,.14,155,.49,.28],[-32,338,36,99,.13,208,.28,.22]],[[26,39,22,49,-.04,25,.43,.24],[52,124,53,114,.27,89,.44,.21],[-74,303,67,180,.04,167,.33,.24]],[[-55,116,52,134,.05,91,.41,.25],[89,195,74,125,.04,109,.48,.38]],[[-34,77,33,83,.08,34,.5,.17],[69,214,57,153,-.06,101,.36,.24],[-102,336,82,162,.04,202,.29,.27]],[[34,101,37,78,.09,40,.76,.21],[65,167,52,88,.3,71,.43,.31],[-48,265,44,150,-.07,164,.36,.18]],[],[[-27,91,26,92,-.04,62,.64,.22],[60,173,55,135,.04,101,.39,.41],[-65,310,62,174,-.12,136,.32,.23]],[[56,120,50,119,.15,52,.48,.36],[-89,216,71,130,-.06,129,.42,.31],[79,308,76,128,-.07,149,.35,.22]]];function rs(o,t,s,e,n,a,c){let r=1.37*R(.053*s+.011*t,n)+.61*R(.221*s,n+.009*t);for(let h of es[o]){let i=s-h[1],l=i/h[3];if(Math.abs(l)>1.02)continue;let u=(t-h[0]-i*h[4]+r)/h[2],d=Math.max(Math.abs(u+l*.22),Math.abs(l-u*.16)*1.11,Math.sqrt(.92*u*u+l*l));if(d>=1)continue;let f=.68-.07*Math.abs(l)+.065*a,p=z((d-f)/(1-f)),m=-h[5]-i*h[6]-Math.abs(u)*h[2]*h[7]-h[2]*(.265*d*d+.57*p)+a*4.8+c*1.65+1.17*r,x=_(m,e,p);x>e&&(e=tt(e,x,1.6*(1-p)+.001))}return e}var as=[[31,346,847,1460,1,1.08],[26,458,972,1330,-1,.57],[38,536,775,1610,1,.93],[34,394,960,1445,-1,.64],[30,487,1130,1760,1,1.33],[23,480,809,1310,-1,.38],[34,325,1045,1405,-1,.75],[26,487,835,1625,1,.89]],Q;function is(){Q=new Float32Array(65536);for(let o=0,t=2047237946;o<Q.length;o++)t^=t<<13,t^=t>>>17,t^=t<<5,Q[o]=t/2147483648}function R(o,t){let s=Math.floor(o),e=Math.floor(t),n=s+(e<<8)&65535,a=o-s,c=t-e,r=a*a*(3-2*a),h=c*c*(3-2*c),i=Q[n],l=Q[n+256&65535],u=i+r*(Q[n+1&65535]-i),d=l+r*(Q[n+257&65535]-l);return u+h*(d-u)}function o0(o,t){let s=Math.floor(o),e=Math.floor(t),n=s+(e<<8)&65535,a=Q[n],c=Q[n+1&65535],r=Q[n+256&65535],h=Q[n+257&65535],i=o-s,l=t-e;return i+l<=1?a+i*(c-a)+l*(r-a):h+(1-i)*(r-h)+(1-l)*(c-h)}function X(o){let t=F(1-o*o);return t*t}function tt(o,t,s){let e=Math.max(0,s-Math.abs(o-t));return Math.max(o,t)+.25*e*e/s}function cs(o,t,s,e,n){let a=e;for(let c=0;c<o.length;c++){let r=o[c],h=s-r[1];if(Math.abs(h)>r[3])continue;let i=t-r[0]-h*r[4];if(Math.abs(i)>r[2])continue;let l=i*i/(r[2]*r[2])+h*h/(r[3]*r[3]);if(l>=1)continue;let u=r[7],d=i/r[2],f=h/r[3],p=(c%3-1)*.16,m=Math.abs(d+.45*f),x=Math.abs((.84+p)*f-(.54-p)*d),M=Math.abs(f-(.15+p)*d),g=Math.max(Math.sqrt(l),m,x*1.18,M*1.1);if(g>=1)continue;let y=Math.abs(i)/r[2]*.6+Math.abs(h)/r[3]*.4,b=Math.min(r[2],r[3]),w=-r[5]-h*r[6]-(g*.28+l*.72+n*y)*b*(1.17-u),v=z((w-e-1.2*b)/(3.4*b)),L=u*(1-.38*v),k=1-z((g-L)/(1-L)),S=w-b*(1-k)*(u>.55?1.6:1.15),I=_(e,S,k);I>e&&(a=tt(a,I,Math.min(12,b*.06)*k+.001))}return a}function hs(o,t,s,e,n,a,c){let r=o===2,h=o===5,i=r||h,l=h?-t:r?t:t*n,u=197*R(s*.0011,o*13+3)+39*R(s*.004,o*16+87),d=220*X((s-e-470)/624),f=X((s-1120)/1170),p=h?584-373*f:r?667-386*f:720,m=l-p-u+(i?d:0),x=254+110*R(t*.001+s*.0014,17+o),M=i?z((m+181)/(h?202:326)):X(m/x),g=310*R(t*9e-4+1,s*53e-5-o)+119*R(t*.0018,s*.0019+o),y=Math.abs(t+g)-701,b=z((s-e+864)/2150),v=Math.abs(t+.68*g+238*n)-609-b*(973+.42*Math.max(0,s-3890)),L=_(y,v,b),k=m+(l-p-m)*z((s-e)/1286),S=h?1-z((k-236)/856):r?1-z((k+521)/394)*z((1540-k)/854):1,I=Math.max(L/1560,-s/965);o===3&&(I*=.32+.68*z((e+875-s)/1800));let E=a*z(I)*S*(1-.57*b-.21*z((s-5250)/2320)),T=t*72e-5+R(t*94e-5+2,s*.00113+o)*.33+3.74*o,A=s*57e-5+R(s*.00132-3,t*.00106)*.24,C=R(T,A),P=1-Math.abs(R(T*.65+A*1.97,A*.93-T*1.67)),j=1-Math.abs(R(A*4.61+T*1.12,T*3.23-A*2.16)),D=1-Math.abs(R(T*6.12+A*5.48,A*7.91-T*6.28)),U=E*(1260-715*C+P*(438+341*j+101*D)+36*c),O=c*12.5+7.1*R(t*.0021,s*.002+o),N=1-z((s-e-93)/2875),H=(8.7*c+21*R(.0016*s,o-t*.0013))*z((s-e+320)/1031),G=z((Math.abs(t)-1090)/1120)*b,W=P*(j+.4)*G*(i?105:272)*S,$=M*(i?152:117),ct=(i?92:22)*z((s-e-457+g)/(2039+o*113));return U+O*N+H+W-$-ct}function n0(o,t,s){Q||is();let e=o.theme,n=as[e],a=-o.lz.z,c=o.exit.y,r=17.91*e,h=t*.0147+s*.0064+r,i=s*.0113-t*.0079-r,l=R(h*.41,i*.41),u=R((h+i*.8)*2.9,(i-h*.66)*2.9),d=R((h-i*.36)*9,(i+h*.25)*9),f=Math.abs(t),p=R(s*.0068+r,t*.0041),m=z(f/520)*64,x=1-.48*z((f-135)/243),M=t+18*R(i*.73,h*.77)+x*(3.8*u+.73*d)+m*R(i*.18,h*.23),g=s+31*R(i*.39+3,h*.45)+7*R(h-.5,i*.84)+1.52*d+m*R(h*.22,i*.15),y=n[4],b=hs(e,M,g,a,y,n[5],l),w=b-o.site.drop;if(s<5200&&f<4200){let E=n[3]-g+145*Math.sin(M*.006+r)+91*p,T=1-z((f-280)/940);if(e===2||e===5||e===3){let H0=e===2?M:-M,W0=X((s-(e===2?763:1090))/945),B0=e===3?190:97;T*=1-z((H0+69*l-B0)/(e===3?242:156))*Math.min(1,W0*2.65)}let A=-387-.37*s+118*l+56*p+24*u;w=tt(w,_(w-40,A,T*z((E+481)/559)),24);let C=e===4?1.16:e===0?.65:e===7?.32:e===6?.27:0,P=z((f-34)/107)*z((3120-s)/910),j=t*.009+s*.0041+r+.075*l,D=s*.0088-t*.0051-r+.055*p,U=1-Math.abs(o0(j,D)-.24),O=1-Math.abs(o0(2.82*j+.43*D,j*.52-2.73*D)+.19),N=P*(18*U+8*O-16);w=cs(ns[e],M+N,g-.63*N,w,C);let H=y*(M*.7+t*.3),G=43*Math.sin(s*.0056+r)+34*p,W=e===2||e===5,it=(e===4?107:e===6?252:e===1?156:e===3?175:e===7?126:190)+74*l+55*p,ct=(H-G)/Math.max(82,it),E0=X((s-n[1]-M*.53)/181),v0=X((s-n[2]+M*.72)/205),A0=s-n[3]+68*l+112*p+M*y*.52,T0=.355*s+205+42*E0+33*v0+19*p-12*l-24*z((2200-c)/650),P0=W||e===3?z((H-59)/139)*z((s-315)/250):0,L0=-T0-130*ct*ct-P0*(W?1320:1010),C0=X((M*y-125-93*p)/84)*X((s-n[1])/261),j0=X((M*y+141+52*l)/116)*X((s-n[2]-253)/309),U0=C0+j0;w=tt(w,_(w-17,-.39*s-136,Math.min(1,U0*1.65)),11),w=tt(w,_(w-34,L0,(1-z((A0+67)/150))*z((s+112)/161)),19);let F0=z((f-33)/88),O0=X((M*y-167-85*p+.18*(g-n[1]))/93),R0=X((M*y+143-57*l-.24*(g-n[2]))/68);w-=F0*(O0*118+R0*86)*z((s-35)/135)*z((n[3]+216-s)/318);let Bt=e===4||e===7,Vt=(Bt?3.6:5.5)*u+(Bt?1.5:2.4)*d;e===1&&(w+=6.2*Math.sin(.103*w+.0011*M)+2.6*Math.sin(w*.244-.0011*g)),w+=Vt*z((w+o.site.drop-4)/65);let Xt=P*z((w+o.site.drop-74)/270),D0=Xt*(e===1?21:37),N0=X((U-1)/.185),_0=X((O-1)/.085);w+=D0*(.33-.59*N0-.24*_0+.64*l+.27*p);let Zt=(w+M*.095+g*.051+16*p)*(e===1?.033:.014),Qt=Zt-Math.floor(Zt);w+=Xt*(z((Qt-.38)/.16)-Qt)*(e===1?7:14);let q0=z((5200-s)/500)*z((4200-f)/500);w=_(b-o.site.drop,w,q0);let G0=(1-z((f-20-z(s/1200)*18)/58))*z((s+240)/171)*z((n[3]+258-s)/255),Kt=-.357*s-190-8*l+11*p+Vt+24*z((2200-c)/650);w>Kt&&(w=_(w,Kt,G0))}if(s<355&&f<994){let E=z((f-1.35)/21),T=21*R(t*.028,r+5)+2.6*R(t*.165,r)-7,A=.12+E*(T+z((f-31)/300)*(117*R(t*.004+11,r)-49)),C=Math.max(0,s-A),P=F(C/n[0]),j=1-(1-P)*(1-P),D=z((f-1.35)/5)+z((-s-2)/6),U=26*E*l+28*z((-s-2)/118)*p+3*E*u+105*z((-s-3)/340)+Math.min(1,D)*(.62*d+.27*R(.77*t,r+s*.81)),O=R(.48*t-.14*s,r+s*.19),N=(9*u+4*d+1.6*O+1.1*R(t*1.31,s*.32))*j,H=U+N-(245+22*l+31*p)*j,G=1-z((f-62)/204),W=1-z((f-240)/675),$=(1-z((C-n[0]*.81)/115))*z((s+990)/626);w=_(w,tt(w,H,5),W*$),w=_(w,H,G*(1-z((C-2)/18))*z((s+298)/250))}if(s>0&&s<495&&f<230){let E=rs(e,t,s,w,r,u,d);w=_(w,E,z(s/24)*z((495-s)/52)*z((230-f)/44))}let v=z((Math.abs(t-o.lz.x)-221)/219),L=1-z((Math.abs(s-a)-253)/642),k=(1-v)*L,S=z((Math.abs(t-o.lz.x)+Math.abs(s-a)*.51-178)/425),I=(3.1*l+1.2*u)*S;return c+_(w,I-o.site.drop,k)}var r0=[["\\uBCA8\\uB8E8\\uC544 \\uCCA8\\uBD09","\\uC11C\\uC54C\\uD504\\uC2A4",2700,1260,62,2993,1389,.35,.76],["\\uCF54\\uD37C \\uBA54\\uC0AC","\\uBBF8\\uAD6D \\uB0A8\\uC11C\\uBD80",2250,1190,13,2787,1021,-.52,.45],["\\uC194\\uBE44\\uD06C \\uD53C\\uC624\\uB974","\\uB178\\uB974\\uC6E8\\uC774 \\uC11C\\uD574\\uC548",1402,1390,3,3384,0,.59,.63],["\\uC2DC\\uD2F0 \\uD06C\\uB808\\uC2A4\\uD2B8","\\uBD81\\uBBF8 \\uC11C\\uBD80",2180,1300,-68,3083,862,-.38,.24],["\\uB8E8\\uB9C8 \\uC124\\uBD09","\\uB3D9\\uD788\\uB9D0\\uB77C\\uC57C",3210,1460,68,3512,1717,.15,.38],["\\uCF54\\uB784 \\uD5E4\\uB4DC","\\uD638\\uC8FC \\uB0A8\\uB3D9\\uBD80",1288,1280,-2,3092,0,-.62,.82],["\\uC544\\uCE74\\uB124 \\uB2A5\\uC120","\\uC77C\\uBCF8 \\uC911\\uBD80",2450,1210,-27,2825,1214,.48,.27],["\\uB178\\uB974\\uB2EC \\uBE59\\uBCBD","\\uBD81\\uADF9\\uAD8C",2390,1410,12,3411,963,-.59,.62]],e0=r0.map(([o,t,s,e],n)=>({name:o,origin:t,theme:n,altitude:s,drop:e})),yt=class{constructor(t=0){this.theme=Number.isInteger(t)&&e0[t]?t:0,this.site=e0[this.theme];let[,,s,e,n,a,c,r,h]=r0[this.theme];this.exit={x:0,y:s,z:0,yaw:0},this.lz={x:n,y:s-e,z:-a,r:this.theme===3?90:110},this.water=c,this.drift=r,this.tail=h}ground(t,s){return n0(this,t,-s)}height(t,s){return Math.max(this.water,this.ground(t,s))}wet(t,s){return this.ground(t,s)<this.water}wind(t,s,e,n,a={}){let c=t*.0027-e*.0031+s*.0039+n*.14+this.theme*41,r=.22*Math.sin(c),i=(.16+.84*z((s-this.lz.y)/82))*(.3+.7*z(-e/155));return a.x=i*(this.drift+r),a.y=i*(.065*Math.sin(c*2.17-.006*e)+.07*Math.cos(c*.73)),a.z=i*(-this.tail+r-.1*Math.cos(.18*n+e*.0017)),a}};function a0(o,t,s){let e=ft[o],n=Jt(new yt(o),new lt(t)),a=xt(n.relief,s),{features:c,paths:r}=$t(n,s),h=t0(n,c,r,e);return{world:n,features:c,mesh:a,photo:h,info:e}}function bt(o,t,s,e={}){let n=Math.cos(o),a=Math.sin(o),c=Math.cos(t),r=Math.sin(t),h=Math.cos(s),i=Math.sin(s);return e.fx=a*c,e.fy=r,e.fz=-n*c,e.rx=h*n+i*a*r,e.ry=-i*c,e.rz=h*a-i*n*r,e.ux=i*n-h*a*r,e.uy=h*c,e.uz=i*a+h*n*r,e.yaw=o,e.pitch=t,e.bank=s,e}function st(o,t,s,e,n,a,c={}){t-=o.x,s-=o.y,e-=o.z;let r=c.d=t*o.fx+s*o.fy+e*o.fz,h=a*o.focal/Math.max(.1,r);return c.x=n*.5+h*(t*o.rx+s*o.ry+e*o.rz),c.y=a*.5-h*(t*o.ux+s*o.uy+e*o.uz),c}function Ct(o,t,s){return o*(Math.sin(s*(t<0?9.2:8.4))+.48*Math.sin(s*(t<0?19.3:23.1)))}var Mt=z(.188/.86);function i0(o,t){let s=F(o.bank*1.3,-1,1),{tuck:e,flare:n}=o;return t.cx=-s*.016*(1-.47*Mt),t.cy=-.005+.117*n+e*.048,t.cz=-.182+(e*.52-n*.132)*(1-.9*Mt),t.hx=.946-(.219*Math.pow(e,1.4)-.031*n)*(1-.47*Mt),t.hy=-s*.096,t.hz=s*.047*(1-.9*Mt),t}var ot=[{name:"\\uC560\\uD504\\uD130\\uBC88",color:16737303,accent:16773584},{name:"\\uBCFC\\uD2B8",color:13039672,accent:1170621},{name:"\\uB9C8\\uB9B0",color:55551,accent:16646143},{name:"\\uC624\\uB85C\\uB77C",color:10706431,accent:6681087},{name:"\\uD50C\\uB808\\uC5B4",color:16068437,accent:16766528},{name:"\\uD3F4\\uB77C",color:16120831,accent:3321066}],ao=ot.map((o,t)=>"wing-pilot-kit-"+t+".webp"),l0=ot.map((o,t)=>"wing-pilot-flight-"+t+".webp"),fs=2*Math.PI,c0=o=>Math.max(-1,Math.min(1,o));function Ut(o,t,s,e){let n=(1+Math.min(1,(o.v||0)/88))*.006;return i0(o,e),e.x=e.cx+t*e.hx,e.y=e.cy+t*e.hy+Ct(n,t,s),e.z=e.cz+t*e.hz,e}var ls=288,h0=6,u0=.806;function us(o){let t=0,s=.34,e=0,n=0;if(o<25){t=(o%5-2)*.445;let r=(Math.floor(o/5)-2)*.5;s=Math.max(0,-r),e=Math.max(0,r)}else n=(o-24)*fs/12;let a=.5+o*.08,c=1.57+.7*e-.67*s;return{bank:t,tuck:s,flare:e,spin:n,v:64,time:a,rise:c,reach:4.26,fit:u0*1.28}}var jt=[];function f0(o,t){let s=Ut(o,t,o.time,{}),e=o.bank+o.spin,n=Math.cos(e),a=Math.sin(e),c=s.x*n+s.y*a,r=-s.x*a+s.y*n,h=o.side||0,i=Math.hypot(h,o.reach),l=Math.hypot(o.rise,i),u=(c*o.reach-s.z*h)/i,d=(c*h+s.z*o.reach)/i,f=(r*i-d*o.rise)/l,p=l-(r*o.rise+d*i)/l,m=o.fit*l/(2.48*p);return{x:(u*n-f*a)*m,y:-(u*a+f*n)*m}}function ds(o){let t=us(o),s=f0(t,-1),e=f0(t,1),n=e.x-s.x,a=e.y-s.y,c=1/(n*n+a*a);return{x:s.x,y:s.y,dx:n*c,dy:a*c}}function ps(o,t,s,e,n,a){let c=t.cam,r=t.pilot,h=r.left,i=r.right,l=r.x-c.x,u=r.y-c.y,d=r.z-c.z,f=l*c.fx+u*c.fy+d*c.fz,p=(l*c.rx+u*c.ry+d*c.rz)/f,m=(l*c.ux+u*c.uy+d*c.uz)/f,x=h.x-c.x,M=h.y-c.y,g=h.z-c.z,y=i.x-c.x,b=i.y-c.y,w=i.z-c.z,v=x*c.fx+M*c.fy+g*c.fz,L=y*c.fx+b*c.fy+w*c.fz;if(Math.min(v,L,f)<.25)return!1;let k=a*f/2.05,S=(x*c.rx+M*c.ry+g*c.rz)/v,I=(x*c.ux+M*c.uy+g*c.uz)/v,E=(y*c.rx+b*c.ry+w*c.rz)/L,T=(y*c.ux+b*c.uy+w*c.uz)/L,A=(E-S)*k,C=(I-T)*k,P=jt[s]??(jt[s]=ds(s)),j=A*P.dx+C*P.dy,D=C*P.dx-A*P.dy,U=e+k*(S-p)-j*P.x+D*P.y,O=n+k*(m-I)-D*P.x-j*P.y;return o.transform(j,D,-D,j,U,O),!0}function d0(o,t,s,e,n,a,c,r,h,i){let l=ls,u=t[l0[e]];if(!u||c<=0)return;let d=Math.round(2*c0((s.bank||0)/.89)),p=12+Math.round(2*c0((s.flare||0)-(s.tuck||0)))*5+d;if(o.save(),!(i?.pilot?.left&&ps(o,i,p,n,a,c))){let m=c/u0;o.translate(n,a),o.rotate(r),o.scale(m,m)}o.drawImage(u,p%h0*l,Math.floor(p/h0)*l,l,l,-.5,-.5,1,1),o.restore()}var Ft=Math.PI/2;function Ot(o,t,s){let e=o.phase,n=e==="exit",a=e==="landed",c=e==="crashed",r=o.phaseTime??o.time??0,h=e==="ready"?0:n?z(r/.85):1,i=a||e==="canopy"?1:F(o.opening||0),l=z((i-.035)/.82),u=a?z((r-.14)/.94):0,d=a?Math.sin(Math.PI*F(r/.55)):0,f=1-h,p=o.bank||0,m=l*z(((o.clearance??100)-1.2)*.51)*(1-u),x=p*(1-l*.58)*(1-u),M=c?z(r/.36):0,g=.12+.085*(o.flare||0),y=_(Ft,o.pitch||0,h)*(1-l)+Ft*l+g*m;return s.up=_(Math.max(f,l),1,u)*(1-M),s.pitch=_(_(y,Ft,u),-.055,M),s.bank=_(x,Math.sign(p||1)*.23,M),s.yaw=o.yaw||0,s.grip=l*(1-u),s.turn=p,s.age=r,s.open=i,s.seat=m,s.lift=n?Math.sin(Math.PI*F(r/.7)):0,s.sink=d*.115,s.lean=(.17+.024*Math.sin(2.2*t))*f+.19*s.lift+.05*u+d*.22,s.shake=.009*Math.sin(t*2.57)*f,s.y=o.y-s.sink,c&&o.impact?.kind==="ground"&&(s.y-=M*F((o.clearance||0)-.28)),s.crash=M,s.pressure=F(((o.v||0)-45)/22),s.extract=e==="opening"?z(r/.126)*(1-z((r-.126)/.264)):0,s.sweep=Math.max(o.flare||0,s.pressure*.59+(o.tuck||0)*.47,.73*s.lift)*(1-s.extract),s}function p0(o,t,s){bt(t.yaw,t.pitch,t.bank,t);let e=t.up,n=.023*t.turn*(1-e),a=_(.204,-.17-t.lean*.65,e),c=_(.793,.722,e);return s.x=o.x+t.rx*n+t.ux*a+t.fx*c,s.y=t.y+t.ry*n+t.uy*a+t.fy*c,s.z=o.z+t.rz*n+t.uz*a+t.fz*c,s}function x0(o,t){let s=o.phase==="canopy"||o.phase==="landed"?1:o.opening||0,e=z((s-.035)/.82),n=z((s+.035)/.91),a=z(s/.925),c=o.phase==="landed"||o.phase==="crashed",r=o.phaseTime??0,h=c?z((r-.08)/1.72):0,i=o.phase==="opening"?z((r-.09)/.72):1,l=(o.bank||0)*.65*(1-h)*e;return t.sin=Math.sin(l),t.cos=Math.cos(l),t.x=-h*1.28,t.y=(.24+i*(1.8+4.55*n))*(1-h)-.846*h,t.z=(.08+i*(3.5-3.64*n))*(1-h)+5.56*h,t.arc=(.16+1.14*a)*(1-h),t.half=(.118+3.582*a)*(1-h*.29),t.chord=.14+3.06*z((s-.01)/.64),t.air=a,t.fold=h,t.line=i,t}var zt=28,Rt=(o,t=1)=>"rgb("+[16,8,0].map(s=>Math.round((o>>s&255)*t)).join(",")+")",J="#182431",gt="#fff8ec";function Dt(o,t,s){t.d>.08&&s.d>.08&&(o.moveTo(t.x,t.y),o.lineTo(s.x,s.y))}function B(o,t,s,e,n,a,c){o.beginPath();for(let r=n;r<=a;r++){let h=t[r][s];if(h.d<.08)return;r===n?o.moveTo(h.x,h.y):o.lineTo(h.x,h.y)}for(let r=a;r>=n;r--){let h=t[r][e];if(h.d<.08)return;o.lineTo(h.x,h.y)}o.closePath(),o.fillStyle=c,o.fill()}var Nt=[0,.05,.09,.26,.5,.78,.87,.97,1,.27,.36,.46,.53,.46,.09],wt=class{constructor(t){this.frame={},this.mesh=Array.from({length:zt+1},()=>Nt.map(()=>({}))),this.pins=Array.from({length:7},()=>({})),this.tint=Rt(t.color),this.shade=Rt(t.color,.76),this.edge=Rt(t.accent)}at(t,s,e,n){let a=this.frame,c=a.cos*t+a.sin*s;return st(this.cam,this.f.x+c*this.cy-e*this.sy,this.f.y+a.cos*s-a.sin*t,this.f.z+c*this.sy+e*this.cy,this.w,this.h,n)}draw(t,s,e,n,a,c,r,h){this.cam=n,this.f=s,this.w=a,this.h=c;let i=x0(s,this.frame);this.sy=Math.sin(s.yaw||0),this.cy=Math.cos(s.yaw||0);let l=this.at(i.x,i.y,i.z,this.pins[6]);if(h&&n.pitch<.08&&l.d<.12||h&&n.pitch<-.15&&i.air>.92&&i.fold===0&&Math.abs(s.bank)<.31)return;let u=this.mesh,d=1-i.air,f=1.08*(1-z((i.air-.03)/.6)),p=Math.cos(f),m=Math.sin(f);for(let y=0;y<=zt;y++){let b=2*y/zt-1,w=b*b,v=Math.abs(b),L=Math.abs(Math.cos(Math.PI*3.5*b)),k=F((s.flare||0)+.94*Math.sign(b)*(s.bank||0)),S=i.arc*w*(.69+.31*w),I=i.chord*(1-.115*w),E=.025*Math.sin(3.71*r+b*Math.PI),T=b*i.half+i.x,A=i.fold*(.56*Math.sin(5.8*b)+.3*Math.sin(17*b));for(let C=0;C<Nt.length;C++){let P=Nt[C];C>=9&&C<=12&&(P+=(C===9?.74:C===10?.56:C===11?.7:.56)*v);let j=k*z((P-.5)/.49)*(.32+.69*v)*i.air,D=(.106*Math.sin(Math.PI*Math.sqrt(P))+.025*(1-P)+.0025)*I*(.73+.29*L),U=-(C>=13?-1:1)*D+(.053+.03*L)*I*Math.sin(Math.PI*P),O=(1-i.fold)*(U-S+.115*I*(P-.37)-.54*j+E)+i.fold*.084*L,N=I*(P-.48)+.178*w*i.air-.109*j+A;this.at(T+d*.094*Math.sin(b*38+r*14+P*18),i.y+p*O+m*N,i.z-m*O+p*N,u[y][C])}}t.save();let x=F(c/620,.52,2.4),g=i.sin*((n.x-s.x)*this.cy+(n.z-s.z)*this.sy)+(n.y-s.y)*i.cos>i.y;B(t,u,0,8,0,zt,this.tint);for(let y=0;y<7;y++){let b=y*4,w=b+4,v=u[b][4],L=u[w][4],k=t.createLinearGradient(v.x,v.y,L.x,L.y);k.addColorStop(0,this.shade),k.addColorStop(.52,this.tint),k.addColorStop(.92,this.tint),k.addColorStop(1,this.shade),B(t,u,0,8,b,w,k)}for(let y=0;y<2;y++)B(t,u,0,8,y?21:0,y?28:7,J),B(t,u,0,8,y?23:1,y?27:5,this.tint),B(t,u,0,8,y?22:5,y?23:6,this.edge);B(t,u,0,1,0,28,J),B(t,u,1,2,0,28,gt),B(t,u,6,7,0,28,J),B(t,u,9,10,7,21,gt),B(t,u,11,12,9,19,this.edge),g&&(B(t,u,8,13,0,28,this.shade),B(t,u,13,14,0,28,this.tint),B(t,u,14,0,0,28,J),B(t,u,9,10,7,21,gt),B(t,u,11,12,9,19,this.edge)),t.strokeStyle="rgba(45,38,52,.53)",t.lineWidth=.98*x,t.beginPath();for(let y=0;y<=28;y+=4){let b=u[y];Dt(t,b[0],b[4]),Dt(t,b[4],b[8])}t.stroke();for(let y=-1;y<=1;y+=2){let b=y<0?0:3,w=y<0?0:16,v=i.fold*i.fold,L=this.at(.16*y,.49-1.44*v,.042+.7*v,this.pins[b]),k=this.at(.28*y+.122*i.x,.44-1.27*v+.13*i.y,.024+.13*i.z+.58*v,this.pins[b+1]),S=this.at(y*.33,.81-.29*F((s.flare||0)+y*(s.bank||0))-1.77*v,-.19+.97*v,this.pins[b+2]);h||(t.strokeStyle=J,t.lineWidth=x*2.2,t.beginPath(),Dt(t,L,k),t.stroke());for(let I=0;I<3;I++){t.beginPath();for(let E=w;E<=w+12;E+=4){let T=I===2?S:k,A=u[E][2<<I];Math.min(T.d,A.d)<.1||(t.moveTo(T.x,T.y),t.quadraticCurveTo((T.x+A.x)*.5,(T.y+A.y)*.5+i.fold*c*.083,A.x,A.y))}t.strokeStyle=I===0?"rgba(29,42,58,.77)":I===1?"rgba(253,246,228,.67)":this.shade,t.lineWidth=x*.78,t.stroke()}}if(i.air<.625&&l.d>.13){let y=this.at(i.x+.16*Math.sin(3.9*r),i.y+.36,i.z+.41,this.pins[0]),b=.316*c*n.focal*F(3*i.line)*(1-i.air*1.6)*(1-i.fold)/Math.max(.1,y.d);if(y.d>.25&&b>1){let w=t.createRadialGradient(-.31*b,-.45*b,.04*b,0,0,b);w.addColorStop(0,"rgba(255,249,234,.24)"),w.addColorStop(.46,"rgba(255,255,255,.06)"),w.addColorStop(1,"rgba(1,8,17,.48)"),t.translate(y.x,y.y),t.rotate(-.45+.13*Math.sin(r*3.9)),t.scale(.66,1);for(let v=0;v<8;v++)t.beginPath(),t.moveTo(0,0),t.arc(0,0,b,v*Math.PI*.25,(v+1)*Math.PI*.25),t.fillStyle=v%2?gt:J,t.fill();t.beginPath(),t.arc(0,0,b,0,Math.PI*2),t.fillStyle=w,t.fill(),t.lineWidth=Math.max(.5,b*.052),t.strokeStyle=this.tint,t.stroke(),t.beginPath(),t.arc(0,0,b*.117,0,Math.PI*2),t.fillStyle=J,t.fill(),t.stroke()}}t.restore()}};var xs=ot.map((o,t)=>"wing-pilot-base-"+t+".webp");var m0=8,kt=224,M0=2.38,ms=[.13,.36,.64,.84,1.02,1.14,1.25,1.37,1.48,1.63,1.89],ys=[0,.16,.33,.48,.73,1.25],y0=[0,.71,1.325],Ms=[-.79,-.235,.345,.84,1.36];function It(o,t){for(let s=1;s<o.length;s++)if(t<.5*(o[s-1]+o[s]))return s-1;return o.length-1}function rt(o,t,s,e,n,a){o.drawImage(t,s%m0*kt+1,Math.floor(s/m0)*kt+1,kt-2,kt-2,e,n,a,a)}function bs(o,t,s,e,n,a){let c=Math.atan2(Math.sin(e.yaw-s.yaw),Math.cos(e.yaw-s.yaw));if(s.up>.5){if(s.grip<.54)return;let h=Math.min(n*1.16,a*1.03),i=z((-e.pitch-.18)/.92)*s.seat;if(i>.008){let u=.5*n-.5*h-F(c*a*e.focal,-n*.4,n*.4),d=Math.min(1,i*(2.1-1.15*Math.abs(c)));rt(o,t,46,u,a-h*(.44+d*.36),h)}let l=Math.min(n*.79,a*.994);for(let u=0;u<2;u++){let d=u*2-1,f=z((d*c+d*s.turn*.69+.55*s.sweep-.29)/.58);if(f<.005)continue;let p=u?n-l*(.68+.32*f):-l*.32*(1-f),m=a-l+.24*a*(.74-s.sweep)+.23*a*e.pitch;rt(o,t,47+u,p,Math.max(a-l,m),l)}return}let r=Math.min(.61*n,.69*a);for(let h=0;h<2;h++){let i=h*2-1,l=z((s.sweep+.064*i*s.turn-.53)/.49),u=z((c*i-.48)/.67),d=Math.max(l,u);if(d<.005)continue;let f=(.563+.326*u)*d,p=h?n-r*f:r*(f-1),m=a+r*(.025-.41*d-.436*u)+a*F(.18*(e.pitch-s.pitch),-.17,.094);rt(o,t,44+h,p,m,r)}}function zs(o,t,s){let e=s.yaw-t.yaw,n=Math.atan2(Math.sin(e),Math.cos(e));return o.phase==="ready"?F(Math.round(3-(n+.5)/.42),0,6):o.phase==="exit"?F(Math.round(6+12*t.age/.85),7,17):o.phase==="opening"?18+It(ms,t.age):o.phase==="canopy"?t.seat<.47?36:Math.abs(o.bank)>.32&&Math.abs(n)<.33?o.bank<0?42:43:F(Math.round(32-(n+.081)/.38),29,35):o.phase==="landed"?36+It(ys,t.age):o.phase==="crashed"&&t.up>.47?38:-1}function gs(o,t,s,e,n,a){let c=a.x-n.x,r=a.y-n.y,h=a.z-n.z,i=c*n.rx+r*n.ry+h*n.rz,l=-(c*n.fx+r*n.fy+h*n.fz),u=c*n.ux+r*n.uy+h*n.uz,d=Math.atan2(u,Math.hypot(i,l)),f=Math.atan2(Math.abs(i),l),p=It(Ms,d),m=It(y0,f),x=y0[m]*(i<0?-1:1),M=Math.cos(x),g=Math.sin(x),y=n.rx*M+n.fx*g,b=n.ry*M+n.fy*g,w=n.rz*M+n.fz*g,v=Math.atan2(-(y*a.ux+b*a.uy+w*a.uz),y*a.rx+b*a.ry+w*a.rz),L=M0*e;o.save(),o.translate(s.x,s.y),o.rotate(v),x<0&&o.scale(-1,1),rt(o,t,49+3*p+m,-.5*L,-.5*L,L),o.restore()}var St=class{constructor(t=0,s={}){this.kit=ot[t]?t:0,this.assets=s,this.pose={},this.spot={},this.tip={},this.hands={left:{},right:{}},this.frame={pilot:this.hands},this.chute=new wt(ot[this.kit])}eyeAt(t,s=t.time||0,e={}){return p0(t,Ot(t,s,this.pose),e)}draw(t,s,e,n,a,c=s.time||0,r=!1){let h=Ot(s,c,this.pose),i=this.assets[xs[this.kit]];if((h.open>0||s.phase==="opening"&&h.age>.087)&&this.chute.draw(t,s,h,e,n,a,c,r),r){i&&bs(t,i,h,e,n,a);return}let l=st(e,s.x,s.phase==="crashed"?h.y:s.y,s.z,n,a,this.spot);if(l.d<.16)return;let u=a*e.focal/l.d,d=zs(s,h,e);if(d>=0&&i){let m=M0*u;t.save(),t.translate(l.x,l.y),t.rotate((d===42||d===43?0:h.bank)-e.bank),rt(t,i,d,-.5*m,-.5*m,m),t.restore();return}let f=this.hands;bt(h.yaw,h.pitch,h.bank,f),f.x=s.x,f.y=h.y,f.z=s.z;let p=e.yaw-h.yaw+.22;if(i&&(Math.cos(p)<.91||e.pitch>h.pitch+.085||e.pitch<h.pitch-.511)){gs(t,i,l,u,f,e);return}for(let m=-1;m<=1;m+=2){let x=Ut(s,m,c,this.tip),M=m<0?f.left:f.right;M.x=s.x+f.rx*x.x+f.ux*x.y-f.fx*x.z,M.y=h.y+f.ry*x.x+f.uy*x.y-f.fy*x.z,M.z=s.z+f.rz*x.x+f.uz*x.y-f.fz*x.z}this.frame.cam=e,d0(t,this.assets,s,this.kit,l.x,l.y,2.05*u,h.bank-e.bank,c,this.frame)}dispose(){this.assets=null}};function _t(o){let t=Math.fround(o.x)*.119+Math.fround(o.z)*.913,s=t-Math.floor(t);return s>.997?0:s}function ws(o){o.sort((e,n)=>_t(e)-_t(n));let t=new Uint32Array(13),s=o.length;for(let e=0;e<=12;e++){let n=e/12,a=1-n*n*(3-2*n)+.003;for(;s&&_t(o[s-1])>a;)s--;t[e]=s}return t}function b0(o,t,s=!1){let e=new Map,n=t===Z?168:200;for(let r of o){let h=Math.floor(r.x/n)+65536*Math.floor(-r.z/n),i=e.get(h);i||(i={members:[],x0:1e6,x1:-1e6,y0:1e6,y1:-1e6,z0:1e6,z1:-1e6},e.set(h,i)),i.members.push(r),i.x0=Math.min(i.x0,r.x-r.w),i.x1=Math.max(i.x1,r.x+r.w),i.y0=Math.min(i.y0,r.y),i.y1=Math.max(i.y1,r.y+r.h),i.z0=Math.min(i.z0,r.z-r.d),i.z1=Math.max(i.z1,r.z+r.d)}let a=[...e.values()];a.sort((r,h)=>h.z0-r.z0);let c=0;for(let r of a){r.x=.5*(r.x0+r.x1),r.y=.5*(r.y0+r.y1),r.z=.5*(r.z0+r.z1),r.rx=r.x1-r.x,r.ry=r.y1-r.y,r.rz=r.z1-r.z,r.base=c,t===Z&&(s?r.cuts=ws(r.members):r.members.sort((h,i)=>i.h-h.h));for(let h of r.members)o[c++]=h;r.count=r.members.length,r.members=null,r.seen=!1}return a}var ks=[7835971,12026710,5145658,8358738,9673589,8561739,9926449,6783356];function qt(o){return[o>>>16&255,o>>8&255,o&255]}function Is(o,t,s,e,n){let{sun:a,trees:c,snow:r,id:h}=e,i=qt(e.stone),l=qt(e.sunlight),u=qt(ks[h]),d=h===3||h===1||h===6?[.49,.44,.61]:h===7?[.15,.284,.47]:[.412,.512,.632],{xyz:f,attrs:p}=t,m=f.length/3;for(let x=0;x<m;x++){let M=x*9,g=f[x*3],y=f[x*3+1],b=f[x*3+2],w=p[4*x]/127,v=p[4*x+1]/127,L=p[4*x+2]/127,k=(g-At)*.5|0,S=(dt-b)*.5|0,I=(k|S)<0||k>=Y||S>=nt?-4:(k+S*Y)*4,E=I<0?0:s[I+3]*.0022,T=I<0?0:s[I+2]*.0021,A=I<0?0:s[I+1]/255,C=I<0?0:s[I]*.0016,P=y<n,j=p[4*x+3]/127,D=F((j-.23)*1.3)*Math.max(0,w*a[0]+v*a[1]+L*a[2]),U=z((v-.37)*1.87),O=z((y-r+50-Math.max(0,.83-v)*316)/170)*z((v-.25)*1.76),N=h===1?0:z((c-y+174)/263)*z((v-.47)*2.44);o[M]=g,o[M+1]=P?n:y,o[M+2]=b,o[M+3]=g*.032+b*.017-y*.021,o[M+4]=b*.027-g*.013+y*(h===1?.058:.039);let H=.84+.13*U+.105*Math.cos(g*.0235+y*.027+b*.0127);for(let G=0;G<3;G++){let W=i[G]*(1-.27*U)+U*39,$=u[G]*(1.12-(G===0?1:.91)*E+T*(G===0?.33:-.28));W+=N*($-W),W+=(248-W)*O,W+=A*(156-W)*.68,P&&(W=G===0?12:G===1?110:149);let it=d[G]*(.77+v*.23)+l[G]*.00333*D;o[M+G+5]=Math.min(250,W*H*(it*(1-C))+(P?22:8))}o[M+8]=P?2:h===1?0:U}}function z0(o,t,s,e,n,a,c){let r=s.patches,h=o.memory,i=t(s.xyz.length*12),l=t(1089*o.point_size()),u=Lt.map(({layout:d,offsets:f})=>{let p=t(d.length*4);new Uint32Array(h.buffer,p,d.length).set(d);let m=t(f.length*4);return new Uint32Array(h.buffer,m,f.length).set(f),{addr:p,n:d.length,spans:m}});Is(new Float32Array(h.buffer,i,s.xyz.length*3),s,e,n,a);for(let d of r)d.v=i+36*d.offset;c.indices=u,c.scratch=l}function Ss(o,t){let s=t===Z,e=t===K,n=s?4:e?10:6,a=s?2:e?14:8,c=new Float32Array(o.length*9*n),r=new Uint32Array(o.length*3*a),h=b0(o,t),i=0,l=0;for(let u of o){let d=u.x,f=u.y,p=u.z,m=u.h,x=u.w,M=u.d,g=u.tile,y=(b,w,v,L,k,S,I,E,T=g)=>{c[i++]=b,c[i++]=w,c[i++]=v,c[i++]=L,c[i++]=k,c[i++]=S*u.light,c[i++]=I*u.light,c[i++]=E*u.light,c[i++]=T};if(s){let b=.25*(g%4)+.005,w=.005+.5*(1-(g>>2));y(d-x,f,p,b,w,156,170,172),y(d+x,f,p,b+.24,w,156,170,172),y(d+x,f+m,p+m*.238,b+.24,w+.49,304,323,312),y(d-x,f+m,p+m*.238,b,w+.49,304,323,312);for(let v of[0,1,2,0,2,3])r[l++]=v}else if(e){let b=m-u.roof+f,w=Math.max(1,Math.round(m/9)),v=0;for(let[L,k]of[[-x,M],[x,M],[x,-M],[-x,-M]])y(d+L,f,p+k,v++,0,146,153,191);v=0;for(let[L,k]of[[-x,M],[x,M],[x,-M],[-x,-M]])y(d+L,b,p+k,v++,w,237,211,189);y(d,f+m,p+M,.5,.5,253,150,112),y(d,f+m,p-M,2.5,.5,236,143,124);for(let L of[0,1,5,0,5,4,1,2,6,1,6,5,2,3,7,2,7,6,3,0,4,3,4,7,4,5,8,6,7,9,4,8,9,4,9,7,8,5,6,8,6,9])r[l++]=L}else{y(d,f,p,.5,0,91,97,102,0),y(d,f+m,p,.5,1,185,163,142,0),y(d-x,f+.45*m,p,0,.5,166,158,161,0),y(d+x,f+.55*m,p,1,.5,105,121,138,0),y(d,f+.6*m,p-M,.15,.21,143,137,133,0),y(d,f+.49*m,p+M,.72,.66,149,155,154,0);for(let b of[2,5,1,5,3,1,3,4,1,4,2,1,5,2,0,3,5,0,4,3,0,2,4,0])r[l++]=b}}for(let u of h)for(let d=0;d<u.count;d++){let f=(u.base+d)*a*3;for(let p=0;p<a*3;p++)r[f+p]+=n*d}return{a:c,ids:r,groups:h,stride:n,triangles:a}}function g0(o,t,s){let e=[];for(let n of[Z,K,vt]){let{a,ids:c,groups:r,stride:h,triangles:i}=Ss(s.filter(f=>f.type===n),n),l=t(a.byteLength),u=t(c.byteLength),d=t(Math.max(1,...r.map(f=>f.count*h))*o.point_size());new Float32Array(o.memory.buffer,l,a.length).set(a),new Uint32Array(o.memory.buffer,u,c.length).set(c);for(let f of r)f.v=l+f.base*h*36,f.ii=u+f.base*i*12,f.material=n===Z?1:n===K?3:0,f.scratch=d,f.elements=i*3*f.count,f.limit=n===Z?2140:n===K?3610:1150,e.push(f)}return e}function w0(o){return"#"+o.toString(16).padStart(6,"0")}var k0=(o,t)=>typeof OffscreenCanvas<"u"?new OffscreenCanvas(o,t):Object.assign(document.createElement("canvas"),{width:o,height:t});async function I0(){let o=Uint8Array.from(atob("AGFzbQEAAAABIwVgAAF/YAR/f39/AGAFf39/f38AYAN/f38AYAZ/f39/f38AAwoJAAABAgICAwIEBAUBcAEBAQUDAQARBgkBfwFBgIDAAAsHQgcGbWVtb3J5AgAEYmFzZQAACnBvaW50X3NpemUAAQd0ZXh0dXJlAAIFYmVnaW4AAwZyZW5kZXIABAZyZWxpZWYACAqnNAkIAEHAgsCAAAsEAEEwCykAIABBOGwgAUEDdGoiAUGEgMCAAGogAzYCACABQYCAwIAAaiACNgIAC3cAQQAgADYCnILAgABBACAENgKYgsCAAEEAIAE2AqCCwIAAQQAgAjYCpILAgABBACADNgKogsCAAEEAIAKyQwAAAD+UOAKsgsCAAEEAIAOyQwAAAD+UOAKwgsCAACABQQAgAiADbEECdCIC/AsAIABBACAC/AsACycAQQBBACgCtILAgABBAWo2ArSCwIAAIAAgASACIAMgBBCFgICAAAunDggOfwN9AX8BewZ9AXsFfQF7I4CAgIAAQfAAayIFJICAgIAAAkAgA0UNACAFQegAakEEaiEGIAVB4ABqQQRqIQdBACEIA0AgAkEIaigCACIJQTBsIQogASACQQRqKAIAIgtBMGxqIQwCQCABIAIoAgAiDUEwbGoiDigCLEEAKAK0gsCAACIPRg0AIA4gACANQSRsaiAEEIaAgIAACyABIApqIQoCQCAMKAIsIA9GDQAgDCAAIAtBJGxqIAQQhoCAgAALAkAgCigCLCAPRg0AIAogACAJQSRsaiAEEIaAgIAACwJAIAwoAigiECAOKAIoIhFxIAooAigiEnENACAAIA1BJGxqKgIgIRMCQAJAAkAgBA0AAkACQCAAIAtBJGxqKgIgIhRDAACAP14gE0MAAIA/XmogACAJQSRsaioCICIVQwAAgD9eaiINQQFNDQBBAiENDAELAkAgDUUNAEEBIQ0MAQsCQCAUIBOSIBWSIhNDpptEPF9FDQBBACENDAELQQFBAyATQ2Q7P0BgGyENCyAQIBFyIBJyQQFxDQIgCioCBCAOKgIEIhOTIAwqAgAgDioCACIUk5QgDCoCBCATkyAKKgIAIBSTlF0NAQwDCyAT/AAhDSAQIBFyIBJyQQFxDQELIA4gDCAKIAQgDRCHgICAAAwBCwJAAkAgEUEBcUUNACAFIA42AmhBACEJIAVB4ABqIQtBASERIAYhFgwBCyAFIA42AmBBASEJQQAhESAFQegAaiEWIAchCwsgFiALIBBBAXEiDhsgDDYCACAFQegAaiARIA5qIgxBAnRqIAVB4ABqIAkgDkEBc2pBAnRqIBJBAXEiDhsgCjYCAAJAIAwgDmpBAUcNACAF/Qy4HgU+AAAAAAAAAAAAAAAAIhcgBSgCYCIKKgIMQwAAgD8gCioCCJUiE5QgBSgCaCIMKgIMIhiTQ7geBT4gDCoCCCIZkyIaIBMgGZOVIhSUIBiSIhv9IAEgCioCECATlCAMKgIQIhyTIBSUIBySIh39IAL9CwI4IAUgDzYCXCAFQQA2AlggBSAK/QACGCAM/QACGCIe/eUBIBT9E/3mASAe/eQB/QsCSCAMKgIAIRVBACoCrILAgAAhHyAKKgIAISAgDCoCBCEhQQAqArCCwIAAISIgCioCBCEjIAUgHUNjJ/ZAlDgCQCAFIBtDYyf2QJQ4AjwgBUHjztiHBDYCOCAFICIgISAjICKTIBOUICGTIBSUkkNjJ/ZAlJI4AjQgBSAfIBUgICAfkyATlCAVkyAUlJJDYyf2QJSSOAIwIAUgFyAYIAUoAmQiDCoCDEMAAIA/IAwqAgiVIhOUIBiTIBogEyAZk5UiFJSSIhj9IAEgHCAMKgIQIBOUIByTIBSUkiIc/SAC/QsCCCAFIA82AiwgBUEANgIoIAUgHiAM/QACGCAe/eUBIBT9E/3mAf3kAf0LAhggBSAiICEgDCoCBCAikyATlCAhkyAUlJJDYyf2QJSSOAIEIAUgHyAVIAwqAgAgH5MgE5QgFZMgFJSSQ2Mn9kCUkjgCACAFQePO2IcENgIIIAUgHENjJ/ZAlDgCECAFIBhDYyf2QJQ4AgwgBUEwaiAKIAwgBCANEIeAgIAAIAVBMGogBSAMIAQgDRCHgICAAAwBCyAF/Qy4HgU+AAAAAAAAAAAAAAAAIh4gBSgCYCIMKgIMQwAAgD8gDCoCCJUiE5QiGCAFKAJoIgoqAgwiFZNDuB4FPiAKKgIIIhSTIBMgFJOVIhSUIBWSIhz9IAEgDCoCECATlCIZIAoqAhAiFZMgFJQgFZIiGv0gAv0LAjggBSAPNgJcIAVBADYCWCAFIAz9AAIYIhcgCv0AAhgiJP3lASAU/RP95gEgJP3kAf0LAkggCioCACEhQQAqAqyCwIAAIRUgDCoCACEbIAoqAgQhIkEAKgKwgsCAACEfIAwqAgQhHSAFIBpDYyf2QJQ4AkAgBSAcQ2Mn9kCUOAI8IAVB487YhwQ2AjggBSAfICIgHSAfkyATlCIcICKTIBSUkkNjJ/ZAlJI4AjQgBSAVICEgGyAVkyATlCIiICGTIBSUkkNjJ/ZAlJI4AjAgBSAeIBggBSgCbCIKKgIMIhSTQ7geBT4gCioCCCIhkyATICGTlSITlCAUkiIU/SABIBkgCioCECIhkyATlCAhkiIh/SAC/QsCCCAFIA82AiwgBUEANgIoIAUgFyAK/QACGCIe/eUBIBP9E/3mASAe/eQB/QsCGCAFIB8gHCAKKgIEIhiTIBOUIBiSQ2Mn9kCUkjgCBCAFIBUgIiAKKgIAIh+TIBOUIB+SQ2Mn9kCUkjgCACAFQePO2IcENgIIIAUgIUNjJ/ZAlDgCECAFIBRDYyf2QJQ4AgwgBUEwaiAFIAwgBCANEIeAgIAACyACQQxqIQIgCEEDaiIIIANJDQALCyAFQfAAaiSAgICAAAuEBQQBfwt9A38CeyAAQQAoArSCwIAANgIsQQAoApiCwIAAIgMqAiwhBCADKgIoIQUgAyoCJCEGIAMqAiAhByADKgIcIQggAyoCGCEJIAAgAyoCECABKgIEIAMqAgSTIgqUIAMqAgwgASoCACADKgIAkyILlJIgAyoCFCABKgIIIAMqAgiTIgyUkiADKgIwIg2UIg44AgAgACAIIAqUIAkgC5SSIAcgDJSSIA2MlCIHOAIEIAAgDkEAKgKsgsCAACIIIAUgCpQgBiALlJIgBCAMlJIiCowiC5RdQQF0IApDuB4FPl0iD3IgDiAIIAqUXkECdHIgB0EAKgKwgsCAACIFIAqUXkEEdHIgByAFIAuUXUEDdHIgCiADKgI0IgtDPQqXP5ReQQV0cjYCKEMAAAAAIQRDAAAAAEMAAIA/QwAAAAAgCiALQ9ejsD+UlSILQwAAgD9eQQFxIhAbIAtDAAAAAF0iERsiDCAMIAsgEBsgERsiC0Ncj0K/lEOuR+E/kiALlCELQ+F6lD4hDAJAAkACQCACQX5qDgIBAAILIAEqAiBDAACAQV0NAUMK1yM/IQwLIAMqAjggDJQhBAsgASoCICEGIAP9XQI8IRIgAf1dAhQhEyADKgJEIQkgASoCHCEMIAD9DAAAAAAAAAAAAAAAAAAAAAAgCv0gACABKgIMIg39IAEgASoCECAEkiIE/SAC/QsCCCAAIBMgEiAT/eUBIAv9E/3mAf3kASAMIAkgDJMgC5SS/SACIAb9IAP9CwIYAkAgDw0AIABDAACAPyAKlSIKOAIIIAAgBCAKlDgCECAAIA0gCpQ4AgwgACAKIAeUIAWSOAIEIAAgCiAOlCAIkjgCAAsLkh4RBX8BfQN/AX0Cfwl9AnsBfQl7AX8IfQR/AX0GfwR9AX8BfQJAQQAoAqiCwIAAIgUgACABIAAqAgQgASoCBF4iBhsiByACIAcqAgQgAioCBF4iCBsiCSoCBCIKQwAAAL+SjfwAIgsgBSALSBsiDCACIAcgCBsiAiABIAAgBhsiASABKgIEIAIqAgReIgcbIg0qAgQiDkMAAAC/ko38ACIAQQAgAEEAShsiD0wNACABIAIgBxsiECoCACIRIA0qAgAiEpMiEyAKIA6TIhSUIBAqAgQiFSAOkyIWIAkqAgAiFyASkyIYlJMiGYtDrkdhPV0NACAJ/QACGCAN/QACGCIa/eUBIhtDAACAPyAZlSIcIBOU/RMiHf3mASAQ/QACGCAa/eUBIh4gHCAYjJT9EyIf/eYB/eQBISAgCf0AAggiISAN/QACCCIa/eUBIiIgHf3mASAQ/QACCCIjIBr95QEiJCAf/eYB/eQBISUgGyAcIBaMlP0TIh/95gEgHiAcIBSU/RMiG/3mAf3kASEdICIgH/3mASAkIBv95gH95AEhHkMAAFhCQwAANEJDAACiQiADQQNGGyADQQFGG0EAKAKYgsCAACICKgIwICMgGv3kASAh/eQB/R8AlJUiHEMAAOA/XiAcQ5qZaUBeaiAcQzMz80BeaiAcQwAAaEFeaiAcQwAA8EFeaiAcQwAAeEJeaiEAIA8gDCAVQwAAAL+SjfwAIgEgDCABSRsgDyABShshJiAYIBSVIScCQCADDQBDNIC3O0MXt9E6Q2UZ4jsgBEECRiIIGyAEQQFGIgEbIShDAAAGQ0MAAPxCQwAAF0MgCBsgARshKSAXIBGTIAogFZOVISpBBCABIAgbQThsIABBA3QiAWoiB0GEgMCAAGooAgAiCUF/aiEDIAdBgIDAgABqKAIAIQsgCbIhFEMAAAA/IA6TIStDAAAAPyASkyEsIBMgFpUhLUMAAIA/IAIqAjQiCpUhFyAKQ2ZmJj+UIS4gAEEEIABBBEkbQQN0IgBB9IHAgABqKAIAIi9Bf2ohMCABQbiAwIAAaigCACExIABB8IHAgABqKAIAITIgL0EFbLIhM0EAKAKcgsCAACE0QQAoAqCCwIAAITVBACgCpILAgAAhNkEBIQEDQAJAICYgDCABQQFxIjcbIjggDyAmIDcbIjlMDQAgLSAqIDcbIgogJyAZQwAAAABeIgEbITogJyAKIAEbITsgObJDAAAAP5IiHCANIBAgNxsiACoCBJMgCpQgACoCAJIiCiAcIA6TICeUIBKSIhwgARshPCAcIAogARshPSA2IDlsIT4DQAJAID1DAAAAv5KN/AAiAUEAIAFBAEobIgEgNiA8QwAAAL+SjfwAIgAgNiAASBsiAE4NACAgICsgObKS/RMiGv3mASAdICwgAbOS/RMiH/3mASAN/QACGP3kAf3kASEbICUgGv3mASAeIB/95gEgDf0AAgj95AH95AEhGiA2IDlsIgcgAWohAiAHIABqIQcgNCABID5qQQJ0IgFqIQAgNSABaiEBA0ACQCAa/R8AIhMgASoCAF8NAEMAAIA/IBOVIgogF5QiFkMAAKC/lEMAAIA/kiIVQwAAAABdIQUgCyADIAogGv0fAoyUIhggFJSO/ABxIAlsIAMgCiAa/R8BlCIRIBSUjvwAcWpBAnQiBmotAAGzICmTICiUIRwCQCAEQQNHDQAgMSAGai0AAUH6fmqyQzSAtzuUIByTQwAAgD9DAAAAACAb/R8DIj8gP0MAAAAAXRsiPyA/QwAAgD9eG5QgHJIhHAtDAAAAACAVIAUbIRUCQCAIDQAgCkMAALBBYA0AIApDC7wyuZRDj8J1O5IgMiAwIBggM5SO/ABxIC9sQQJ0aiAwIBEgM5SO/ABxQQJ0ai0AAUHzfmqylCAckiEcC0PNzEw9IBwgFZRDAACAP5IiHCAcQ83MTD1dG/0TIBv95gH9+AEiHyAf/YUBIh8gH/1m/RsAIQUCQAJAIAogLl9FDQAgBUGAgIB4ciEFDAELIAVB////B3FDAAAAAEMAAIA/QwAAAABDPQo3QCAWQz0KN0CUkyIKQwAAgD9eQQFxIgUbIApDAAAAAF0iBhsiHCAcIAogBRsgBhtDAAB/Q5T8AEEYdHIhBQsgASATOAIAIAAgBTYCAAsgAEEEaiEAIAFBBGohASAdIBv95AEhGyAeIBr95AEhGiACQQFqIgIgB0gNAAsLIDwgOpIhPCA9IDuSIT0gPiA2aiE+IDlBAWoiOSA4Rw0ACwtBACEBIDcNAAwCCwsCQCADQQFHDQAgFyARkyAKIBWTlSE9QwAAAD8gDpMhP0MAAAA/IBKTITwgEyAWlSE6QwAAgD8gAioCNCIKlSEoIApDZmYmP5QhKSAAQQN0IgFB9IDAgABqKAIAIgZBf2ohAyABQfCAwIAAaigCACEIIAayIhOMIRRBACgCnILAgAAhMkEAKAKggsCAACE2QQAoAqSCwIAAIQkgBEEQSCELQQEhAQNAAkAgJiAMIAFBAXEiORsiMSAPICYgORsiBEwNACA6ID0gORsiCiAnIBlDAAAAAF4iARshLiAnIAogARshMyAEskMAAAA/kiIcIA0gECA5GyIAKgIEkyAKlCAAKgIAkiIKIBwgDpMgJ5QgEpIiHCABGyEYIBwgCiABGyERIAkgBGwhLwNAAkAgEUMAAAC/ko38ACIBQQAgAUEAShsiASAJIBhDAAAAv5KN/AAiACAJIABIGyIATg0AICAgPyAEspL9EyIa/eYBIB0gPCABs5L9EyIf/eYBIA39AAIY/eQB/eQBIRsgJSAa/eYBIB4gH/3mASAN/QACCP3kAf3kASEaIAkgBGwiByABaiECIAcgAGohByAyIAEgL2pBAnQiAWohACA2IAFqIQEDQAJAIBr9HwAiCiABKgIAXw0AIAggAyAa/R8CIBSUQwAAgD8gCpUiHJSO/ABxIAZsQQJ0aiADIBwgE5QgGv0fAZSO/ABxQQJ0aigCACIFQX9KDQBDAAAAACAcICiUIhZDAACgv5RDAACAP5IiFSAVQwAAAABdGyEVAkACQCALDQBDAACAP0MAAAAAIAVBCHZB/wFxQfV+arJDWDm0PJQiFyAXQwAAAABdGyIXIBdDAACAP14bQ3sULj+UIAVB/wFxQYB/arJD0ETYOpSSIBWU/RP9DAAAdEMAAH9DAAB/QwAAAAAgG/3lAf3mASAb/eQBIR8MAQsgFUMnoIk7lP0TIAVB////B3H9Ef2JAf2pAf37Af3mAUMAAIA/IBWT/RP95AEgG/3mASEfCyAf/fgBIh8gH/2FASIfIB/9Zv0bACEFAkACQCAcIClfRQ0AIAVBgICAeHIhBQwBCyAFQf///wdxQwAAAABDAACAP0MAAAAAQz0KN0AgFkM9CjdAlJMiHEMAAIA/XkEBcSIFGyAcQwAAAABdIjAbIhUgFSAcIAUbIDAbQwAAf0OU/ABBGHRyIQULIAEgCjgCACAAIAU2AgALIABBBGohACABQQRqIQEgHSAb/eQBIRsgHiAa/eQBIRogAkEBaiICIAdIDQALCyAYIC6SIRggESAzkiERIC8gCWohLyAEQQFqIgQgMUcNAAsLQQAhASA5DQAMAgsLIANBAkYiASAEQQ9KciEIIBcgEZMgCiAVk5UhPSADQQNGIARBEEhxIQlB4AFBqAEgARsgAEEDdGoiAUGEgMCAAGooAgAiBkF/aiELIAZBAnUiAEEDIARBAnVrbCEwIAAgBEEDcWwhLyABQYCAwIAAaigCACEEIAayIhWMIShDAAAAPyAOkyE/QwAAAD8gEpMhPCATIBaVITpDAACAPyACKgI0IgqVIRYgCkNmZiY/lCEYQQAoApyCwIAAIT5BACgCoILAgAAhOEEAKAKkgsCAACExQQEhAQNAAkAgJiAMIAFBAXEiNBsiOSAPICYgNBsiMkwNACA6ID0gNBsiCiAnIBlDAAAAAF4iARshLiAnIAogARshMyAyskMAAAA/kiIcIA0gECA0GyIAKgIEkyAKlCAAKgIAkiIKIBwgDpMgJ5QgEpIiHCABGyEpIBwgCiABGyEXIDEgMmwhNgNAAkAgF0MAAAC/ko38ACIBQQAgAUEAShsiASAxIClDAAAAv5KN/AAiACAxIABIGyIATg0AICAgPyAyspL9EyIa/eYBIB0gPCABs5L9EyIf/eYBIA39AAIY/eQB/eQBIRsgJSAa/eYBIB4gH/3mASAN/QACCP3kAf3kASEaIDEgMmwiByABaiECIAcgAGohAyA+IAEgNmpBAnQiAWohACA4IAFqIQEDQAJAIBr9HwAiCiABKgIAXw0AQwAAgD8gCpUiHCAa/R8ClCETIBwgGv0fAZQhFAJAAkAgCUUNACAwIBOOIBOTQxBYeT6UQwisfD6SIBWU/ABqIQcgLyAUIBSOk0MQWHk+lEP0/VQ7kiAVlPwAaiEFDAELIAsgEyAolI78AHEhByALIBQgFZSO/ABxIQULQwAAAAAgHCAWlCIUQwAAoL+UQwAAgD+SIhMgE0MAAAAAXRshEyAEIAcgBmxBAnRqIAVBAnRqKAIAIQcCQAJAIAhFDQBDAACAP0MAAAAAIAdBCHZB/wFxQfV+arJDWDm0PJQiESARQwAAAABdGyIRIBFDAACAP14bQ3sULj+UIAdB/wFxQYB/arJD0ETYOpSSIBOU/RP9DAAAdEMAAH9DAAB/QwAAAAAgG/3lAf3mASAb/eQBIR8MAQsgE0M7x4A7lP0TIAdB////B3H9Ef2JAf2pAf37Af3mAUMAAIA/IBOT/RP95AEgG/3mASEfCyAf/fgBIh8gH/2FASIfIB/9Zv0bACEHAkACQCAcIBhfRQ0AIAdBgICAeHIhBwwBCyAHQf///wdxQwAAAABDAACAP0MAAAAAQz0KN0AgFEM9CjdAlJMiHEMAAIA/XkEBcSIHGyAcQwAAAABdIgUbIhMgEyAcIAcbIAUbQwAAf0OU/ABBGHRyIQcLIAEgCjgCACAAIAc2AgALIABBBGohACABQQRqIQEgHSAb/eQBIRsgHiAa/eQBIRogAkEBaiICIANIDQALCyApIC6SISkgFyAzkiEXIDYgMWohNiAyQQFqIjIgOUcNAAsLQQAhASA0DQALCwuJAQEBf0EAQQAoArSCwIAAQQFqNgK0gsCAAAJAAkAgBUUNACAFQf//A0YNAQNAIAAgASACIAQgBWgiA0ECdGooAgAiBkECdGogBCAFIAN2QX9zaCADaiIDQQJ0aigCACAGa0EAEIWAgIAAQX8gA3QgBXEiBQ0ACwsPCyAAIAEgAiADQQAQhYCAgAAL"),s=>s.charCodeAt(0)),{instance:t}=await WebAssembly.instantiate(o);return t.exports}var Et=class{constructor(t,s){this.canvas=t,this.g=t.getContext("2d",{alpha:!1,desynchronized:!0}),this.layer=k0(1,1),this.ctx=this.layer.getContext("2d"),this.api=s,this.point={},this.projected={},this.items=[],this.mem=s.memory}init(t,s,e){let{api:n}=this,{info:a,world:c,shade:r,maps:h}=t;this.info=a,this.world=c,this.pilot=new St(s,e),this.sky=t.sky,this.skyColor=w0(a.zenith),this.mist=w0(a.haze),this.horizon=[.492,.418,.441,.585,.545,.57,.401,.503][a.id],this.lights=a.sun,this.tint=a.id===7?"#c3e2ff":"#f9f5ff";let i=n.base(),l=m=>{let x=i;return i+=m+15&-16,i>n.memory.buffer.byteLength&&n.memory.grow(Math.ceil((i-n.memory.buffer.byteLength)/65536)),x},u=t.mesh||xt(c.relief,r);z0(n,l,u,t.photo,a,c.water,this),this.tiles=new pt(u.patches,u.xyz,{orderOnly:!0}),this.objects=g0(n,l,t.features);let d=k0(1024,1024),f=d.getContext("2d",{willReadFrequently:!0});f.globalCompositeOperation="copy",f.imageSmoothingQuality="high";let p=0;for(let m of[0,1,4,5,3]){let x=h[m];for(let M=0;M<=6;M++){let g=1024>>M;f.drawImage(x,0,0,g,g);let y=l(g*g*4);new Uint8Array(n.memory.buffer,y,g*g*4).set(f.getImageData(0,0,g,g).data),n.texture(p,M,y,g)}p++}d.width=d.height=1,this.eye=l(72),this.color=i,this.w=this.h=0}resize(t,s){if(this.w===t&&this.h===s)return;this.w=this.canvas.width=this.layer.width=t,this.h=this.canvas.height=this.layer.height=s,this.depth=this.color+t*s*4;let e=this.depth+t*s*4,{mem:n}=this;e>n.buffer.byteLength&&n.grow(Math.ceil((e-n.buffer.byteLength)/65536)),this.view=new Float32Array(n.buffer,this.eye,18),this.z=new Float32Array(n.buffer,this.depth,t*s),this.frame=new ImageData(new Uint8ClampedArray(n.buffer,this.color,t*s*4),t,s)}backdrop(t,s){let e=this.w,n=this.h,a=this.g,c=t.focal*n,r=this.info.id,h=F(t.pitch,-1.3,1.3),l=r===3||r===5?1.6:r===2?1.19:1.045,u=1/Math.max(.78,Math.cos(h)),d=Math.PI*c*u,f=c/l*u,p=this.horizon+.055*(s.y-this.world.lz.y)/this.world.site.drop,m=Math.atan2(Math.sin(t.yaw),Math.cos(t.yaw)),x=d*(.5+m/Math.PI),M=f*(1-p-l*h);a.fillStyle=t.pitch<-.5?this.mist:this.skyColor,a.fillRect(0,0,e,n),a.save(),a.translate(e*.5,n*.5),a.rotate(-t.bank),a.drawImage(this.sky,-x,-M,d+.5,f),a.scale(-1,1),x<Math.max(e,n)&&a.drawImage(this.sky,x,-M,d+.75,f),d-x<Math.max(e,n)&&a.drawImage(this.sky,x-d*2,-M,d+.75,f),a.scale(-1,1);let g=a.createLinearGradient(0,f*.57-M,0,f*.969-M);if(g.addColorStop(0,this.mist+"00"),g.addColorStop(1,this.mist),a.fillStyle=g,a.fillRect(-2*e,f*.57-M,e*4,n*3+f),M<.75*n){let y=a.createLinearGradient(0,-M,0,f*.152-M);y.addColorStop(0,this.skyColor),y.addColorStop(1,this.skyColor+"00"),a.fillStyle=y,a.fillRect(-e,-M-1,e*2,f*.154)}a.restore()}draw(t,s,e,n,a,c){this.resize(e,n);let{g:r,api:h,view:i,tiles:l,info:u}=this;i[0]=s.x,i[1]=s.y,i[2]=s.z,i[3]=s.rx,i[4]=s.ry,i[5]=s.rz,i[6]=s.ux,i[7]=s.uy,i[8]=s.uz,i[9]=s.fx,i[10]=s.fy,i[11]=s.fz,i[12]=n*s.focal,i[13]=6150,i[14]=a,i[15]=u.haze>>>16,i[16]=u.haze>>8&255,i[17]=u.haze&255,l.refresh(s),h.begin(this.color,this.depth,e,n,this.eye);for(let d of l.order){if(!d.mask)continue;let f=this.indices[d.key];h.relief(d.v,this.scratch,f.addr,f.n,f.spans,d.mask)}for(let d of this.objects){let f=d.x-s.x,p=d.y-s.y,m=d.z-s.z;mt(d,f,p,m)>d.limit||!Pt(d,s,f,p,m,0)||h.render(d.v,d.scratch,d.ii,d.elements,d.material)}this.backdrop(s,t),this.ctx.putImageData(this.frame,0,0),r.drawImage(this.layer,0,0),this.paintLanding(t,s),this.pilot.draw(r,t,s,e,n,a,c)}paintLanding(t,s){let{lz:e}=this.world,n=this.w,a=this.h,c=this.g,r=st(s,e.x,e.y+.088,e.z,n,a,this.projected);if(r.d<1||r.d>3850||r.x<-.5*n||r.x>n*1.5||r.y<-.7*a||r.y>1.6*a)return;let h=this.z[F(r.y|0,0,a-1)*n+F(r.x|0,0,n-1)];if(h>0&&1/h<r.d-22)return;let i=s.focal*a/r.d;c.save(),c.translate(r.x,r.y),c.rotate(-s.bank),c.scale(i,i*F((s.y-e.y)/r.d,.02,1.25)),c.fillStyle="#ef5522",c.strokeStyle="#fff",c.lineWidth=2,c.beginPath(),c.arc(0,0,9,0,Math.PI*2),c.fill(),c.stroke(),c.beginPath(),c.arc(0,0,20,0,Math.PI*2),c.stroke(),c.fillStyle="#fff";for(let l=0;l<4;l++)c.fillRect(-1,45,2,16),c.rotate(Math.PI*.5);c.restore()}dispose(){this.pilot?.dispose(),this.layer.width=1,this.world=null}};postMessage({kind:"ready"});var at=null,Gt=null,Ht=0,Wt=null,S0=o=>{if(o)for(let t of Object.values(o))t?.close?.()};onmessage=async o=>{let t=o.data,{gen:s,kind:e}=t;try{if(e==="setup"){Ht=s;let n=a0(t.id,t.dem,t.shade),a={gen:s,kind:"data",features:n.features},c=[];if(t.raster){let r=at?.api||await I0();if(s!==Ht)return;at?.sky?.close?.(),at?.dispose(),Gt??(Gt=new OffscreenCanvas(1,1)),S0(Wt),Wt=t.sprites,(at=new Et(Gt,r)).init({...n,maps:t.maps,sky:t.sky},t.kit,Wt),S0(t.maps)}else a.photo=n.photo,a.mesh=n.mesh,c.push(n.photo.buffer,n.mesh.xyz.buffer,n.mesh.attrs.buffer);postMessage(a,c)}else if(e==="frame"&&s===Ht){let n=performance.now();at.draw(t.p,t.c,t.w,t.h,t.t,t.first);let a=Gt.transferToImageBitmap();postMessage({kind:"frame",gen:s,image:a,number:t.number,ms:performance.now()-n},[a])}}catch(n){postMessage({kind:"error",gen:s,message:n.message,stack:n.stack})}};})();
`],{type:"application/javascript"}));let t=this.worker=new Worker(this.workerUrl);t.onmessage=e=>{if(this.worker!==t){e.data?.image?.close?.();return}this.revoke(),e.data.kind!=="ready"&&this.message(e.data)},t.onerror=t.onmessageerror=e=>{this.worker===t&&(e.preventDefault?.(),this.reject||this.scenery>=0?this.fail(e.message||"Worker unavailable"):this.stopWorker())}}catch{this.stopWorker()}this.resize()}}revoke(){this.workerUrl&&URL.revokeObjectURL(this.workerUrl),this.workerUrl=null}stopWorker(){this.worker?.terminate(),this.worker=null,this.revoke(),this.busy=!1,this.pending=null,this.mail=this.blit=null,this.engine==="worker"&&(this.engine="local",this.canvas=vh())}async setup(t,e,n,s){let r=this.worker,o=[];if(t.raster){let[a,l,c]=await Promise.all([ay(n),Promise.all(e.map(h=>createImageBitmap(h))),createImageBitmap(s)]);o=[...Object.values(a),...l,c],t.sprites=a,t.maps=l,t.sky=c}if(t.gen!==this.gen||r!==this.worker){for(let a of o)a.close?.();return null}return new Promise((a,l)=>{this.accept=a,this.reject=l,r.postMessage(t,o)})}onLost(t){t||(this.scenery=-1,this.lost=!0,this.error(new Error("WebGL context lost")))}async load(t,e){if(this.lost&&(this.dispose(),this.lost=!1),this.init(),this.resize(),this.scenery===t.site&&this.world&&(this.kit===t.kit||this.viewport))return this.kit!==t.kit&&(this.viewport.pilotAt(t.kit),this.kit=t.kit),this.reset(),this.world;let n=++this.gen;this.scenery=-1;let s=Sn[t.site],r=!this.viewport,o=r?Ad(t.kit):[];Hd(s.sky,o),e(8,"\uC0B0\uC545 \uC9C0\uD615\uC744 \uBD88\uB7EC\uC624\uB294 \uC911");let[{world:a,shade:l},c,h,u]=await Promise.all([Gd(t.site),fl(s.sky),Promise.all(el.map(fl)),Promise.all(o.map(async v=>[v,await fl(v)]))]);if(this.gen!==n)return null;let f=Object.fromEntries(u);this.world=a,e(34,"\uBE5B\uACFC \uC9C0\uD615\uC744 \uB9DE\uCD94\uB294 \uC911");let d,g=a.relief.dem;if(this.worker){let v={kind:"setup",gen:n,id:t.site,dem:g,shade:l,kit:t.kit,raster:r},m;try{let p=new Promise((y,x)=>{m=setTimeout(()=>x(Error("Terrain worker timeout")),9e3)});d=await Promise.race([this.setup(v,h,f,c),p])}catch{if(this.gen!==n)return null;this.stopWorker(),this.accept?.(null),this.accept=this.reject=null}finally{clearTimeout(m)}}if(this.gen!==n||(d||(d=Wd(t.site,g,l)),e(71,"\uBE44\uD589 \uC7A5\uBE44\uB97C \uD655\uC778\uD558\uB294 \uC911"),await gh(),this.gen!==n))return null;if(sh(a,d.features),this.engine!=="worker"){let v={...d,maps:h,world:a,sky:c,info:s,shade:l};if(this.viewport){this.viewport.load(v,t.kit);let m=this.viewport,{renderer:p,lens:y,scene:x}=m;if(p.compileAsync){m.preparing=!0;try{await p.compileAsync(x,y)}finally{m.preparing=!1,m!==this.viewport&&m.dispose()}}}else{this.local?.dispose();let m=await Dd();if(this.gen!==n)return null;this.local=new ul(this.canvas,m),this.local.init(v,t.kit,f)}}return this.gen!==n?null:(this.scenery=t.site,this.kit=t.kit,this.reset(),e(93,"\uC774\uB959 \uC9C0\uC810\uC744 \uD655\uC778\uD558\uB294 \uC911"),a)}reset(){this.follow.reset(),this.viewport?.follow.reset(),this.resetMetrics(),this.revision++,this.pending=null,this.dirty=!0}resetMetrics(){this.clock.reset()}snapshot(t){let e=this.stats;for(let n of["x","y","z","v","yaw","pitch","bank","flare","tuck","phase","phaseTime","time","opening","clearance","rollRate","brake","g"])e[n]=t[n];return e.impact=t.impact,e}draw(t,e,n,s){if(this.scenery<0)return null;let r=performance.now();if(this.dirty=!1,this.engine==="webgl"){let l=this.viewport.draw(t,e,n,s);return this.clock.sample(r,performance.now()-r),this.received++,l}let o=ji(t,wi(t,s,this.pose),this.eye),a=this.follow.follow(this.world,t,o,e,this.aspect,n.first,n.look,s,n.motion);return this.engine==="local"?(this.local.draw(t,a,this.pw,this.ph,s,n.first),this.clock.sample(r,performance.now()-r),this.received++):(this.pending={kind:"frame",gen:this.gen,number:this.revision,p:this.snapshot(t),c:a,w:this.pw,h:this.ph,t:s,first:n.first},this.send()),a}send(){if(this.busy||!this.pending||!this.worker)return;let t=this.pending;this.pending=null,this.busy=!0,this.started=performance.now(),this.worker.postMessage(t)}message(t){if(t.kind==="frame"){if(this.busy=!1,this.gen!==t.gen||t.number!==this.revision){t.image.close(),this.send();return}let e=t.image,n=this.canvas;(n.width!==e.width||n.height!==e.height)&&(n.width=e.width,n.height=e.height),this.mail?this.mail.transferFromImageBitmap(e):(this.blit.drawImage(e,0,0),e.close());let s=performance.now();this.clock.sample(s,t.ms),this.received++,this.delay=s-this.started,this.send(),this.present?.(),this.present=null;return}if(this.gen===t.gen){if(t.kind==="error"){this.fail(t.message);return}this.accept?.(t),this.accept=this.reject=null}}fail(t){let e=new Error(t);this.reject?(this.reject(e),this.reject=this.accept=null):this.error(e)}async prime(t,e){let n=this.gen;if(this.engine==="worker"){let s=new Promise((r,o)=>{let a=setTimeout(()=>o(Error("Raster startup timed out")),18e3);this.present=()=>{clearTimeout(a),r()}});this.draw(t,0,e,0),await s}else this.draw(t,0,e,0);this.gen===n&&(await gh(),await gh())}dispose(){this.gen++,this.scenery=-1,this.revision++,this.worker?.terminate(),this.worker=null,this.revoke(),this.viewport?.preparing||this.viewport?.dispose(),this.viewport=null,this.local?.dispose(),this.local=null,this.engine=null,this.world=null,this.accept?.(null),this.accept=this.reject=null,this.present?.(),this.present=null,this.busy=!1,this.pending=null,this.mail=this.blit=null}};var $d=["KeyA","KeyD","KeyW","KeyS","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"],Kd={KeyC:"camera",Digit1:"first",Digit2:"quarter",Escape:"escape",KeyP:"pause",Space:"space",KeyR:"retry",KeyM:"mute",KeyH:"hud",KeyF:"expand",KeyE:"deploy",Enter:"enter"},ns=i=>{i.cancelable&&i.preventDefault()},ly=(i,t=1)=>Math.sign(i)*Math.pow(et((Math.abs(i)-.04)/.96),1.34)*t,vl=class{constructor(t,e,n,s){this.element=t,this.options=e,this.mode=n,this.action=s,this.stick=document.querySelector("#stick"),this.thumb=document.querySelector("#thumb"),this.look={x:0,y:0,zoom:1},this.keys=new Set,this.touched=matchMedia("(pointer:coarse)").matches||navigator.maxTouchPoints>0,this.element.classList.toggle("touch",this.touched),this.reset(),t.addEventListener("pointerdown",r=>this.press(r)),addEventListener("pointermove",r=>this.move(r),{passive:!1});for(let r of["pointerup","pointercancel","lostpointercapture"])addEventListener(r,o=>this.release(o));addEventListener("keydown",r=>this.key(r,!0)),addEventListener("keyup",r=>this.key(r,!1)),t.addEventListener("contextmenu",ns),t.addEventListener("wheel",r=>{(n()==="flying"||n()==="replay")&&!this.options.first&&(ns(r),this.look.zoom=et(this.look.zoom*Math.exp(r.deltaY*82e-5),.74,2.3))},{passive:!1})}reset(){this.keys.clear(),this.left=this.right=null,this.x=this.y=this.a=this.b=0,this.holdX=this.holdY=0,this.dx=this.dy=this.yaw=this.pitch=0,this.look.x=0,this.look.y=0,this.look.zoom=1,this.spring=!1,this.tilt=!1,this.stick.classList.remove("press"),this.stick.style.removeProperty("transform"),this.thumb.style.transform=""}key(t,e){let n=t.code;if(!e){this.keys.delete(n);return}if(!(t.ctrlKey||t.altKey||t.metaKey)&&!((n==="Enter"||n==="Space")&&t.target.matches("button:focus-visible,a:focus-visible,input"))&&!(t.target.matches('input[type="range"]')&&$d.includes(n))){if($d.includes(n)){this.mode()==="flying"&&(ns(t),this.keys.add(n));return}Kd[n]&&(ns(t),t.repeat||this.action(Kd[n]))}}press(t){if(t.target.closest("button,a,input,dialog,.modal,[data-no-drag]"))return;let e=this.mode(),n=e==="flying";if(!n&&e!=="replay"&&e!=="ready")return;let s=t.pointerType==="mouse",r=n&&(s&&t.button===0||!s&&t.clientX<innerWidth*.58),o=r?"left":"right";if(this[o]===null){t.pointerType==="touch"&&!this.touched&&(this.touched=!0,this.element.classList.add("touch")),ns(t);try{this.element.setPointerCapture(t.pointerId)}catch{}if(this[o]=t.pointerId,r){this.stick.classList.add("press");let a=this.stick.getBoundingClientRect(),l=a.left+a.width*.5,c=a.top+a.height*.5;this.radius=a.width*.365;let h=Math.hypot(t.clientX-l,t.clientY-c)<a.width*.54;this.cx=h?l:et(t.clientX,24,innerWidth-24),this.cy=h?c:et(t.clientY,24,innerHeight-24),this.stick.style.transform="translate3d("+(this.cx-l)+"px,"+(this.cy-c)+"px,0)",this.updatePointer(t)}else this.sx=t.clientX,this.sy=t.clientY,this.baseYaw=this.look.x,this.basePitch=this.look.y,this.spring=!1}}updatePointer(t){let e=(t.clientX-this.cx)/this.radius,n=(t.clientY-this.cy)/this.radius,s=Math.hypot(e,n)||1,r=et(s)/s,o=ly(et(s),this.options.sensitivity)/s;this.a=et(e*o,-1,1),this.b=et(n*o,-1,1),this.thumb.style.transform="translate3d("+e*r*this.radius+"px,"+n*r*this.radius+"px,0)"}move(t){if(t.pointerId===this.left)ns(t),this.updatePointer(t);else if(t.pointerId===this.right){ns(t);let e=Math.max(300,Math.min(innerWidth,innerHeight)),n=this.options.first?1.19:Math.PI;this.yaw=et(this.baseYaw+2.65*(t.clientX-this.sx)/e,-n,n),this.pitch=et(this.basePitch-2.11*(t.clientY-this.sy)/e,-1.31,1.43)}}release(t){t.pointerId===this.right&&(this.right=null,this.spring=this.mode()!=="replay"),t.pointerId===this.left&&(this.left=null,this.a=this.b=0,this.thumb.style.transform="",this.stick.style.removeProperty("transform"),this.stick.classList.remove("press"))}poll(t){let e=this.keys,n=Number(e.has("ArrowRight")||e.has("KeyD"))-Number(e.has("ArrowLeft")||e.has("KeyA")),s=Number(e.has("ArrowDown")||e.has("KeyS"))-Number(e.has("ArrowUp")||e.has("KeyW"));this.holdX=n&&n===this.dx?this.holdX+t:0,this.holdY=s&&s===this.dy?this.holdY+t:0,this.dx=n,this.dy=s;let r=this.options.sensitivity,o=n*(.36+.64*X(this.holdX/.94)),a=s*(.57+.43*X(this.holdY/.62));this.x=et(this.a+r*o,-1,1),this.y=et(this.b+r*a,-1,1)*(this.options.reverse?-1:1),this.spring&&(this.yaw=this.pitch=0);let l=this.spring?6.5:23;Math.abs(this.look.x-this.yaw)>1e-4?this.look.x=ri(this.look.x,this.yaw,l,t):this.look.x=this.yaw,Math.abs(this.look.y-this.pitch)>1e-4?this.look.y=ri(this.look.y,this.pitch,l,t):this.look.y=this.pitch}};var Wr="#0a1219",Js="#f4fcf8",xh="#8debd1",cy="#ff6129",xl='Barlow, KR, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif',jd=2*Math.PI,yl=i=>i&&Number.isFinite(i.x)&&Number.isFinite(i.z);function hy(i,t,e,n){let s=Math.min(i.exit.x,i.lz.x-i.lz.r),r=Math.max(i.exit.x,i.lz.x+i.lz.r),o=Math.max(i.exit.z,i.lz.z+i.lz.r),a=Math.min(i.exit.z,i.lz.z-i.lz.r);function l(d){yl(d)&&(s=Math.min(s,d.x),r=Math.max(r,d.x),o=Math.max(o,d.z),a=Math.min(a,d.z))}if(t)for(let d of t)l(d);l(e);let c=Math.ceil(Math.max((o-a)/.79,(r-s)/(.72*n),400)/100)*100,h=c*n,u=Math.round((s+r-h)/2/20)*20,f=Math.round((o+a-c)/2/20)*20;return{left:u,top:f,width:h,height:c}}function uy(i,t,e,n,s,r){let o=e.left-.5*r,a=.5*r-e.top,l=t.relief,c=n+2;if(!l||o<-8192||a>12288||o+(n+1)*r>8192||a-(s+1)*r<-4096){for(let u=0,f=0;u<s+2;u++)for(let d=0;d<n+2;d++)i[f++]=t.ground(o+d*r,u*r-a);return}let h=l.dem;for(let u of l.leaves){let f=Math.max(0,Math.ceil((u.x-o)/r)),d=Math.min(n+2,Math.ceil((u.x+u.size-o)/r)),g=Math.max(0,Math.ceil((a-u.z-u.size)/r)),v=Math.min(s+2,Math.ceil((a-u.z)/r));if(!(f>=d||g>=v))for(let m=g;m<v;m++){let p=(a-u.z-m*r)/u.step,y=Math.min(31,p|0),x=p-y,_=u.offset+y*33;for(let S=f;S<d;S++){let T=(o-u.x+S*r)/u.step,A=Math.min(31,T|0),C=T-A,M=_+A;i[m*c+S]=C+x<1?h[M]+C*(h[M+1]-h[M])+x*(h[M+33]-h[M]):h[M+33+1]+(1-C)*(h[M+33]-h[M+33+1])+(1-x)*(h[M+1]-h[M+33+1])}}}}function fy(i,t,e,n,s){let r=i.createImageData(n,s),o=r.data,a=n+2,l=new Float32Array(a*(s+2)),c=e.width/n,h=t.lz.y,u=1/(t.exit.y-h),f=t.water;uy(l,t,e,n,s,c);let d=0,g=e.width>6400?200:100;for(let v=0;v<s;v++){let m=(v+1)*a+1;for(let p=0;p<n;p++,m++){let y=l[m],x=l[m-1],_=l[m+1],S=l[m-a],T=l[m+a],A=(_-x)*.5,C=(T-S)*.5,M=Math.sqrt(A*A+C*C),b=et((y-h)*u),R=(A*.73+C*.51+.45*c)/Math.sqrt(M*M+c*c),L=et((4*y-S-_-T-x)*.23/c,-.8,.8),D=(R-.38)*(21+20*b)+14*L,z=Math.round(y/g),F=Math.abs(y-z*g),k=z%5===0,q=et(1.07-F/Math.max(.03,M*(k?1.23:.95)))*et(M/2)*et((g-M)/(.75*g)),N=D+q*(k?87:47),J=12+43*b+N,tt=32+52*b+N*1.06,lt=30+46*b+N,mt=et(1.15-Math.abs(y-f)/Math.max(.35,M*1.05));if(y<f){let Y=et(1-(f-y)/64);J=4+Y*3,tt=24+Y*40,lt=32+Y*46}let Et=(2*p-n)/n,kt=(2*v-s)/s,Ut=1-.31*(Et*Et+kt*kt);o[d++]=Math.max(5,(J+mt*57)*Ut),o[d++]=Math.max(10,(tt+mt*103)*Ut),o[d++]=Math.max(12,(lt+mt*103)*Ut),o[d++]=255}}return r}function Bn(i,t,e,n,s){i.moveTo(t,e),i.lineTo(n,s)}function dy(i,t,e,n){if(n?.length){i.beginPath();for(let s of n){let r=Math.max(.4,s.w*e),o=Math.max(.4,s.d*e);i.rect((s.x-t.left)*e-r,(s.z-t.top)*e-o,2*r,2*o)}i.fillStyle="rgba(172,193,184,.31)",i.fill()}}function py(i,t,e,n,s){let r=t.width>6400?1e3:500,o=r*s,a=Math.ceil(t.left/r)*o-t.left*s,l=Math.ceil(t.top/r)*o-t.top*s;i.beginPath();for(let h=a;h<e;h+=o)Bn(i,h,0,h,n);for(let h=l;h<n;h+=o)Bn(i,0,h,e,h);i.strokeStyle="rgba(186,224,203,.16)",i.lineWidth=.65,i.stroke(),i.beginPath();for(let h=a;h<e;h+=o){Bn(i,h,0,h,6),Bn(i,h,n,h,n-6);for(let u=l;u<n;u+=o)Bn(i,h-1.8,u,h+1.8,u),Bn(i,h,u-1.8,h,u+1.8)}for(let h=l;h<n;h+=o)Bn(i,0,h,6,h),Bn(i,e,h,e-6,h);i.lineWidth=.85,i.strokeStyle="rgba(198,231,214,.42)",i.stroke(),i.save(),i.translate(17,n-17),i.fillStyle=Js,i.font="700 11px "+xl,i.lineJoin="round",i.textAlign="left",i.lineWidth=2,i.strokeStyle=Wr;let c=r===500?"500 m":"1 km";i.strokeText(c,-1,-8),i.fillText(c,-1,-8),i.fillRect(0,0,o,2.7),i.fillStyle=Wr,i.fillRect(o*.5,.7,o*.5-.7,1.3),i.restore(),i.save(),i.translate(e-24,32),i.fillStyle=Js,i.textAlign="center",i.font="800 13px "+xl,i.strokeStyle=Wr,i.lineWidth=2,i.strokeText("N",0,-6),i.fillText("N",0,-6),i.beginPath(),i.moveTo(0,-2),i.lineTo(6,15),i.lineTo(0,11),i.lineTo(-6,15),i.closePath(),i.stroke(),i.fill(),i.fillStyle="#849991",i.beginPath(),i.moveTo(0,-2),i.lineTo(0,11),i.lineTo(-6,15),i.closePath(),i.fill(),i.restore()}function my(i,t,e,n,s,r,o,a){let l=n?1:-1;if(i<98)return 1;if(i>e-98)return-1;function c(h){if(!yl(h)||Math.abs((h.z-s.top)*r-t)>15)return;let u=(h.x-s.left)*r-i;Math.abs(u)>15&&Math.abs(u)<91&&(l-=2*Math.sign(u))}if(o)for(let h of o)c(h);return c(a),l>0?1:-1}function gy(i,t,e,n,s,r,o){let a=r?xh:Js,l=s+14;if(i.save(),i.translate(e,n),i.beginPath(),Bn(i,o*(s+3),0,o*l,0),i.strokeStyle=a,i.lineWidth=.9,i.stroke(),r){i.beginPath(),i.arc(0,0,s,0,jd),i.fillStyle="#5af2ba28",i.fill(),i.strokeStyle=xh,i.lineWidth=1.25,i.stroke(),i.beginPath();for(let u=0;u<4;u++)Bn(i,0,s-3,0,s+3),i.rotate(Math.PI/2);i.stroke(),i.fillStyle=xh,i.fillRect(-1.65,-1.65,3.3,3.3)}else i.beginPath(),i.moveTo(-s,s*.64),i.lineTo(0,-s),i.lineTo(s,s*.64),i.closePath(),i.fillStyle=Wr,i.fill(),i.strokeStyle=Js,i.lineWidth=1.75,i.stroke(),i.fillStyle=Js,i.fillRect(-1.25,-1,2.5,2.5);i.translate((l+5)*o,0),i.textAlign=o>0?"left":"right",i.lineJoin="round",i.font="800 13px "+xl,i.fillStyle=a,i.strokeStyle="#030b0de8",i.lineWidth=3;let c=r?"\uCC29\uB959":"\uC774\uB959";i.strokeText(c,0,-2),i.fillText(c,0,-2);let h=String(Math.round(t.y)).replace(/(\d)(\d{3})$/,"$1,$2")+" m";i.font="600 12px "+xl,i.fillStyle=Js,i.strokeText(h,0,13),i.fillText(h,0,13),i.restore()}function vy(i,t,e,n,s){let r=u=>(u.x-t.left)*e,o=u=>(u.z-t.top)*e,a=yl(s)&&s.phase!=="ready",l,c;if(i.beginPath(),n)for(let u of n)yl(u)&&(c?i.lineTo(r(u),o(u)):i.moveTo(r(u),o(u)),l=c,c=u);let h=a?s:c;if(!(!h||!a&&!l))return a&&c&&i.lineTo(r(h),o(h)),i.lineJoin="round",i.lineCap="round",i.lineWidth=5,i.strokeStyle="#020909b8",i.stroke(),i.lineWidth=2.8,i.strokeStyle=cy,i.stroke(),{pilot:h,previous:l}}function xy(i,t,e,n,{pilot:s,previous:r}){if(i.save(),i.translate((s.x-t.left)*e,(s.z-t.top)*e),n?.landing||n?.impact||n?.phase==="landed"||n?.phase==="crashed")i.beginPath(),i.arc(0,0,4.5,0,jd);else{let o=Number.isFinite(n?.yaw)?n.yaw:r?Math.atan2(s.x-r.x,r.z-s.z):0;i.rotate(o),i.beginPath(),i.moveTo(0,-10),i.lineTo(6.3,6.8),i.lineTo(0,3.7),i.lineTo(-6.3,6.8),i.closePath()}i.lineWidth=3,i.strokeStyle=Wr,i.stroke(),i.fillStyle="#fff",i.fill(),i.restore()}var _l=class{constructor(t,e){this.world=t,this.canvas=e,this.ctx=e.getContext("2d",{alpha:!1}),this.lots=t.contacts?.sites.filter(n=>n.type===Oe)}draw(t=null,e=null){if(!this.ctx)return;let{width:n,height:s}=this.canvas;if(!n||!s)return;let r=this.ctx,o=this.world,a=hy(o,t,e,n/s),l=[n,s,a.left,a.top,a.width,a.height].join("/");if(l!==this.key){let m=o.relief?416:206,p=Math.min(1,m/Math.max(n,s)),y=Math.max(1,Math.round(n*p)),x=Math.max(1,Math.round(s*p));if(this.image=fy(r,o,a,y,x),this.buffer=null,p<1&&typeof OffscreenCanvas=="function"){let _=new OffscreenCanvas(y,x),S=_.getContext("2d",{alpha:!1});S&&(S.putImageData(this.image,0,0),this.buffer=_,this.image=null)}this.key=l}r.save(),r.setTransform(1,0,0,1,0,0),r.imageSmoothingEnabled=!0,this.buffer?r.drawImage(this.buffer,0,0,n,s):(r.putImageData(this.image,0,0),(this.image.width!==n||this.image.height!==s)&&r.drawImage(this.canvas,0,0,this.image.width,this.image.height,0,0,n,s));let c=Math.min(n,s)/360,h=n/c,u=s/c,f=h/a.width;r.scale(c,c),dy(r,a,f,this.lots),py(r,a,h,u,f);let d=m=>(m.x-a.left)*f,g=m=>(m.z-a.top)*f,v=vy(r,a,f,t,e);for(let m of[o.exit,o.lz]){let p=m===o.lz,y=d(m),x=g(m),_=my(y,x,h,p,a,f,t,e);gy(r,m,y,x,p?Math.max(7,m.r*f):7,p,_)}v&&xy(r,a,f,e,v),r.restore()}dispose(){this.ctx=this.world=this.canvas=this.buffer=this.image=this.lots=null}};var En=(i,t,e="",n="secondary")=>'<button class="'+n+'" id="'+i+'">'+(e?Re(e):"")+t+"</button>",Ci=(i,t,e="")=>'<div class="pair"><small>'+i+"</small><strong>"+t+"</strong> "+e+"</div>",Qd=(i,t,e)=>'<div class="switch">'+t.map(([n,s,r])=>"<button data-"+i+'="'+s+'" aria-pressed="'+(e===s)+'">'+(r?Re(r):"")+n+"</button>").join("")+"</div>",yy=i=>Qd("view",[["1\uC778\uCE6D","first","pilot"],["\uCFFC\uD130\uBDF0","quarter","perspective"]],i.first?"first":"quarter"),Ri=(i,t,e,n)=>'<button class="option" data-key="'+i+'" role="switch" aria-checked="'+n+'"><span>'+t+(e?"<small>"+e+"</small>":"")+"</span><i></i></button>",Ml=()=>"<footer>"+En("ok","\uC644\uB8CC","","primary")+"</footer>",bl=class{constructor(t){this.opt=t,this.el=ht("panel"),this.chart=null,this.kind=null,this.before=null}close(){this.chart?.dispose(),this.chart=null,this.el.hidden=!0,this.el.innerHTML="",this.kind=null,this.before?.focus?.({preventScroll:!0}),this.before=null}show(t,e,n,s,r="",o=!0){let a=this.kind===t,l=a?this.el.querySelector(".inside")?.scrollTop:0,c=a?[...this.el.querySelectorAll("button")].indexOf(document.activeElement):-1,h=this.el.hidden?document.activeElement:null;h&&(this.before=h),this.chart?.dispose(),this.chart=null,this.kind=t,this.el.dataset.kind=t,this.el.innerHTML='<div class="modal '+t+'"><header><div><span class="eyebrow">'+n+'</span><h2 id="panel-title">'+e+"</h2></div>"+(o?'<button id="close" class="tool" aria-label="\uB2EB\uAE30">'+Re("close")+"</button>":"")+'</header><div class="inside">'+s+"</div>"+r+"</div>",this.el.hidden=!1,this.el.querySelector(".inside").scrollTop=l||0,this.el.querySelectorAll("button")[Math.max(0,c)]?.focus({preventScroll:!0})}open(t,e){let n=this.opt;switch(t){case"choose":this.show(t,"\uC774\uB959 \uC9C0\uC810","JUMP SITES",'<div class="site-grid">'+gn.map((s,r)=>'<button data-site="'+r+'" aria-pressed="'+(n.site===r)+'"><img draggable="false" alt="" src="'+kn(Sn[r].sky)+'"><span><small>'+s.origin+"</small><b>"+s.name+"</b><em>"+Ei(s.altitude)+" m</em></span>"+(n.site===r?"<i>"+Re("check")+"</i>":"")+"</button>").join("")+"</div>");break;case"kits":this.show(t,"\uC288\uD2B8 \uC0C9\uC0C1","FLIGHT SUIT",'<div class="kit-grid">'+Ze.map((s,r)=>'<button data-kit="'+r+'" aria-pressed="'+(n.kit===r)+'"><img draggable="false" alt="" src="'+kn(Pl[r])+'"><b><i style="background:#'+s.color.toString(16).padStart(6,"0")+'"></i>'+s.name+"</b></button>").join("")+"</div>",Ml());break;case"settings":this.show(t,"\uBE44\uD589 \uC124\uC815","SETTINGS",'<div id="options">'+Ri("assist","\uC790\uC138 \uC548\uC815\uD654","\uC120\uD68C \uC911 \uC790\uC138\uB97C \uC7A1\uAE30 \uC27D\uAC8C \uB3C4\uC640\uC90D\uB2C8\uB2E4.",n.assist)+Ri("autoDeploy","\uB099\uD558\uC0B0 \uC790\uB3D9 \uC804\uAC1C","\uACC4\uACE1 \uC544\uB798 \uD3C9\uC9C0\uC5D0 \uC811\uADFC\uD558\uBA74 \uC790\uB3D9\uC73C\uB85C \uD3BC\uCE69\uB2C8\uB2E4.",n.autoDeploy)+Ri("reverse","\uC0C1\uD558 \uC870\uC791 \uBC18\uC804",n.reverse?"\uC704\uB85C \uBC00\uC5B4 \uC0C1\uC2B9\uD558\uACE0 \uC544\uB798\uB85C \uB2F9\uACA8 \uAE09\uAC15\uD558\uD569\uB2C8\uB2E4.":"\uC704\uB85C \uBC00\uC5B4 \uAE09\uAC15\uD558\uD558\uACE0 \uC544\uB798\uB85C \uB2F9\uACA8 \uC0C1\uC2B9\uD569\uB2C8\uB2E4.",n.reverse)+'<div class="sensitivity"><span>\uC870\uC885 \uAC10\uB3C4</span>'+Qd("gain",[["\uB0AE\uAC8C",.65],["\uBCF4\uD1B5",1],["\uB192\uAC8C",1.35]],n.sensitivity)+"</div>"+Ri("motion","\uCE74\uBA54\uB77C \uC6C0\uC9C1\uC784","\uAE30\uC6B8\uAE30\uC640 \uD48D\uC555\uC5D0 \uB530\uB978 \uC2DC\uC57C \uBCC0\uD654",n.motion)+Ri("hud","\uBE44\uD589 \uACC4\uAE30","\uC18D\uB3C4\uC640 \uACE0\uB3C4, \uCC29\uB959\uC7A5 \uBC29\uD5A5",n.hud)+Ri("fps","\uD504\uB808\uC784 \uCE21\uC815","FPS\uC640 \uCD5C\uADFC \uD504\uB808\uC784 \uC2DC\uAC04\uC758 95\uBC31\uBD84\uC704\uC218",n.fps)+Ri("sound","\uBE44\uD589 \uD6A8\uACFC\uC74C","\uD48D\uC555, \uBC14\uB78C\uACFC \uC288\uD2B8 \uC18C\uB9AC",n.sound)+Ri("music","\uBC30\uACBD \uC74C\uC545","\uBE44\uD589 \uC911\uC5D0\uB9CC \uC7AC\uC0DD\uD569\uB2C8\uB2E4.",n.music)+"</div>"+(e.mode==="title"?'<button id="bench">\uC2DC\uC810\uBCC4 \uC131\uB2A5 \uD14C\uC2A4\uD2B8 <span>\uC57D 18\uCD08</span>'+Re("right")+"</button>":""),Ml());break;case"scores":{let{rows:s,world:r}=e.check,o=e.stage.canvas,a=e.stage.engine==="webgl"?"WebGL 2":"\uC18C\uD504\uD2B8\uC6E8\uC5B4 \uB80C\uB354\uB9C1",l=f=>"<tr><td>"+(f.first?"1\uC778\uCE6D":"\uCFFC\uD130\uBDF0")+"</td><td>"+(f.count?f.hz.toFixed(1):"\u2014")+"</td><td>"+(f.count?f.p95.toFixed(1)+" ms":"\u2014")+"</td><td>"+(f.count?(100*f.long/f.count).toFixed(1)+"%":"\u2014")+"</td></tr>",c="<table><thead><tr><th>\uC2DC\uC810</th><th>\uD3C9\uADE0 FPS</th><th>P95</th><th>25 ms \uCD08\uACFC</th></tr></thead><tbody>"+s.map(l).join("")+"</tbody></table>",h="<p>"+r.site.name+" \xB7 "+a+" \xB7 "+o.width+" \xD7 "+o.height+"</p>";this.show(t,"\uC2DC\uC810\uBCC4 \uC131\uB2A5","FRAME TIMING",h+c+'<p class="fine">\uAC19\uC740 \uAD6C\uAC04\uC744 \uAC01 8\uCD08\uAC04 \uBE44\uD589\uD558\uBA70 \uBE0C\uB77C\uC6B0\uC800\uC5D0 \uC0C8 \uD504\uB808\uC784\uC774 \uC804\uB2EC\uB41C \uAC04\uACA9\uC744 \uC7C0\uC2B5\uB2C8\uB2E4. P95\uB294 \uCE21\uC815\uD55C \uAC04\uACA9\uC758 95%\uAC00 \uC774 \uC2DC\uAC04 \uC774\uB0B4\uC600\uB2E4\uB294 \uB73B\uC785\uB2C8\uB2E4. 60 FPS\uC758 \uD55C \uD504\uB808\uC784\uC740 \uC57D 16.7 ms\uC785\uB2C8\uB2E4.</p>',"<footer>"+En("bench","\uB2E4\uC2DC \uCE21\uC815","retry")+En("home","\uC2DC\uC791 \uD654\uBA74","","primary")+"</footer>");break}case"help":{let s=n.reverse?"\uC0C1\uC2B9":"\uAE09\uAC15\uD558",r=n.reverse?"\uAE09\uAC15\uD558":"\uC0C1\uC2B9",o=[["launch","\uC774\uB959","\uC808\uBCBD\uC5D0\uC11C \uB6F0\uC5B4\uB0B4\uB9AC\uBA74 \uC911\uB825\uC73C\uB85C \uAC00\uC18D\uD569\uB2C8\uB2E4. \uBC14\uB78C\uC744 \uBC1B\uC740 \uC288\uD2B8\uAC00 \uD3B4\uC9C0\uBA74\uC11C \uD65C\uACF5\uC774 \uC2DC\uC791\uB429\uB2C8\uB2E4."],["compass","\uC120\uD68C","\uC67C\uCABD \uC6D0\uD615 \uC2A4\uD2F1\uC744 \uC88C\uC6B0\uB85C \uC6C0\uC9C1\uC5EC \uBAB8\uC744 \uAE30\uC6B8\uC774\uC138\uC694. \uB193\uC73C\uBA74 \uB0A0\uAC1C\uAC00 \uC218\uD3C9\uC73C\uB85C \uB3CC\uC544\uC624\uACE0 \uC0C8 \uBC29\uD5A5\uC744 \uC720\uC9C0\uD569\uB2C8\uB2E4. \uC6D0\uB798 \uBC29\uD5A5\uC73C\uB85C \uB3CC\uC544\uAC00\uB824\uBA74 \uBC18\uB300\uB85C \uAE30\uC6B8\uC774\uC138\uC694."],["descend","\uC18D\uB3C4\uC640 \uB192\uC774","\uC704\uB85C \uBC00\uBA74 "+s+", \uC544\uB798\uB85C \uB2F9\uAE30\uBA74 "+r+"\uD569\uB2C8\uB2E4. \uAE09\uAC15\uD558\uB85C \uC5BB\uC740 \uC18D\uB3C4\uB97C \uC368\uC11C \uACE0\uB3C4\uB97C \uB418\uCC3E\uC73C\uC138\uC694. \uB108\uBB34 \uC624\uB798 "+(n.reverse?"\uBC00\uC5B4":"\uB2F9\uACA8")+" \uC2E4\uC18D\uD558\uBA74 \uC2A4\uD2F1\uC744 \uB193\uC73C\uC138\uC694."],["agl","\uBE44\uD589 \uACC4\uAE30","\u2195\uB294 \uBC14\uB85C \uC544\uB798 \uC9C0\uBA74\uAE4C\uC9C0\uC758 \uB192\uC774\uC785\uB2C8\uB2E4. \uD558\uAC15\uB960\uACFC \uD65C\uACF5\uBE44\uB97C \uBCF4\uBA70 \uB2A5\uC120\uC744 \uB118\uC744 \uC5EC\uC720\uB97C \uB450\uC138\uC694."],["chute","\uC804\uAC1C\uC640 \uCC29\uB959","\uD3C9\uC9C0\uAC00 \uAC00\uAE4C\uC6CC\uC9C0\uBA74 \uB099\uD558\uC0B0 \uBC84\uD2BC\uC73C\uB85C \uC804\uAC1C\uD558\uC138\uC694. \uC790\uB3D9 \uC804\uAC1C\uB294 \uC800\uC9C0\uB300\uC758 \uD3C9\uC9C0\uC5D0\uC11C\uB9CC \uC791\uB3D9\uD569\uB2C8\uB2E4. \uCC29\uB959\uC7A5 \uC911\uC2EC\uC744 \uD5A5\uD574 \uC791\uAC8C \uC120\uD68C\uD558\uACE0, \uCC29\uC9C0 \uC9C1\uC804\uC5D0 "+(n.reverse?"\uC704\uB85C \uBC00\uC5B4":"\uC544\uB798\uB85C \uB2F9\uACA8")+" \uAC10\uC18D\uD558\uC138\uC694."],["mountain","\uADFC\uC811 \uBE44\uD589","\uD65C\uACF5 \uC911 \uC9C0\uD615\uACFC 10 m \uC774\uB0B4\uB85C \uC2A4\uCE5C \uAC70\uB9AC\uAC00 \uAE30\uB85D\uB429\uB2C8\uB2E4. \uC9C0\uC0C1\uACE0\uC640 \uB2EC\uB9AC \uC606 \uC808\uBCBD\uACFC\uC758 \uAC04\uACA9\uB3C4 \uACC4\uC0B0\uD569\uB2C8\uB2E4. \uACB0\uACFC\uC5D0\uC11C \uAC00\uC7A5 \uAC00\uAE4C\uC6E0\uB358 \uC21C\uAC04\uC744 \uB290\uB9AC\uAC8C \uB2E4\uC2DC \uBCFC \uC218 \uC788\uC2B5\uB2C8\uB2E4."],["camera","\uC2DC\uC120\uACFC \uCE74\uBA54\uB77C","\uC624\uB978\uCABD \uD654\uBA74\uC744 \uB4DC\uB798\uADF8\uD574 \uB458\uB7EC\uBCF4\uC138\uC694. \uCE74\uBA54\uB77C \uBC84\uD2BC\uC73C\uB85C \uB450 \uC2DC\uC810\uC744 \uC624\uAC08 \uC218 \uC788\uC2B5\uB2C8\uB2E4."]];this.show(t,"\uC870\uC791\uBC95","FLIGHT MANUAL",o.map(([l,c,h])=>'<section class="lesson">'+Re(l)+"<div><h3>"+c+"</h3><p>"+h+"</p></div></section>").join("")+'<div class="hotkeys"><b>\uD0A4\uBCF4\uB4DC\uC640 \uB9C8\uC6B0\uC2A4</b><p>WASD \uB610\uB294 \uBC29\uD5A5\uD0A4\uB85C \uC870\uC885 \xB7 \uC67C\uCABD \uB4DC\uB798\uADF8\uB85C \uC2A4\uD2F1 \uC870\uC791 \xB7 \uC624\uB978\uCABD \uB4DC\uB798\uADF8\uB85C \uC2DC\uC120 \uC774\uB3D9</p><p>Space \uC774\uB959\xB7\uC804\uAC1C &nbsp; C \uC2DC\uC810 \uBCC0\uACBD &nbsp; H \uACC4\uAE30 \uD45C\uC2DC &nbsp; R \uB2E4\uC2DC \uB6F0\uAE30 &nbsp; Esc \uC77C\uC2DC\uC815\uC9C0</p></div>'+'<p class="fine">\uAC00\uC0C1\uC758 \uC9C0\uD615\uACFC \uB2E8\uC21C\uD654\uD55C \uBB3C\uB9AC \uBAA8\uB378\uC744 \uC0AC\uC6A9\uD55C \uAC8C\uC784\uC785\uB2C8\uB2E4. \uC2E4\uC81C \uBE44\uD589 \uD6C8\uB828\uC774\uB098 \uC548\uC804 \uD310\uB2E8\uC5D0 \uC0AC\uC6A9\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.</p>',Ml());break}case"journal":{let s=gn.map((l,c)=>Ul(c)),r=s.reduce((l,c)=>[l[0]+c.jumps,l[1]+c.landings,Math.max(l[2],c.peak)],[0,0,0]),o='<div class="stats">'+Ci("\uCD1D \uBE44\uD589",r[0],"\uD68C")+Ci("\uCC29\uB959",r[1],"\uD68C")+Ci("\uCD5C\uACE0 \uC18D\uB3C4",Math.round(r[2]*3.6),"km/h")+"</div>",a="<table><thead><tr><th>\uC9C0\uC810</th><th>\uCC29\uB959</th><th>\uCD5C\uC7A5 \uD65C\uACF5</th><th>\uADFC\uC811 \uBE44\uD589</th><th>\uCD5C\uC18C \uC624\uCC28</th></tr></thead><tbody>"+gn.map((l,c)=>{let h=s[c];return"<tr><td>"+l.name+"</td><td>"+h.landings+"</td><td>"+(h.landings?Ai(h.duration):"\u2014")+"</td><td>"+(h.near>=.5?Zs(h.near):"\u2014")+"</td><td>"+(h.precision==null?"\u2014":h.precision.toFixed(1)+" m")+"</td></tr>"}).join("")+"</tbody></table>";this.show(t,"\uBE44\uD589 \uAE30\uB85D","LOGBOOK",o+a+'<p class="fine">\uCC29\uB959\uD55C \uBE44\uD589\uC758 \uCD5C\uACE0 \uAE30\uB85D\uC744 \uC774 \uAE30\uAE30\uC5D0 \uC800\uC7A5\uD569\uB2C8\uB2E4. \uADFC\uC811 \uBE44\uD589\uC740 \uC9C0\uBA74\uC774\uB098 \uC554\uBCBD, \uC218\uBA74\uACFC 10 m \uC774\uB0B4\uB85C \uD65C\uACF5\uD55C \uC218\uD3C9 \uAC70\uB9AC\uC758 \uD569\uC785\uB2C8\uB2E4.</p>',Ml());break}case"fault":this.show(t,"\uBE44\uD589\uC744 \uC900\uBE44\uD558\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4","WING DIVE","<p>\uB124\uD2B8\uC6CC\uD06C \uC5F0\uACB0\uACFC \uBE0C\uB77C\uC6B0\uC800\uC758 \uADF8\uB798\uD53D \uC9C0\uC6D0\uC744 \uD655\uC778\uD574 \uC8FC\uC138\uC694. \uB2E4\uC2DC \uC2DC\uB3C4\uD558\uBA74 \uC120\uD0DD\uD55C \uC9C0\uC810\uBD80\uD130 \uBD88\uB7EC\uC635\uB2C8\uB2E4.</p>","<footer>"+En("home","\uC2DC\uC791 \uD654\uBA74","home")+En("again","\uB2E4\uC2DC \uC2DC\uB3C4","retry","primary")+"</footer>",!1);break;case"pause":case"results":this.flights(t,e);break}}flights(t,e){let n=t==="results",s=e.flight,r=s.world.site,o=s.landing,a=s.impact,l="",c="\uC77C\uC2DC\uC815\uC9C0",h=r.name+" \xB7 "+r.origin;if(n)if(o)c=o.onTarget?o.error<10?"\uC815\uBC00 \uCC29\uB959":"\uCC29\uB959 \uC131\uACF5":"\uCC29\uB959\uC7A5 \uBC16\uC5D0 \uCC29\uC9C0",o.hard&&(c="\uAC70\uCE5C \uCC29\uB959"),h="TOUCHDOWN \xB7 "+r.name,l='<div class="landing">'+Ci("\uC911\uC2EC \uC624\uCC28",o.error.toFixed(1),"m")+Ci("\uCC29\uC9C0 \uD558\uAC15\uB960",o.vertical.toFixed(1),"m/s")+"</div>",e.record?.improved&&(l+='<p class="note">\uC774 \uC9C0\uC810\uC758 \uCD5C\uC18C \uCC29\uB959 \uC624\uCC28\uB97C \uAE30\uB85D\uD588\uC2B5\uB2C8\uB2E4.</p>');else{let _={ground:"\uC9C0\uBA74",water:"\uC218\uBA74",rock:"\uBC14\uC704",tree:"\uB098\uBB34",building:"\uAC74\uBB3C"}[a?.kind]||"\uC9C0\uD615";c=_+" \uCDA9\uB3CC",h="FLIGHT REPORT \xB7 "+r.name,l='<p class="incident">'+(a?.part==="canopy"?"\uB099\uD558\uC0B0\uC774 "+_+"\uC5D0 \uAC78\uB838\uC2B5\uB2C8\uB2E4.":s.opening>0&&s.opening<1?"\uB099\uD558\uC0B0\uC774 \uC644\uC804\uD788 \uD3B4\uC9C8 \uACE0\uB3C4\uAC00 \uBD80\uC871\uD588\uC2B5\uB2C8\uB2E4.":a?.stalled?"\uC2E4\uC18D\uC73C\uB85C \uC591\uB825\uC774 \uC904\uC5C8\uC2B5\uB2C8\uB2E4. \uB2E4\uC74C\uC5D4 \uC870\uAE08 \uC77C\uCC0D \uC2A4\uD2F1\uC744 \uB193\uC544 \uBCF4\uC138\uC694.":s.y<s.world.lz.y+45&&!s.opening?"\uD3C9\uC9C0\uC5D0 \uC811\uADFC\uD560 \uB54C \uC5EC\uC720\uB97C \uB450\uACE0 \uB099\uD558\uC0B0\uC744 \uD3BC\uCCD0 \uBCF4\uC138\uC694.":"\uB9AC\uD50C\uB808\uC774\uC5D0\uC11C \uCDA9\uB3CC \uC9C1\uC804\uC758 \uBE44\uD589 \uC790\uC138\uB97C \uD655\uC778\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4.")+"</p>"}let u='<div class="stats">'+Ci("\uCD5C\uACE0 \uC18D\uB3C4",Math.round(3.6*s.maxSpeed),"km/h")+Ci("\uBE44\uD589 \uAC70\uB9AC",Zs(s.distance))+Ci("\uD65C\uACF5 \uC2DC\uAC04",Ai(s.airTime))+"</div>",f='<div class="chart-box"><canvas id="map" width="516" height="516" aria-label="\uC774\uB959 \uC9C0\uC810\uBD80\uD130 \uD604\uC7AC \uC704\uCE58\uAE4C\uC9C0 \uBE44\uD589 \uACBD\uB85C"></canvas></div>',d=n?l:yy(this.opt)+'<div class="inline-controls"><button data-action="help">'+Re("guide")+'\uC870\uC791\uBC95</button><button data-action="settings">'+Re("settings")+"\uC124\uC815</button></div>",g=n?En("home","\uC2DC\uC791 \uD654\uBA74","home")+En("replay","\uB9AC\uD50C\uB808\uC774","watch")+En("retry","\uB2E4\uC2DC \uB6F0\uAE30","retry","primary"):En("home","\uC2DC\uC791 \uD654\uBA74","home")+(s.phase!=="ready"?En("retry","\uB2E4\uC2DC \uB6F0\uAE30","retry"):"")+En("resume","\uACC4\uC18D\uD558\uAE30","play","primary"),v=Number.isFinite(s.minClearance)&&s.minClearance<1e4?s.minClearance.toFixed(1)+" m":"\u2014",m=Number.isFinite(s.closestDistance),p=s.nearDistance>=.5?Zs(s.nearDistance):"0 m",y='<div class="levels"><div class="field-note"><span>\uD65C\uACF5 \uC911 \uCD5C\uC800 \uC9C0\uC0C1\uACE0</span><b>'+v+'</b></div><div class="field-note"><span>\uADFC\uC811 \uBE44\uD589 \xB7 10 m \uC774\uB0B4</span><b>'+p+"</b></div>"+(n&&m?'<button id="closest">'+Re("watch")+"<span>\uCD5C\uADFC\uC811 \uC21C\uAC04</span><b>"+s.closestDistance.toFixed(1)+" m</b><em>"+Ai(s.closestTime)+" \xB7 0.5\xD7</em></button>":"")+"</div>";this.show(t,c,h,'<div class="report">'+f+'<div class="brief">'+u+y+d+"</div></div>","<footer>"+g+"</footer>",!n);let x=this.chart=new _l(s.world,ht("map"));requestAnimationFrame(()=>{x===this.chart&&x.draw(e.trace.track,s)})}};var is=()=>{},yh=[0,1,2,1,2,0,0,2];function Vn(i,t,e=0){let n=i.createGain();return n.gain.value=e,n.connect(t),n}function Xr(i,t,e,n,s=.7){let r=i.createBiquadFilter();return r.type=e,r.frequency.value=n,r.Q.value=s,r.connect(t),r}function _h(i,t,e=0){if(!i.createStereoPanner)return Vn(i,t,1);let n=i.createStereoPanner();return n.pan.value=e,n.connect(t),n}function De(i,t,e,n=.055){i&&Number.isFinite(t)&&i.setTargetAtTime(t,e,n)}function Mh(i,t){let e=Li(84215+t*14871),n=24e3,s=t===0?43411:t===1?83116:57916,r=1920,o=i.createBuffer(t===1?2:1,s,n);for(let a=0;a<o.numberOfChannels;a++){let l=o.getChannelData(a),c=0,h=0,u=0,f=0,d=0,g=0,v=0,m=0;for(let p=0;p<s+r;p++){let y=e()*2-1,x=y;if(t===1?(c+=(y-c)*.033,h+=(y-h)*.128,u+=(y-u)*.49,d+=(c-d)*.007,f+=(y-f)*8e-4,x=((c-d)*2.04+h*.38+u*.087+y*.024)*et(.91+f*13,.38,1.55)):t===2&&(e()<72e-5&&(g=.4+e()*.59),g*=.9981,v+=(g-v)*.021,m+=(y-m)*.007,c+=(y-c)*.054,u+=(y-u)*.52,x=(c*1.32+(u-c)*.54)*(v+.064)*et(.82+m*10,.1,1.65)),p<s)l[p]=x;else{let _=p-s,S=X(_/r);l[_]=l[_]*Math.sqrt(S)+x*Math.sqrt(1-S)}}}return o}function bh(i,t,e,n,s){let r=i.createBufferSource();return r.loop=!0,r.buffer=t,r.playbackRate.value=n,r.connect(e),r.start(0,s),r}var Sl=class{constructor(){this.sound=!0,this.music=!1,this.site=0,this.active=!1,this.closed=!1,this.shots=new Set,this.random=Li(15084),this.reset(),this.hidden=()=>{!this.ctx||this.closed||(globalThis.document.hidden?(this.player?.pause(),this.ctx.suspend?.()?.catch(is)):this.active&&this.sync())},globalThis.document?.addEventListener("visibilitychange",this.hidden)}reset(){this.sinceMix=1,this.sinceScan=1,this.left=this.right=0,this.close=!1,this.filled=!1,this.opening=0,this.sinceFlap=1,this.sincePass=1,this.finished=!1,this.lastTime=-1}configure({sound:t=this.sound,music:e=this.music,site:n=this.site}={}){this.closed||(this.sound=!!t,this.music=!!e,this.site=Number.isInteger(n)&&yh[n]!==void 0?n:0,this.sync())}unlock(){if(!(this.closed||!this.sound&&!this.music)){if(!this.ctx){let t=globalThis.AudioContext||globalThis.webkitAudioContext;if(!t)return;try{let e=this.ctx=new t({latencyHint:"interactive"});e.resume()?.catch(is);let n=e.createBufferSource();n.buffer=e.createBuffer(1,1,e.sampleRate),n.connect(e.destination),n.onended=()=>n.disconnect(),n.start();let s=e.createDynamicsCompressor();s.threshold.value=-7.5,s.knee.value=5,s.ratio.value=8,s.attack.value=.003,s.release.value=.17,s.connect(e.destination);let r=Vn(e,s,.83);this.score=Vn(e,r),this.effects=Vn(e,r),this.air=Vn(e,this.effects)}catch{this.ctx?.close?.()?.catch(is),this.ctx=null;return}}this.sync(!0)}}build(){let t=this.ctx;this.noise=Mh(t,0);let e=Mh(t,1),n=Mh(t,2),s=this.air,r=this.pressure=Vn(t,s),o=this.cabin=Xr(t,r,"lowpass",2300,.26),a=this.wash=Vn(t,s),l=this.shell=Xr(t,a,"bandpass",700,.57),c=this.flutter=_h(t,s),h=this.cloth=Vn(t,c),u=Xr(t,h,"lowpass",4200,.45);this.bed=bh(t,e,o,.8,.26),this.rush=bh(t,this.noise,l,.8,.54),this.ripples=bh(t,n,u,.8,.81),this.echo=[];for(let f of[-1,1]){let d=_h(t,s,f*.72),g=Vn(t,d),v=Xr(t,g,"lowpass",1800,.22),m=t.createDelay(.38);m.delayTime.value=.19,m.connect(v),this.rush.connect(m),this.echo.push({delay:m,amount:g,wall:v})}}setActive(t){if(this.closed)return;let e=!!t;e!==this.active&&(this.active=e,e?(this.sinceMix=this.sinceScan=1,this.finished&&this.reset()):this.release(),this.sync())}sync(t=!1){let e=this.ctx;if(!e||this.closed||e.state==="closed")return;let n=this.active&&!globalThis.document?.hidden;if(this.sound&&!this.noise&&!this.disabled)try{this.build()}catch{this.disabled=!0,this.noise=null}clearTimeout(this.sleep),(n&&(this.music||this.sound)||t)&&e.state!=="running"&&e.resume()?.catch(is);let s=e.currentTime;De(this.effects.gain,this.sound?1:0,s,.014),De(this.air.gain,this.sound&&n?1:0,s,.034),this.music&&(n||t)&&this.stream(t),this.mixMusic(n&&this.music),(!n||!this.music&&!this.sound)&&(this.sleep=setTimeout(()=>{this.ctx===e&&(!this.active||!this.music&&!this.sound)&&e.suspend?.()?.catch(is)},1100))}stream(t){let e=this.ctx;try{if(!this.player){let r=new Audio;r.preload="metadata",r.loop=!0,r.setAttribute("playsinline","");let o=e.createMediaElementSource(r);o.connect(this.score),this.player=r,this.media=o}let n=this.player,s=dd[yh[this.site]];this.song!==s&&(this.song=s,n.src=kn(s)),(t||n.paused)&&n.play()?.catch(is)}catch{}}mixMusic(t){clearTimeout(this.pauseMusic);let e=this.ctx.currentTime,n=yh[this.site]===1?.164:.143;De(this.score.gain,t?n:0,e,t?.35:.025),!t&&this.player&&(this.pauseMusic=setTimeout(()=>this.player?.pause(),160))}burst(t,e,n,s,r,o,a,l=0,c=0,h=!1){let u=this.ctx;if(!this.noise||this.shots.size>=22)return;let f=u.currentTime+c,d=l?_h(u,this.effects,l):this.effects,g=Xr(u,d,t,e,s),v=Vn(u,g),m=u.createBufferSource();m.buffer=this.noise,m.playbackRate.value=.95+.1*this.random(),m.connect(v),g.frequency.setValueAtTime(e,f),g.frequency.exponentialRampToValueAtTime(n,f+a),v.gain.setValueAtTime(0,f),v.gain.linearRampToValueAtTime(r,f+o),v.gain.exponentialRampToValueAtTime(1e-4,f+a);let p={src:m,g:v,tail:h};this.shots.add(p),m.onended=()=>{this.shots.delete(p),m.disconnect(),g.disconnect(),l&&d.disconnect(),v.disconnect()},m.start(f,this.random()*.44),m.stop(f+a+.01)}release(){if(!this.ctx)return;let t=this.ctx.currentTime;for(let e of this.shots){if(e.tail||e.released)continue;e.released=!0;let n=e.g.gain;if(n.cancelAndHoldAtTime)n.cancelAndHoldAtTime(t);else{let s=n.value;n.cancelScheduledValues(t),n.setValueAtTime(s,t)}n.setTargetAtTime(0,t,.009),e.src.stop(t+.045)}}event(t){if(!t||this.closed)return;let e=t.type;if(e==="exit"&&(this.reset(),this.active&&this.sound&&this.air&&De(this.air.gain,1,this.ctx.currentTime,.03)),!(!this.sound||!this.noise)){if(e==="exit")this.burst("lowpass",440,105,.63,1.08,.008,.38,-.17),this.burst("bandpass",1750,630,.68,.51,.015,.43,-.22,.024),this.burst("bandpass",3710,1460,.86,.16,.012,.41,.22,.113),this.burst("bandpass",260,1250,.57,.3,.16,.96,.08,.17);else if(e==="flight")this.burst("bandpass",2140,580,.79,.17,.12,.64,-.31);else if(e==="deploy")this.burst("bandpass",3890,1470,1.8,.42,.004,.165,.43),this.burst("bandpass",750,3520,.9,.52,.07,.5,.31,.035),this.burst("bandpass",1900,420,.68,.38,.18,.69,-.26,.096);else if(e==="canopy")this.burst("lowpass",354,127,.87,.79,.012,.47),this.burst("bandpass",1340,290,1.1,.39,.02,.69,.1,.012);else if(e==="stall")for(let n=0;n<3;n++)this.burst("lowpass",380+140*n,134,.44,.72,.005,.27,n%2?.54:-.43,n*.072);else if(e==="recover")this.burst("bandpass",610,1570,.71,.33,.05,.42,-.16);else if(e==="landed"||e==="crash"){if(this.finished)return;this.finished=!0;let n=e==="crash",s=t.kind==="water",r=n?1.26+.39*X(((t.speed??54)-9)/42):t.hard?1.23:1;De(this.air.gain,0,this.ctx.currentTime,.024),this.release(),this.burst("lowpass",n?539:379,86,.38,r*1.1,.005,.48,0,0,!0),this.burst("bandpass",s?480:1980,s?3150:520,.68,.4*r,.019,.62,-.16,.012,!0),this.burst("bandpass",s?3610:1180,262,.46,.31*r,.057,.73,.25,.112,!0),n||this.burst("lowpass",435,105,.52,.72,.013,.26,.17,.13,!0)}}}scan(t){let e=t.world;if(!e?.height)return;let n=Math.cos(t.yaw||0),s=Math.sin(t.yaw||0);for(let r of[-1,1]){let o=t.x+s*4,a=t.z-n*4,l=e.height(o+n*r*19,a+s*r*19),c=e.height(o+n*r*52,a+s*r*52),h=Math.max(X((l-t.y+21)/26),X((c-t.y+36)/46)*.51);r===-1?this.left=h:this.right=h}}update(t,e,n=!1){if(!this.active||!this.ctx||this.closed||!this.sound||!this.noise||!(e>0)||!t)return;let s=Number.isFinite(t.time)?t.time:0;if(this.lastTime>s+.2&&this.reset(),this.lastTime=s,t.landing||t.impact||t.phase==="landed"||t.phase==="crashed"){this.finished||this.event({...t.landing,...t.impact,type:t.landing||t.phase==="landed"?"landed":"crash"});return}if(this.sinceMix+=e,this.sinceScan+=e,this.sinceFlap+=e,this.sincePass+=e,this.sinceMix<1/32)return;this.sinceMix=0;let r=this.ctx.currentTime,o=Math.max(0,t.v||0),a=et(t.opening||0),l=et(t.bank||0,-1,1),c=et(t.pressure??X(((t.maxSpeed||o)-28)/10)),h=et(((t.g??1)-.98)*.46),u=et(Math.abs(t.rollRate||0)*.49),f=et(t.separation||0),d=et(t.tuck||0),g=4*a*(1-a),v=et((o-3)/73),m=v*(1-a*.54),p=X((o-8)/34),y=1-X(((t.terrainDistance??32)-1.5)/19),x=y*p*(1-a),_=et(t.terrainSide||0,-1,1),S=Math.max(y,1-X((Math.max(0,t.clearance??1e3)-4)/54))*p*(1-a);this.sinceScan>=.125&&(this.sinceScan=0,this.scan(t));let T=n?1:0,A=1+.045*Math.sin(s*3.27)+.028*Math.sin(s*7.11),C=a*et(t.brake||0),M=(.038+.37*m+.061*a+.023*p+.037*u+.06*S)*A;De(this.pressure.gain,M*(1+.12*T),r),De(this.cabin.frequency,(830+3200*v+630*u+1250*S)*(1-.42*T),r),De(this.bed.playbackRate,.74+.49*v+.08*u+.17*d,r,.14),De(this.wash.gain,(.014+.134*m+.032*S+.044*g+.018*d)*(1-.32*T),r),De(this.shell.frequency,415+855*v+592*S+167*d+205*u,r,.081),De(this.rush.playbackRate,.72+v*.36,r,.16),De(this.cloth.gain,.057+.12*c*(1-a)+.36*g+.145*a+.085*C+.21*u+.14*h+.32*f,r,.038),De(this.ripples.playbackRate,.65+.57*v+.39*f+.25*u-.15*a,r,.07),De(this.flutter.pan,l*.52,r);for(let R=0;R<2;R++){let L=this.echo[R],D=x*Math.max(0,(R?1:-1)*_),z=Math.max(D,R?this.right:this.left),F=.12*z+.082*S+.13*D;De(L.amount.gain,F*p*(1-a*.6)*(1-T*.19),r,.075),De(L.wall.frequency,790+1650*z+800*S+1080*D,r,.13),De(L.delay.delayTime,.276-.21*z-.035*S,r,.22)}!this.filled&&c>.66&&(this.filled=!0,this.burst("lowpass",625,157,.55,.7,.024,.58),this.burst("bandpass",610,2100,.86,.27,.072,.42,-.23)),this.opening<.075&&a>=.075&&(this.burst("bandpass",2440,580,.88,.49,.019,.43,.28),this.burst("lowpass",738,168,.83,1.24,.012,.71)),this.opening<.46&&a>=.46&&(this.burst("lowpass",614,142,.57,1.29,.023,.89),this.burst("bandpass",1965,520,.62,.41,.056,.79,-.42)),this.opening=a;let b=Math.max(u,h,f,g,C*.45);if(b>.25&&this.sinceFlap>.54-.34*b&&(this.sinceFlap=-.12*this.random(),this.burst("bandpass",1100+690*this.random(),380,.76,.13+.12*b,.007,.27,l*.57)),!this.close&&S>.69&&this.sincePass>.87){this.close=!0,this.sincePass=0;let R=et(this.right-this.left+l*.45+x*_,-.78,.78);this.burst("bandpass",1250+v*810,320,.95,.28,.13,.68,R)}S<.33&&(this.close=!1)}dispose(){if(this.closed)return;this.closed=!0,clearTimeout(this.sleep),clearTimeout(this.pauseMusic),globalThis.document?.removeEventListener("visibilitychange",this.hidden),this.player&&(this.player.pause(),this.player.removeAttribute("src"),this.player.load(),this.media.disconnect(),this.media=this.player=null);let t=this.ctx;if(this.ctx=null,!!t){for(let e of this.shots)e.src.onended=null,e.src.disconnect();this.shots.clear();for(let e of[this.bed,this.rush,this.ripples])e&&(e.stop(),e.disconnect());this.noise=this.bed=this.rush=this.ripples=this.echo=null,this.score=this.effects=this.air=this.pressure=this.cabin=this.wash=this.shell=this.cloth=this.flutter=null,t.close?.()?.catch(is)}}};var qr=ht("game"),Yr=["ready","flying","replay","benchmark"],_y=["choose","kits","help","settings","journal"];var Sh=[1,.5,.25,2],wh=()=>{},Th=class{constructor(){this.opt=lu(),this.sound=new Sl,this.sound.configure(this.opt),this.trace=new io,this.panel=new bl(this.opt),this.hud=new pl,this.stage=new gl(t=>this.offline(t)),this.input=new vl(qr,this.opt,()=>this.panel.kind?"modal":this.mode,t=>this.action(t)),this.view={first:this.opt.first,motion:this.opt.motion,look:this.input.look},this.stateId=0,this.time=0,this.previous=0,this.paused=null,this.frame=this.frame.bind(this),this.progress=this.progress.bind(this),this.listen(),this.title()}listen(){qd(qr),ht("expand").hidden=!document.fullscreenEnabled&&!document.webkitFullscreenEnabled,qr.addEventListener("click",s=>{let r=s.target.closest("button");if(!r){s.target===ht("panel")&&this.action("escape");return}if(r.disabled||r.closest("[hidden]"))return;let o=r.dataset;if(o.site!==void 0){this.opt.site=Number(o.site),this.showOptions(),this.closePanel();return}if(o.kit!==void 0){this.opt.kit=Number(o.kit),this.showOptions(),this.panel.open("kits",this);return}if(o.view!==void 0){this.camera(o.view==="first");return}if(o.key){this.opt[o.key]=!this.opt[o.key],this.showOptions(),this.sound.unlock(),this.panel.open("settings",this);return}if(o.gain!==void 0){this.opt.sensitivity=Number(o.gain),this.showOptions(),this.panel.open("settings",this);return}this.action(o.action||r.id)});let t=ht("seek");t.addEventListener("input",()=>{this.cursor=et(Number(t.value),0,this.trace.duration),this.stage.reset(),this.paintReplay(0)}),t.addEventListener("pointerdown",()=>{this.seeking=!0,this.sound.setActive(!1)});let e=()=>{this.seeking&&(this.seeking=!1,this.sound.setActive(this.playing&&this.mode==="replay"))};addEventListener("pointerup",e),addEventListener("pointercancel",e),addEventListener("resize",()=>{this.mode==="benchmark"&&(innerWidth!==this.stage.w||innerHeight!==this.stage.h)&&this.cancelTest(),this.stage.resize(),this.previous=0,this.dirty=!0});let n=()=>{this.mode==="benchmark"&&this.cancelTest(),this.mode==="flying"&&this.pause(),this.mode==="replay"&&this.transport(!1),this.input.reset(),this.previous=0};addEventListener("blur",n),document.addEventListener("visibilitychange",()=>{document.hidden&&n(),this.previous=0}),addEventListener("pagehide",n),addEventListener("fullscreenchange",()=>{ht("expand").innerHTML=Re(document.fullscreenElement?"collapse":"expand")}),addEventListener("keydown",s=>{if(s.key!=="Tab"||!this.panel.kind)return;let r=this.panel.el.querySelectorAll("button:not(:disabled)");if(!r.length)return;let o=r[0],a=r[r.length-1];this.panel.el.contains(document.activeElement)?s.shiftKey&&document.activeElement===o?(s.preventDefault(),a.focus()):!s.shiftKey&&document.activeElement===a&&(s.preventDefault(),o.focus()):(s.preventDefault(),o.focus())})}showOptions(){let t=this.opt;this.sound.configure(t),this.view.first=t.first,this.view.motion=t.motion,cu(t),this.hud.sync(t);let e=gn[t.site];ht("origin").textContent=e.origin,ht("summit").textContent=e.name,ht("altitude").textContent=Ei(e.altitude),ht("thumbnail").style.backgroundImage='url("'+kn(Sn[t.site].sky)+'")';for(let n of qr.querySelectorAll("[data-view]:not(#hud)"))n.setAttribute("aria-pressed",String(n.dataset.view===(t.first?"first":"quarter")));ht("sound").innerHTML=Re(t.sound?"sound":"muted"),ht("sound").setAttribute("aria-pressed",String(t.sound)),this.flight&&(this.flight.assist=t.assist,this.flight.autoDeploy=t.autoDeploy)}setMode(t){this.mode=t,qr.dataset.state=t,ht("title").hidden=t!=="title"&&t!=="loading"&&t!=="fault",ht("title").inert=t==="loading"||t==="fault",ht("loading").hidden=t!=="loading",ht("hud").hidden=!Yr.includes(t),this.previous=0,this.dirty=!0,this.input.reset(),this.sound.setActive(t==="flying"||t==="replay"||t==="benchmark"),Yr.includes(t)&&!this.frameId&&(this.frameId=requestAnimationFrame(this.frame))}title(){this.stateId++,(this.mode==="loading"||this.mode==="fault")&&this.stage.dispose(),this.panel.close(),this.setMode("title"),this.flight=null,this.replayFrame=null,this.check=null,this.paused=null,this.record=null,this.trace.reset(),this.showOptions()}async prepare(t=!1){if(this.mode==="loading")return;this.sound.unlock(),this.panel.close(),this.setMode("loading");let e=++this.stateId,n=this.opt;this.progress(3,"\uC7A5\uBE44 \uC900\uBE44 \uC911"),ht("place").textContent=gn[n.site].name;try{let s=await this.stage.load(n,this.progress);if(e!==this.stateId||!s||(this.flight=new Di(s,n),this.trace.reset(),this.time=0,this.stage.reset(),await this.stage.prime(this.flight,this.view),e!==this.stateId))return;if(this.progress(100,"\uC774\uB959 \uC900\uBE44 \uC644\uB8CC"),t){this.check=new so(s,n),this.beginPass();return}this.setMode("ready"),this.hud.reset(s,n,this.mode,this.input),this.stage.resetMetrics()}catch(s){e===this.stateId&&this.offline(s)}}beginPass(){let t=this.check;this.flight=t.start(),this.time=this.flight.time,this.view.first=t.first,this.stage.reset(),this.sound.reset(),this.setMode("benchmark"),this.hud.reset(this.flight.world,{...this.opt,first:t.first},"benchmark",this.input),ht("sample-bar").value=0,ht("sample-label").textContent=(t.first?"1\uC778\uCE6D":"\uCFFC\uD130\uBDF0")+" \xB7 \uC900\uBE44 \uC911"}cancelTest(){this.title(),this.panel.open("settings",this)}checkFrame(t,e){let n=this.check;if(n.tick(t,this.stage.received)){if(n.rows.length===1){this.beginPass();return}this.view.first=this.opt.first,this.setMode("scores"),this.panel.open("scores",this);return}if(this.time=n.flight.time,n.elapsedMs>=li){let s=(n.elapsedMs-li)/nr,r=(n.first?"1\uC778\uCE6D \xB7 1 / 2":"\uCFFC\uD130\uBDF0 \xB7 2 / 2")+" \xB7 "+Math.ceil((1-s)*nr/1e3)+"\uCD08";ht("sample-label").textContent!==r&&(ht("sample-label").textContent=r),ht("sample-bar").value=s}this.render(n.flight,e)}progress(t,e){ht("progress").value=t,ht("stage").textContent=e,ht("percent").textContent=t+"%"}offline(t){this.stateId++,this.setMode("fault"),this.stage.dispose(),this.panel.open("fault",this)}start(){if(this.mode!=="ready")return;this.sound.unlock(),this.trace.reset(),this.time=0,this.setMode("flying");let t=this.flight;t.start(),this.trace.push(t,!0),this.hud.reset(t.world,this.opt,this.mode,this.input),this.events(),this.stage.resetMetrics()}events(){for(let t of this.flight.popEvents())this.sound.event(t),this.hud.event(t)}retry(){!this.flight||!this.stage.world||(this.panel.close(),this.paused=null,this.flight=new Di(this.stage.world,this.opt),this.stage.reset(),this.setMode("ready"),this.start())}camera(t){let e=this.opt.first;if(this.opt.first=t,this.showOptions(),t!==e&&(this.input.yaw=this.input.pitch=this.input.look.x=this.input.look.y=0,this.input.look.zoom=1,this.stage.reset(),this.dirty=!0,this.mode!=="title")){if(this.mode==="paused"){this.render(this.flight,0);return}this.hud.notify(t?"1\uC778\uCE6D":"\uCFFC\uD130\uBDF0",1.1)}}pause(){this.mode!=="flying"&&this.mode!=="ready"||(this.paused=this.mode,this.setMode("paused"),this.panel.open("pause",this))}resume(){this.mode==="paused"&&(this.panel.close(),this.sound.unlock(),this.setMode(this.paused||"flying"),this.paused=null,this.hud.reset(this.flight.world,this.opt,this.mode,this.input),this.stage.resetMetrics())}closePanel(){this.panel.kind&&(this.panel.kind==="pause"?this.resume():["scores","results","fault"].includes(this.panel.kind)?this.title():this.mode==="paused"?this.panel.open("pause",this):this.panel.close())}finish(){this.trace.push(this.flight,!0),this.record=uu(this.opt.site,this.flight),this.results()}results(){this.setMode("results"),this.panel.open("results",this)}replay(t=!1){!this.trace.length||!this.flight||(this.panel.close(),this.stage.reset(),this.sound.unlock(),this.setMode("replay"),this.replayFrame={world:this.flight.world,wind:{}},this.hud.reset(this.flight.world,this.opt,this.mode,this.input),this.rate=t?.5:1,this.cursor=t?Math.max(0,this.flight.closestTime-1.7):0,this.seeking=!1,ht("rate").textContent=this.rate+"\xD7",ht("duration").textContent=Ai(this.trace.duration),ht("seek").max=this.trace.duration,ht("seek").value="0",this.transport(!0),this.paintReplay(0))}transport(t){this.mode==="replay"&&(t&&this.cursor>=this.trace.duration-.001&&(this.cursor=0,this.stage.reset()),this.playing=t,this.sound.setActive(t),ht("transport").innerHTML=Re(t?"pause":"play"),ht("transport").setAttribute("aria-label",t?"\uC77C\uC2DC\uC815\uC9C0":"\uACC4\uC18D \uC7AC\uC0DD"))}paintReplay(t){let e=this.trace.sample(this.cursor,this.replayFrame);ht("seek").value=String(this.cursor),ht("seek-time").textContent=Ai(this.cursor),this.time=this.cursor,this.render(e,t),this.cursor>=this.trace.duration&&this.playing&&this.transport(!1)}expand(){let t=document.documentElement;document.fullscreenElement||document.webkitFullscreenElement?(document.exitFullscreen||document.webkitExitFullscreen)?.call(document)?.catch(wh):(t.requestFullscreen||t.webkitRequestFullscreen)?.call(t)?.catch(wh)}action(t){let e=this.mode;if(e==="benchmark"){["stop","pause","escape"].includes(t)&&this.cancelTest();return}if(t==="bench"&&(e==="title"||e==="scores"))return this.prepare(!0);if(t==="expand")return this.expand();if(t==="close"||t==="ok"||t==="escape"&&this.panel.kind)return this.closePanel();if(t==="home"||t==="cancel")return this.title();if(t==="again"||t==="play")return this.prepare();if(t==="resume")return this.resume();if(t==="retry"&&["flying","results","paused","replay"].includes(e)&&!["settings","help"].includes(this.panel.kind))return this.retry();if(_y.includes(t)&&(e==="title"||e==="paused"))return this.panel.open(t,this);if(t==="replay"&&e==="results")return this.replay();if(t==="closest"&&e==="results")return this.replay(!0);if(!(this.panel.kind&&t!=="pause")){if(t==="sound"||t==="mute"){this.opt.sound=!this.opt.sound,this.showOptions(),this.sound.unlock(),Yr.includes(e)&&this.hud.notify(this.opt.sound?"\uD6A8\uACFC\uC74C \uCF1C\uC9D0":"\uD6A8\uACFC\uC74C \uAEBC\uC9D0");return}if(["camera","quarter","first"].includes(t))return this.camera(t==="first"||t==="camera"&&!this.opt.first);if(t==="toggle"||t==="hud"){this.opt.hud=!this.opt.hud,this.showOptions();return}if(e==="paused"&&t==="pause"&&this.panel.kind==="pause")return this.resume();if(t==="pause"||t==="escape"){e==="loading"&&this.title(),e==="replay"?this.results():this.pause();return}if(t==="transport"||t==="space"&&e==="replay")return this.transport(!this.playing);if(t==="rate"){this.rate=Sh[(Sh.indexOf(this.rate)+1)%Sh.length],ht("rate").textContent=this.rate+"\xD7";return}if(t==="enter"||t==="space"||t==="jump"||t==="deploy"){if(e==="title")return this.prepare();if(e==="ready")return this.start();e==="flying"&&t!=="enter"&&this.flight.deploy()&&(this.events(),this.trace.push(this.flight,!0))}}}render(t,e){let n=performance.now(),s=this.opt.motion?this.time:0,r=this.mode==="flying"?t.display():this.mode==="benchmark"?t.display(this.check.elapsedMs/(_e*1e3)-this.check.steps):t,o=this.stage.draw(r,e,this.view,s);this.hud.update(t,o,this.opt,e,this.stage.clock,this.mode,n),this.hud.stats(this.stage.clock,n),(this.mode==="flying"||this.mode==="benchmark"||this.mode==="replay"&&this.playing)&&this.sound.update(t,e,this.view.first),this.dirty=!1}frame(t){if(this.frameId=0,!Yr.includes(this.mode)||!this.flight)return;let e=this.previous?et((t-this.previous)*.001,0,.15):0;this.previous=t;let n=this.flight;this.input.poll(e),this.time+=e,this.mode==="flying"?(n.update(e,this.input.x,this.input.y),this.trace.push(n),this.events(),this.render(n,e),(n.landing&&n.phaseTime>=1.94||n.impact&&n.phaseTime>=.65)&&this.finish()):this.mode==="benchmark"?this.checkFrame(t,e):this.mode==="replay"?(this.playing&&!this.seeking&&(this.cursor=Math.min(this.trace.duration,this.cursor+e*this.rate)),this.paintReplay(e)):this.render(n,e),Yr.includes(this.mode)&&!this.frameId&&(this.frameId=requestAnimationFrame(this.frame))}},c3=new Th;"serviceWorker"in navigator&&window.addEventListener("load",()=>{let i=()=>navigator.serviceWorker.register("../sw.js").catch(wh);"requestIdleCallback"in window?window.requestIdleCallback(i,{timeout:3e3}):setTimeout(i,500)},{once:!0});})();
