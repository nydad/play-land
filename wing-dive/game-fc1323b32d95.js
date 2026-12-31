(()=>{var Rt={"kr.otf":"kr-e720c6277e85.otf","line-knife.webp":"line-knife-da7d087ad3b8.webp","line-towers.webp":"line-towers-df462cb105b1.webp","line-mesa.webp":"line-mesa-30c54b2343ec.webp","relief-0.bin":"relief-0-fcda2f4fc99b.bin","wing-site-0.webp":"wing-site-0-43c5dd05131e.webp","relief-1.bin":"relief-1-793b3020afec.bin","wing-site-1.webp":"wing-site-1-8dd90af2768a.webp","relief-2.bin":"relief-2-088ce2c38171.bin","wing-site-2.webp":"wing-site-2-fe0ce7094d46.webp","relief-3.bin":"relief-3-91b2610040c3.bin","wing-site-3.webp":"wing-site-3-4796257061ce.webp","relief-4.bin":"relief-4-72e62909a05f.bin","wing-site-4.webp":"wing-site-4-3b6dd0a9e873.webp","relief-5.bin":"relief-5-d721860938b5.bin","wing-site-5.webp":"wing-site-5-e7343f8aac7b.webp","relief-6.bin":"relief-6-2b8fd3370f9e.bin","wing-site-6.webp":"wing-site-6-3e2d42a04230.webp","relief-7.bin":"relief-7-aa6c6216dca3.bin","wing-site-7.webp":"wing-site-7-6367a0fe258f.webp"};var $=(n,t=0,e=1)=>Math.max(t,Math.min(e,n)),At=(n,t,e)=>n+(t-n)*e,O=n=>(n=$(n),n*n*(3-2*n)),Tn=(n,t,e,i)=>At(n,t,1-Math.exp(-e*i));function dn(n){return()=>(n=Math.imul(n,1664525)+1013904223>>>0)/4294967296}var yb=Math.PI*2;var Qo={site:0,start:6,finish:485,goal:30,right:[145,282],left:[282,430],setup:[[4.25,5.25,.033,0]]},jo={at:7,side:-1,target:220,goal:-1.45},nh={at:9.45,side:1,target:363,goal:4.15},ih={at:10.15,side:1,target:363,goal:3.15},m1={...ih,at:9.65,goal:2.35};function Nf(n,t,e){let i=e===jo,s=(e.target+n.z)/Math.max(10,.7*-n.vz+.3*(i?40:43)),r=t.analog?0:Math.sign(t.x)*Math.min(.105,1-Math.abs(t.x)),o=t.x+r,a=o*(.75+.25*Math.abs(o)),c=(i?11.6:10.55)*(.14*n.bank+.0104*n.rollRate+.305*a);return n.x+n.vx*s*1.04+c*Math.max(s-.22,0)}var ta=class{constructor(){this.reset()}reset(){this.index=0,this.last=this.released=this.remaining=0,this.route=null,this.used=!1}update(t,e){if(!e||t.phase!=="flight"||t.world.theme!==Qo.site||t.time<Qo.start-1e-6||(t.time<this.last&&this.reset(),this.last=t.time,this.index>=2))return"";if(this.released)return t.time-this.released<=.45?"release":(this.index++,this.released=0,this.route=null,this.used=!1,"");let i=e.options?.sensitivity<1&&t.vx<-1.95?m1:ih,s=this.route||(this.index===0?jo:e.analog?nh:i);if(t.time<s.at-1e-7)return this.remaining=$((s.at-t.time)/1.1),t.time>=s.at-1.1?"bank":"";this.route||(this.route=s,this.range=Math.max(.1,s.side*(s.goal-Nf(t,e,s))));let r=s.side*e.x;if(r>.04&&(this.used=!0),!this.used&&t.time-s.at>1)return this.index++,this.route=null,this.remaining=0,"";let o=s===jo?jo.goal:e.analog?nh.goal:s===nh?ih.goal:s.goal,a=s.side*(o-Nf(t,e,s));return this.used&&(r<.03||a<=0||t.time-s.at>=3.8)?(this.remaining=0,this.released=t.time,"release"):(this.remaining=$(a/this.range),s.side<0?"left":"right")}};var Of=[{side:1,mark:46,begin:1859,target:2059,goal:21.6,base:12.8,h0:1859,tgt:50.3},{side:1,mark:38.5,begin:1487,target:1648,goal:-9.25,base:-15.8,h0:1527,tgt:42},{side:-1,mark:53.25,begin:2098,target:2250,goal:21.5,base:26.9,h0:489,tgt:56.7},{side:-1,mark:55.25,begin:2240,target:2495,goal:-34.8,key:-30.9,base:-16.9,h0:1196,tgt:60.9,limit:2.55},{side:1,mark:53.75,begin:2209,target:2339,goal:9.1,base:5.4,h0:2209,tgt:56.5},{side:1,mark:44,begin:1631,target:1830,goal:-13.25,key:-14.5,base:-24.3,h0:532,tgt:48.5},{side:-1,mark:42,begin:1589,target:1748,goal:7.2,base:15.4,h0:1688,tgt:45.7},{side:1,mark:47,begin:1845,target:2058,goal:-11.6,key:-13,base:-22.5,h0:1541,tgt:51.75}],Xr={side:-1,mark:35.5,begin:1369,target:1659,goal:.15,base:9.8,h0:2033,tgt:41.7},sh={...Xr,mark:36.5,begin:1415,h0:2017},qs={side:1,mark:42,begin:1672,target:2059,goal:21.25,base:-12.4,h0:1925,tgt:50.3,limit:3.8},g1=[7,1.5,7,7,7,1.5,2.4,7];function Bf(n,t,e=!1){let i=-n.vz;if(n.phase!=="flight"||n.passes!==n.world.spans.length||Math.abs(n.time+(n.z+t.begin)/i-t.mark)>.55||Math.abs(n.z+t.begin)>(e?68:2)||i<39||i>49||n.vy<-21||n.vy>-12||Math.abs(n.bank)>.08||Math.abs(n.yaw)>(t===qs?.075:.045)||Math.abs(n.vx)>(t===qs?2.8:1.1))return!1;let s=n.x+n.vx*(t.target+n.z)/i,r=n.y+n.vy*(t.begin+n.z)/i;if(t===qs){let o=n.x+n.vx*(t.begin+n.z)/i;return n.vx<-.45&&o>=-6.5&&o<=5&&Math.abs(r-t.h0)<8}return Math.abs(s-t.base)<=2&&r<=t.h0+7&&r>=t.h0-(g1[n.world.theme]??2)}function qr(n,t,e){let i=Math.max(0,(e.target+n.z)/Math.max(-n.vz,10)),s=t.left===null&&t.x!==0,r=t.x+(s?Math.sign(t.x)*Math.min(.119,1-Math.abs(t.x)):0),o=1.36*n.bank+.1*n.rollRate+2.95*r*(.75+.25*Math.abs(r));return n.x+n.vx*i+o*Math.max(i-.24,0)}function x1(n,t,e,i,s=0){let r=t.left===null&&t.x!==0&&e.key!==void 0?e.key:e.goal,o=e===Xr?Math.max(0,Math.abs(t.x)-.37)*8:e===sh?Math.max(0,Math.abs(t.x)-.43)*5:e===qs?Math.max(0,Math.abs(t.x)-.35)*16+s:0;return e.side*(qr(n,t,e)-r)+o>=0||n.time-i>=(e.limit||1.9)}var ea=class{constructor(){this.reset()}reset(){this.start=this.released=this.last=null,this.done=this.used=!1,this.current=null,this.correction=0,this.remaining=0}update(t,e){let i=Of[t.world.theme];if(!i||!e||!t.assist||t.phase!=="flight"||t.stalled)return"";if(this.last!==null&&t.time<this.last&&this.reset(),!this.current){if(i===Of[0]&&-t.z<Xr.begin-68)return this.last=t.time,"";let a=e.options?.sensitivity>1?sh:Xr;this.current=t.world.theme===0&&(e.analog??e.touched)&&-t.z<a.begin?a:i}if(this.done&&(this.current===Xr||this.current===sh)){let a=this.used?qs:i;this.reset(),this.current=a}let s=this.current,r=this.last;if(this.last=t.time,this.done)return"";let o=s.begin+t.z;if(o>68)return"";if(o>0)return o>-t.vz*1.28||!Bf(t,s,!0)||Math.abs(e.x)+Math.abs(e.y)>.12?"":(this.remaining=$(o/(-t.vz*1.28)),"bank");if(this.start===null){if(r===null||t.time-r>.15||o<Math.min(-2,t.vz*(t.time-r)-.1)||!Bf(t,s,!0)||Math.abs(e.x)+Math.abs(e.y)>.15)return this.done=!0,"";this.start=t.time,s===qs&&(this.correction=Math.max(0,-t.vx-2.15)*12)}if(this.released===null){let a=e.x*s.side;if(a>.04&&(this.used=!0),a<-.1||Math.abs(e.y)>.17||Math.abs(t.yaw)>.165||x1(t,e,s,this.start,this.correction)||this.used&&a<.02){if(!this.used)return this.done=!0,"";this.released=t.time}else return this.remaining=$(Math.min(1-(t.time-this.start)/(s.limit||1.9),(s.goal-qr(t,e,s))/(s.goal-s.base))),s.side<0?"left":"right"}return this.remaining=0,t.time-this.released<.85?"release":(this.done=!0,"")}};var v1={target:2056},y1={target:2330},_1={target:2450},Vf=[v1,y1,_1];function M1(n,t,e,i,s){let r=-n.z,o=-n.vz;if(!t)return(1803-r)/o;let a=Math.abs(n.vx),c=e?.655+a/(17*i**.21):.465+a/(20*Math.max(.2,s)),l=n.x+n.vx*c;if(t===1){let h=((e?2.35:0)-l)/Math.max(.5,n.vx),u=e?2062:s<.33?1960:1982;return $(h,((e?1943:1956)-r)/o,(u-r)/o)}return(l+(e?33.1:32.4))/Math.max(.5,-n.vx)}function Hf(n,t,e,i){return n===0?t?-.25:3.8-25*$(.31-i,0,.09):n===1?t?-31.5:-42+$((.308-i)*135,0,8.5):t?-42.4-Math.max(0,e-1)*3:-34.5}var na=class{constructor(){this.reset()}reset(){this.time=this.released=-1/0,this.stage=this.remaining=this.strength=this.peak=0,this.start=null}update(t,e){if(t.time<this.time&&this.reset(),this.time=t.time,this.remaining=0,!e||t.world.theme!==3||t.phase!=="flight"||t.stalled)return"";if(t.time-this.released<.68)return"release";let i=this.stage;if(i>=3)return"";let s=-t.z,r=i===1?-1:1,o=r*e.x,a=e.left==null&&!(e.analog??e.touched),c=e.options?.sensitivity??1;if(s>2380||-t.vz<32||Math.abs(e.y)>.33||Math.abs(t.yaw)>.4||this.start===null&&s>[1830,2095,2310][i])return this.stage=3,"";if(this.start===null){let d=M1(t,i,a,c,this.strength);if(d>1.25)return"";if(d>0)return this.remaining=d/1.25,"bank";this.start=t.time;let g=Hf(i,a,c,this.strength||.37);this.span=Math.max(1,r*(g-qr(t,e,Vf[i])))}let l=t.time-this.start;if(this.peak=Math.max(this.peak,o),o<-.12||this.peak<.04&&l>.85)return this.stage=3,"";let h=Hf(i,a,c,this.peak||.37),u=r*(h-qr(t,e,Vf[i])),f=a?1.6:[2.5,6,4][i];return this.peak<.04||o>.02&&u>0&&l<f?(this.remaining=$(Math.min(1-l/f,u/this.span)),r>0?"right":"left"):(this.released=t.time,this.strength=i?(this.strength+this.peak)*.5:this.peak,this.stage++,this.start=null,this.peak=0,"release")}};var Ys=[[1310,1585.5,-.94],[1320,1576,-.98],[1340,1556,-.98],[1360,1539,-.7],[1380,1528,-.46],[1400,1520,-.3],[1420,1515,-.13],[1440,1513,-.03],[1460,1513,-.05],[1470,1512.5,-.08]],hi=Ys[0][0],Yr=Ys[Ys.length-1][0],ch=5,Fi=40,{sin:Ve,cos:ui,PI:Gf,fround:Ni}=Math,qf=n=>2*Gf*n/Fi-Gf*.5,uh=100;function aa(n){return n.theme===1&&!!n.slot}function Yf(n){let t=1;for(;Ys[t][0]<n;)t++;let[e,i,s]=Ys[t-1],[r,o,a]=Ys[t],c=(n-e)/(r-e);return i+(o-i)*O(c)+c*(1-c)*(r-e)*(s*(1-c)-a*c)}function Zf(n,t){let e=qf(t),i=ui(e),s=Ve(e),r=O((1340-n)/30),o=O((n-1430)/40),a=.78*Ve(3*e+n*.092)+.54*Ve(5*e-n*.054)+.34*ui(9*e+n*.087)+.17*Ve(13*e-n*.21),c=13.7+2.8*r+2.3*o+1.18*ui(n*.1)+a,l=18.6+3.3*r+3.1*o+.65*Ve(n*.08)+a,h=-14+c*i+.8*Ve(n*.071)+1.65*s*Ve(n*.045)+.62*Ve(4*e+n*.12),u=Yf(n)+l*s+.66*Ve(2*e-n*.13);return[Ni(h),Ni(u),-n,uh*t/Fi]}var ia;function Jf(){if(!ia){ia=[];for(let n=hi;n<=Yr;n+=ch)ia.push(Array.from({length:Fi},(t,e)=>Zf(n,e)))}return ia}function $f(n,t,e){if(!(e>=hi&&e<=Yr))return!1;let i=Jf(),s=Math.min(i.length-2,Math.floor((e-hi)/ch)),r=(e-hi)/ch-s,o=i[s],a=i[s+1],c=!1,l=o[0][0]*(1-r)+a[0][0]*r,h=o[0][1]*(1-r)+a[0][1]*r;for(let u=0;u<Fi;u++){let f=(u+1)%Fi;for(let d=0;d<2;d++){let g=d?o[f]:o[u],x=g[0]*(1-r)+a[f][0]*r,m=g[1]*(1-r)+a[f][1]*r;h>t!=m>t&&n<l+(t-h)*(x-l)/(m-h)&&(c=!c),l=x,h=m}}return c}function Kf(n,t){let e=ui(n),i=Ve(n),s=(t-hi)/(Yr-hi),o=-13+Math.sign(e)*Math.abs(e)**.7*(149+10*Ve(t*.083+1.8*e)+5*Ve(t*.123+e*3)),a=1642-46*s+11*Ve(.07*t+2.5*e)+3.5*ui(.13*o)+8*ui(5*n),c=Yf(t),l=c+(i<0?i*(c-1040):(a-c)*i**.72);return[o,l,-t]}function Wf(n,t,e,i){let s=Zf(t,e),r=Kf(n,t),o=s[0]+(r[0]-s[0])*i,a=s[1]+(r[1]-s[1])*i,c=Math.min(i*9,1),l=2.6*Ve(a*.22+o*.057)+1.1*ui(a*.43+.6*Ve(o*.15)),h=8*Ve(o*.094)+5*ui(o*.28+a*.016)+6*ui(n*4+t),u=c*(10+5*i+l+h*(.2+.8*i));return[Ni(o),Ni(a),Ni(-t+(t===hi?u:-u))]}function b1(){let n=[],t=Jf(),e=a=>Array.from({length:Fi},(c,l)=>a(qf(l),l)),i=(a,c,l)=>{for(let h=0;h<Fi;h++){let u=(h+1)%Fi;n.push(Xf(a[h],a[u],c[u],l),Xf(a[h],c[u],c[h],l))}};for(let a=1;a<t.length;a++)i(t[a-1],t[a],0);let s=t[0],r=t[t.length-1];for(let a of[.018,.04,.068,.108,.16,.22,.29,.38,.49,.61,.75,.88,1]){let c=e((h,u)=>Wf(h,hi,u,a)),l=e((h,u)=>Wf(h,Yr,u,a));i(c,s,1),i(r,l,1),s=c,r=l}let o=s;for(let a=1;a<=20;a++){let c=a/20,l=a===20?r:e((h,u)=>{let f=-(s[u][2]*(1-c)+r[u][2]*c),d=Kf(h,hi*(1-c)+Yr*c);return[Ni(d[0]),Ni(d[1]),Ni(-f)]});i(l,o,2),o=l}return n}function Xf(n,t,e,i){let s=t[0]-n[0],r=t[1]-n[1],o=t[2]-n[2],a=e[0]-n[0],c=e[1]-n[1],l=e[2]-n[2],h=r*l-o*c,u=o*a-s*l,f=s*c-r*a,d=Math.hypot(h,u,f);return{a:n,b:t,c:e,side:i,nx:h/d,ny:u/d,nz:f/d,x0:Math.min(n[0],t[0],e[0]),x1:Math.max(n[0],t[0],e[0]),y0:Math.min(n[1],t[1],e[1]),y1:Math.max(n[1],t[1],e[1]),z0:Math.min(n[2],t[2],e[2]),z1:Math.max(n[2],t[2],e[2])}}function lh(n){let t=1/0,e=1/0,i=1/0,s=-1/0,r=-1/0,o=-1/0;for(let c of n)t=Math.min(c.x0,t),s=Math.max(c.x1,s),e=Math.min(c.y0,e),r=Math.max(c.y1,r),i=Math.min(c.z0,i),o=Math.max(c.z1,o);let a={x0:t,y0:e,z0:i,x1:s,y1:r,z1:o};if(n.length<=8)a.faces=n;else{let c=s-t,l=r-e,h=o-i,u=c>l&&c>h?0:l>h?1:2,f=u===0?t+s:u===1?e+r:i+o,d=[],g=[];for(let x of n)((u===0?x.x0+x.x1:u===1?x.y0+x.y1:x.z0+x.z1)<f?d:g).push(x);!d.length||!g.length?a.faces=n:(a.left=lh(d),a.right=lh(g))}return a}function rh(n,t,e,i,s,r){let o=t[0]-n[0],a=t[1]-n[1],c=t[2]-n[2];return i-=n[0],s-=n[1],r-=n[2],(a*r-c*s)*e.nx+(c*i-o*r)*e.ny+(o*s-a*i)*e.nz>=-1e-8}function jf(n,t,e,i){return rh(n.a,n.b,n,t,e,i)&&rh(n.b,n.c,n,t,e,i)&&rh(n.c,n.a,n,t,e,i)}function ra(n,t,e,i,s){n.t=t,n.kind="rock",n.nx=e,n.ny=i,n.nz=s}function oh(n,t,e,i,s,r,o,a,c,l){e-=n[0],i-=n[1],s-=n[2];let h=t[0]-n[0],u=t[1]-n[1],f=t[2]-n[2],d=h*h+u*u+f*f,g=(h*e+u*i+f*s)/d,x=(h*r+u*o+f*a)/d;for(let m=0;m<2;m++){m&&(e-=g*h,i-=g*u,s-=g*f,r-=x*h,o-=x*u,a-=x*f);let p=e*e+i*i+s*s-c*c,_=-(e*r+i*o+s*a),y=p*(r*r+o*o+a*a),v=_*_-y;if(p>0&&(_<=0||v<-8*Number.EPSILON*(_*_+y)))continue;let w=p<=0?0:p/(_+Math.sqrt(Math.max(0,v)));if(w>1||w>=l.t)continue;let S=g+w*x;if(m&&(S<0||S>1))continue;let E=e+w*r,R=i+w*o,b=s+w*a,M=Math.hypot(E,R,b);M>1e-9&&ra(l,w,E/M,R/M,b/M)}}function oa(n,t,e,i,s,r,o,a,c,l){if(!(n.x0-a>t+Math.max(s,0)||n.x1+a<t+Math.min(s,0)||n.y0-a>e+Math.max(r,0)||n.y1+a<e+Math.min(r,0)||n.z0-a>i+Math.max(o,0)||n.z1+a<i+Math.min(o,0))){if(!n.faces){oa(n.left,t,e,i,s,r,o,a,c,l),oa(n.right,t,e,i,s,r,o,a,c,l);return}for(let h of n.faces){let{nx:u,ny:f,nz:d,a:g}=h,x=u*(t-g[0])+f*(e-g[1])+d*(i-g[2]),m=u*s+f*r+d*o,p=x<0?-1:1,_=Math.abs(x)<=a?0:m?(p*a-x)/m:1/0;_<0||_>1||_>=c.t||(jf(h,t+_*s,e+_*r,i+_*o)?l?ra(c,_,u,f,d):ra(c,_,p*u,p*f,p*d):a>0&&(oh(g,h.b,t,e,i,s,r,o,a,c),oh(h.b,h.c,t,e,i,s,r,o,a,c),oh(h.c,g,t,e,i,s,r,o,a,c)))}}}function ah(n,t,e){let i=t[0]-n[0],s=t[1]-n[1],r=t[2]-n[2],o=n[0]-e.x,a=n[1]-e.y,c=n[2]+e.n,l=$(-(o*i+a*s+c*r)/(i*i+s*s+r*r)),h=o+l*i,u=a+l*s,f=c+l*r,d=h*h+u*u+f*f;d<e.best&&(e.best=d,e.east=h,e.north=-f)}function hh(n,t){let e=Math.max(0,n.x0-t.x,t.x-n.x1),i=Math.max(0,n.y0-t.y,t.y-n.y1),s=Math.max(0,n.z0+t.n,-t.n-n.z1);if(!(e*e+i*i+s*s>=t.best)){if(!n.faces){hh(n.left,t),hh(n.right,t);return}for(let r of n.faces){let{a:o,b:a,c}=r,l=r.nx*(o[0]-t.x)+r.ny*(o[1]-t.y)+r.nz*(o[2]+t.n);l*l>=t.best||(jf(r,t.x,t.y,-t.n)?(t.best=l*l,t.east=l*r.nx,t.north=-l*r.nz):(ah(o,a,t),ah(a,c,t),ah(c,o,t)))}}}var sa;function ca(){if(sa)return sa;let n=b1(),t=lh(n),e={};return sa={faces:n,bounds:t,sweep(i,s,r,o,a,c,l,h){if(r>=t.z0&&r<=t.z1&&s<=t.y1&&s>=t.y0&&i>=t.x0&&i<=t.x1&&(e.t=2,oa(t,i,s,r,0,t.y1+1-s,0,0,e,!0),e.t<=1&&e.ny>0)){ra(h,0,e.nx,e.ny,e.nz);return}oa(t,i,s,r,o-i,a-s,c-r,l,h,!1)},nearest(i){hh(t,i)}},sa}var w1=new Set(["assist","autoDeploy"]);function Qf(n,t){for(let e in n){let i=n[e];w1.has(e)||i!==null&&typeof i=="object"||(t[e]=i)}}function S1(){return{state:{},wind:{},pose:{},proximity:{},points:Array.from({length:12},()=>({}))}}function fh(n,t=S1()){Qf(n,t.state),Object.assign(t.wind,n.wind),Object.assign(t.pose,n._previousPose),n._proximity&&Qf(n._proximity,t.proximity);for(let e=0;e<n._points.length;e++)Object.assign(t.points[e],n._points[e]);return t}function dh(n,t){Object.assign(n,t.state),n.impact=n.landing=null,n._events.length=0,Object.assign(n._previousPose,t.pose),Object.assign(n.wind,t.wind),n._proximity&&Object.assign(n._proximity,t.proximity);for(let e=0;e<n._points.length;e++)Object.assign(n._points[e],t.points[e])}var la=class{constructor(){this.buffer=[],this.reset()}reset(){this.size=0,this.next=0,this.a=0,this.count=0}capture(t){if(t.time+1e-8<this.next||t.landing||t.impact||t.phase==="ready")return;let e=(this.a+this.size)%720;this.size<720?this.size++:this.a=(this.a+1)%720,this.buffer[e]=fh(t,this.buffer[e]),this.next=(Math.floor((t.time+1e-8)/.25)+1)*.25}find(t,e){if(!t||t.time<1.25||t.landing||!this.size)return-1;let i=Math.max(.9,e??t.time-6),s=-1;for(let r=this.size-1;r>=0;r--){let{state:o}=this.buffer[(this.a+r)%720];if(!(o.time>i+1e-6)){if(s===-1&&(s=r),o.time<i-3)break;if(!(o.stalled||o.phase==="opening")&&(o.phase==="canopy"||o.phase==="flight"&&o.terrainDistance>4))return r}}return s}at(t,e){if(!Number.isFinite(e)||e<1||e>=t.time-.35)return-1;let i=0,s=this.size;for(;i<s;){let o=i+s>>1;this.buffer[(this.a+o)%720].state.time<=e+1e-6?i=o+1:s=o}if(!i)return-1;let r=this.buffer[(this.a+i-1)%720].state;return e-r.time<=.41&&(r.phase==="flight"||r.phase==="canopy")?i-1:-1}restore(t,e,i,s=!1){let r=s?this.at(t,i):this.find(t,i);if(r===-1)return 0;let o=t.time,a=this.buffer[(this.a+r)%720];return dh(t,a),this.size=r+1,this.next=(Math.floor((t.time+1e-8)/.25)+1)*.25,this.count++,e.branch(t),o-t.time}};var zn=[{...Qo,id:"knife",side:.58},{id:"towers",site:3,start:44.3,finish:2410,goal:20,right:[2006,2106],left:[2280,2380],side:.55},{id:"mesa",site:1,start:29.5,finish:1515,goal:200,mouth:1340,exit:1440}],td=new WeakMap;function T1(n,t){let{world:e,assist:i,autoDeploy:s}=n,{contacts:r}=e,o=td.get(e);if(o?.line===t&&o.assist===i&&o.autoDeploy===s&&o.contacts===r){dh(n,o.snapshot);return}n.phase==="ready"&&n.start();for(let[a,c,l,h]of t.setup??[])n.update(a-n.time),n.update(c-n.time,l,h);n.update(t.start-n.time),n.popEvents(),n.phase==="flight"&&td.set(e,{line:t,assist:i,autoDeploy:s,contacts:r,snapshot:fh(n)})}var ed={x:0,y:0,left:null,analog:!0},ph=class{update(t){let e=t.time+(t.assist?0:.5)+1e-7;return e<31.1?(this.remaining=(31.1-e)/1.6,"ready"):e<35.02?(this.remaining=(35.02-e)/3.92,"up"):e<37.12?(this.remaining=(37.12-e)/2.1,"down"):(this.remaining=0,e<37.92?"release":"")}};function nd(n,t,e){return Math.max(0,Math.min(t,e[1])-Math.max(n,e[0]))}var Zr=class{constructor(t){this.line=t,this.tick=this.observe.bind(this),this.reset()}reset(){let t=this.line.id;this.cue=t==="knife"?new ta:t==="towers"?new na:new ph,this.done=this.won=this.timedOut=!1,this.markA=this.markB=this.entered=!1,this.advice="",this.remaining=this.missed=this.right=this.left=this.peak=this.score=0,this.gap=this.rightGap=this.leftGap=this.boreGap=1/0,this.tight=!1}enter(t){if(t.world.theme!==this.line.site||t.time!==0)throw new Error("Expected a fresh flight on the selected site");return this.reset(),T1(t,this.line),this.entry=this.north=-t.z,this.x=t.x,this.y=t.y,this.peak=t.v*3.6,this.gap=t.terrainDistance,t.phase!=="flight"?this.done=!0:this.prompt(t,ed),this}prompt(t,e){this.advice=this.cue.update(t,e),this.remaining=this.advice?$(this.cue.remaining):0}step(t,e,i=ed){this.done||(t.phase==="flight"&&t.update(e,i.x,i.y,this.tick),t.phase!=="flight"&&(this.done=!0),this.done?(this.advice="",this.remaining=0):this.prompt(t,i))}crosses(t,e,i){if(this.north>=i||e<i)return!1;let s=(i-this.north)/(e-this.north);return $f(At(this.x,t.x,s),At(this.y,t.y,s),i)}observe(t){let e=this.line;if(this.timedOut=t.time-e.start>=30-1e-8,t.phase!=="flight"||this.timedOut)return this.done=!0,!0;let i=-t.z;if(this.peak=Math.max(this.peak,t.v*3.6),this.gap=Math.min(this.gap,t.terrainDistance),i<=this.north)return!1;if(e.id==="mesa")i>=1310&&i<=1470&&(this.boreGap=Math.min(this.boreGap,t.terrainDistance)),this.crosses(t,i,e.mouth)&&(this.right=1),this.right&&this.crosses(t,i,e.exit)&&(this.left=1);else if(t.terrainDistance<=10){let s=e.id==="towers";if(t.terrainSide>e.side&&(!s||t.x>=-4&&t.x<=6&&t.y<=1345)){let r=nd(this.north,i,e.right);this.right+=r,r&&(this.rightGap=Math.min(this.rightGap,t.terrainDistance))}if(t.terrainSide<-e.side&&(!s||t.x>=-39&&t.x<=-29&&t.y<=1232)){let r=nd(this.north,i,e.left);this.left+=r,r&&(this.leftGap=Math.min(this.leftGap,t.terrainDistance))}}if(this.north=i,this.x=t.x,this.y=t.y,i<e.finish)return!1;if(this.done=!0,e.id==="mesa"?this.missed=this.right?!this.left||this.peak<e.goal?2:0:1:this.missed=this.right<e.goal?1:this.left<e.goal?2:0,this.won=this.missed===0,this.won){this.tight=e.id==="mesa"?this.peak>=220&&this.boreGap<=4:this.rightGap<=3&&this.leftGap<=3;let s=e.id==="mesa"?this.peak:this.right+this.left;this.score=Math.round(s*10)/10}return!0}};var E1={medal:"M5 2h5l4 7m5-7h-5l-4 7M5 2l4 8m10-8-4 8M5 15a7 7 0 1 0 14 0 7 7 0 0 0-14 0zm7-3v6m-2-4 2-2",vault:"M2 20V7h20v13h-3v-3a7 7 0 0 0-14 0v3zM1.5 4h21M12 7v3M5 7l2 4.5M19 7l-2 4.5",skim:"M2 4h6l3 4 11-5-5 9-4.5 2L9 12l-7 3zM2 21l6-4 5 2 9-5",precision:"M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M2 12h5m10 0h5M12 2v5m0 10v5M10 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0",rewind:"M12 5v14L3 12zm9 0v14l-9-7z",ahead:"M3 5v14l9-7zm9 0v14l9-7z",formation:"M1 10l6-2 4-5h2l4 5 6 2-7 2-4-3-4 3-7-2zM1 19l5-4 5 4H1m12 0 5-4 5 4H13",guide:"M3 18V5q4-2 9 .2 5-2.2 9-.2v13q-4-1.8-9 .5Q7 16.2 3 18ZM12 5v13M6 9h3m6 0h3",sound:"M11 4 5 9H2v6h3l6 5zM15 8c2.5 2 2.5 6 0 8M18 5c4.5 4 4.5 10 0 14",muted:"M11 4 5 9H2v6h3l6 5zM16 9l6 6m0-6-6 6",settings:"M9.6 4.4 10.4 2h3.2l.8 2.4 2.7 1.5 2.5-.5 1.7 2.8-1.7 1.9v3.8l1.7 1.9-1.7 2.8-2.5-.5-2.7 1.5-.8 2.4h-3.2l-.8-2.4-2.7-1.5-2.5.5-1.7-2.8 1.7-1.9v-3.8L2.7 8.2l1.7-2.8 2.5.5zM15.5 12a3.5 3.5 0 1 0-7 0 3.5 3.5 0 0 0 7 0",expand:"M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5",collapse:"M3 8h5V3m8 0v5h5M3 16h5v5m8 0v-5h5",back:"M11 4 3 12l8 8M3 12h18",arrow:"M14 5l7 7-7 7M3 12h18",right:"M9 5l7 7-7 7",close:"M5 5l14 14M19 5 5 19",suit:"M8 3 2 6v8l5-3v10l5-4 5 4V11l5 3V6l-6-3c-.6 4-7.4 4-8 0ZM12 7v10",book:"M4 6a3 3 0 0 1 3-3h13v14H7a3 3 0 0 0-3 3ZM4 18q0 3 3 3h13M9 7h7m-7 4h4",mountain:"M2 19 9 5l4 7 3-5 6 12zM6.2 10.6 9 13l2.8-2.4",pilot:"M6 18C1 9 6 3 12 3s11 6 6 15l-6 3zM4 9h16l-3 5H7z",perspective:"M12 2 1.8 7.7 12 13.6l10.2-5.9ZM2 12l10 6 10-6M2 16l10 6 10-6",camera:"M8 6l2-3h4l2 3h4q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V8q0-2 2-2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0",hud:"M3 9V4h5M21 9V4h-5M3 15v5h5m13-5v5h-5M7 12h3m4 0h3m-5 3v-1",agl:"M12 3v14m-4-9 4-5 4 5m-8 5 4 4 4-4M3 21h18",descend:"M12 3v17m-7-7 7 7 7-7",chute:"M2 12a10 10 0 1 1 20 0q-3-2-6.5 0-3.5-2-7 0Q5 10 2 12Zm0 0 10 9 10-9M8.5 12q-.3-7 3.5-10 3.8 3 3.5 10L12 21z",wind:"M3 8h10a3 3 0 1 0-3-3M2 12h18a2 2 0 1 0-2-2M4 16h10a3 3 0 1 1-3 3",launch:"M3 8l7-2 11-4-4 12-2 7-4-8-8-5Zm8 5L21 2",retry:"M3 4v6h6M3.5 10a9 9 0 1 1 .5 6",home:"M3 10 12 3l9 7v11h-6v-7H9v7H3Z",check:"M3 12l6 6L21 5",landmark:"M12 22Q4 14 4 9a8 8 0 1 1 16 0q0 5-8 13ZM12 6a3 3 0 1 0 0 6 3 3 0 0 0 0-6",globe:"M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0Zm0 0h20M12 2a15 15 0 0 0 0 20 15 15 0 0 0 0-20Z",watch:"M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM10 10l5 2.6-5 2.6z",compass:"M2 12a10 10 0 1 1 20 0 10 10 0 1 1-20 0ZM8 16l2.1-6L16 8l-2.1 6z",hand:"M4 12q-1-2 1-2l3 2V5a1.5 1.5 0 0 1 3 0V3a1.5 1.5 0 0 1 3 0v2a1.5 1.5 0 0 1 3 0v3a1.5 1.5 0 0 1 3 0v6q0 7-7 7t-9-9Z"},id={wing:"M0 4h8l4 6 4-6h8l-3 4h-4l-5 10L7 8H3zM3 10h3l2 4H6zm18 0h-3l-2 4h2zM12 3a2 2 0 1 0 0 4 2 2 0 1 0 0-4Z",pause:"M5 3h5v18H5zm9 0h5v18h-5z",play:"M5 2l16 10L5 22z",direction:"m12 1 9 21-9-5-9 5Z"};function se(n){return'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" '+(id[n]?'fill="currentColor"':'fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"')+'><path d="'+(id[n]||E1[n]||"")+'"/></svg>'}function sd(n){for(let t of n.querySelectorAll("[data-icon]"))t.innerHTML=se(t.dataset.icon)}var A1=[["peak",12048626,1461900,[-.86,.75,-.31],12103590,16773594,2150,2630],["wing-canyon",15510915,4274539,[-.83,.36,-.52],13528651,16763529,1300,4900],["wing-fjord",11918054,2253728,[.74,.63,-.58],9013650,16773844,1e3,1390],["newyork",16169902,7821223,[.63,.34,-.69],11506309,16759941,1830,2690],["himalaya",12049395,1071006,[-.86,.79,.18],11838617,16773339,2150,2090],["sydney",12969194,2258356,[-.73,.86,-.24],13473645,16773069,1310,2600],["wing-maple",15382943,3230329,[.78,.42,-.31],9602419,16761221,2030,2590],["night",3431310,597058,[.49,.54,-.84],8166081,8043263,1040,1390]],En=A1.map(([n,t,e,i,s,r,o,a],c)=>({id:c,sky:n+".webp",preview:"wing-site-"+c+".webp",haze:t,zenith:e,sun:i.map(l=>l/Math.hypot(...i)),stone:s,sunlight:r,trees:o,snow:a})),rd=["wing-slipstream.mp3","wing-redshift.mp3","wing-polarlight.mp3"],ha=["strata.webp","debris.webp","pasture.webp","wing-terrain-granite.webp","wing-terrain-forest.webp","wing-terrain-town.webp"],od=n=>"relief-"+n+".bin",C1=typeof Rt>"u"?{}:Rt,pn=n=>globalThis.packed?.[n]||"assets/"+(C1[n]||n);function Oi(n,t,e,i={}){let s=Math.cos(n),r=Math.sin(n),o=Math.cos(t),a=Math.sin(t),c=Math.cos(e),l=Math.sin(e);return i.fx=r*o,i.fy=a,i.fz=-s*o,i.rx=c*s+l*r*a,i.ry=-l*o,i.rz=c*r-l*s*a,i.ux=l*s-c*r*a,i.uy=c*o,i.uz=l*r+c*s*a,i.yaw=n,i.pitch=t,i.bank=e,i}function mn(n,t,e,i,s,r,o={}){t-=n.x,e-=n.y,i-=n.z;let a=o.d=t*n.fx+e*n.fy+i*n.fz,c=r*n.focal/Math.max(.1,a);return o.x=s*.5+c*(t*n.rx+e*n.ry+i*n.rz),o.y=r*.5-c*(t*n.ux+e*n.uy+i*n.uz),o}function Zs(n,t,e){return n*(Math.sin(e*(t<0?9.2:8.4))+.48*Math.sin(e*(t<0?19.3:23.1)))}var ua=O(.188/.86);function Js(n,t){let e=$(n.bank*1.3,-1,1),{tuck:i,flare:s}=n;return t.cx=-e*.016*(1-.47*ua),t.cy=-.005+.117*s+i*.048,t.cz=-.182+(i*.52-s*.132)*(1-.9*ua),t.hx=.946-(.219*Math.pow(i,1.4)-.031*s)*(1-.47*ua),t.hy=-e*.096,t.hz=e*.047*(1-.9*ua),t}var nn=[{name:"\uC560\uD504\uD130\uBC88",color:16737303,accent:16773584},{name:"\uBCFC\uD2B8",color:13039672,accent:1170621},{name:"\uB9C8\uB9B0",color:55551,accent:16646143},{name:"\uC624\uB85C\uB77C",color:10706431,accent:6681087},{name:"\uD50C\uB808\uC5B4",color:16068437,accent:16766528},{name:"\uD3F4\uB77C",color:16120831,accent:3321066}],gh=nn.map((n,t)=>"wing-pilot-kit-"+t+".webp"),fa=nn.map((n,t)=>"wing-pilot-flight-"+t+".webp"),R1=2*Math.PI,ad=n=>Math.max(-1,Math.min(1,n));function da(n,t,e,i){let s=(1+Math.min(1,(n.v||0)/88))*.006;return Js(n,i),i.x=i.cx+t*i.hx,i.y=i.cy+t*i.hy+Zs(s,t,e),i.z=i.cz+t*i.hz,i}var I1=288,cd=6,hd=.806;function P1(n){let t=0,e=.34,i=0,s=0;if(n<25){t=(n%5-2)*.445;let a=(Math.floor(n/5)-2)*.5;e=Math.max(0,-a),i=Math.max(0,a)}else s=(n-24)*R1/12;let r=.5+n*.08,o=1.57+.7*i-.67*e;return{bank:t,tuck:e,flare:i,spin:s,v:64,time:r,rise:o,reach:4.26,fit:hd*1.28}}var mh=[];function ld(n,t){let e=da(n,t,n.time,{}),i=n.bank+n.spin,s=Math.cos(i),r=Math.sin(i),o=e.x*s+e.y*r,a=-e.x*r+e.y*s,c=n.side||0,l=Math.hypot(c,n.reach),h=Math.hypot(n.rise,l),u=(o*n.reach-e.z*c)/l,f=(o*c+e.z*n.reach)/l,d=(a*l-f*n.rise)/h,g=h-(a*n.rise+f*l)/h,x=n.fit*h/(2.48*g);return{x:(u*s-d*r)*x,y:-(u*r+d*s)*x}}function L1(n){let t=P1(n),e=ld(t,-1),i=ld(t,1),s=i.x-e.x,r=i.y-e.y,o=1/(s*s+r*r);return{x:e.x,y:e.y,dx:s*o,dy:r*o}}function D1(n,t,e,i,s,r){let o=t.cam,a=t.pilot,c=a.left,l=a.right,h=a.x-o.x,u=a.y-o.y,f=a.z-o.z,d=h*o.fx+u*o.fy+f*o.fz,g=(h*o.rx+u*o.ry+f*o.rz)/d,x=(h*o.ux+u*o.uy+f*o.uz)/d,m=c.x-o.x,p=c.y-o.y,_=c.z-o.z,y=l.x-o.x,v=l.y-o.y,w=l.z-o.z,S=m*o.fx+p*o.fy+_*o.fz,E=y*o.fx+v*o.fy+w*o.fz;if(Math.min(S,E,d)<.25)return!1;let R=r*d/2.05,b=(m*o.rx+p*o.ry+_*o.rz)/S,M=(m*o.ux+p*o.uy+_*o.uz)/S,A=(y*o.rx+v*o.ry+w*o.rz)/E,L=(y*o.ux+v*o.uy+w*o.uz)/E,D=(A-b)*R,k=(M-L)*R,U=mh[e]??(mh[e]=L1(e)),z=D*U.dx+k*U.dy,V=k*U.dx-D*U.dy,N=i+R*(b-g)-z*U.x+V*U.y,X=s+R*(x-M)-V*U.x-z*U.y;return n.transform(z,V,-V,z,N,X),!0}function xh(n,t,e,i,s,r,o,a,c,l){let h=I1,u=t[fa[i]];if(!u||o<=0)return;let f=Math.round(2*ad((e.bank||0)/.89)),g=12+Math.round(2*ad((e.flare||0)-(e.tuck||0)))*5+f;if(n.save(),!(l?.pilot?.left&&D1(n,l,g,s,r,o))){let x=o/hd;n.translate(s,r),n.rotate(a),n.scale(x,x)}n.drawImage(u,g%cd*h,Math.floor(g/cd)*h,h,h,-.5,-.5,1,1),n.restore()}function fi(n,t,e,i,s,r,o,a,c,l,h,u=3){return{id:n,style:t,x:e,z:-i,y:s,depth:r,top:o,half:a,radius:c,pier:l,rise:h,count:u,angle:0}}var k1=[[fi(0,"stone",9,984,2172,7,3.9,142,36,9,30)],[fi(0,"rock",-15,960,1715,20,11,154,34,19,40)],[fi(0,"steel",18,560,1036,12,7,148,39,7,30)],[fi(0,"steel",-12,1200,1564,14.5,6,155,23,6,24,5)],[fi(0,"rock",19,1080,2619,20,10.2,162,35,21,32)],[fi(0,"rock",-10,760,844,18,10,171,39,19,45)],[fi(0,"stone",0,600,2053,8.8,5.4,138,31,11,24),fi(1,"steel",19,1080,1876,11,6,142,22,7,21,5)],[fi(0,"rock",-24,1240,1755,16,9,165,36,17,37)]];function Un(n){return k1[n.theme]||[]}function Kn(n,t){return n.y+n.top+(n.style==="rock"?1.75*Math.sin(t*.093+.8)+1.31*Math.sin(t*.157-1.1)+2.95*Math.sin(t*.042-.35):0)}var $s=.38,An=.85,$n=32;function Ks(n,t,e){let i=Math.PI*(e/$n-.5),s=Math.sin(i),r=Math.cos(i),o=t*(n.radius*2+n.pier)+n.radius*s,a=n.y-n.rise*(1-r);if(n.style==="rock"&&e>0&&e<$n){let c=n.z*.039+t*2.41,l=t?1:.56,h=Math.sin(c+i*3)+.47*Math.sin(c*3-i*8);o+=r*r*l*(t?4.25:4.6*s)*h;let u=Math.sin(c*2+e*.76)+.47*Math.cos(e*1.9-c),f=t?3.4+Math.sin(c)*3.75:0;a+=r*(l*(t?1:s)*2.7*u-f)}return{u:o,y:a}}var z1=[[[-49,24,42,95,-.22,18,.35,.74],[100,64,83,165,.23,45,.39,.66],[-164,237,129,371,-.34,176,.35,.66],[289,344,204,385,.07,112,.23,.45],[142,602,92,270,-.34,389,.34,.52],[-224,869,165,560,.11,326,.42,.48],[280,1088,239,574,.24,561,.35,.38],[-152,1328,131,344,-.31,625,.26,.44],[305,1502,327,506,.36,696,.43,.58],[-537,1360,395,788,-.4,454,.36,.42],[-803,420,384,928,-.4,-79,.31,.25],[438,295,203,535,-.19,-87,.61,.19],[-666,995,168,421,.37,90,.76,.2],[242,1219,192,593,.58,577,.412,.34],[892,558,468,999,.48,35,.31,.3],[-1453,2030,696,1510,-.64,224,.39,.26],[1328,1030,753,1127,.34,-134,.61,.22]],[[62,31,59,99,.18,9,.11,.86],[-53,1,32,50,-.38,-3,.13,.84],[-134,215,90,193,-.18,109,.16,.82],[247,284,154,300,.55,191,.18,.8],[-377,538,281,410,-.51,233,.09,.76],[127,649,62,235,-.36,383,.11,.8],[444,778,203,426,.51,211,.15,.69],[-158,949,82,355,.28,466,.23,.74],[237,1072,159,240,.24,475,.22,.81],[99,1390,47,184,-.32,639,.29,.69],[-292,1526,231,663,-.27,562,.25,.7],[590,1617,501,506,.06,595,.25,.67],[786,806,323,476,.58,92,.24,.75],[-1120,884,709,1202,.23,33,.11,.73],[1301,2741,395,770,-.22,408,.08,.76],[-723,3079,280,479,.77,519,.04,.68]],[[-54,35,43,103,-.12,2,.35,.76],[68,9,48,65,.25,37,.34,.68],[-236,242,176,560,-.07,14,.48,.59],[168,345,120,369,.3,234,.38,.55],[-154,675,106,322,.17,387,.25,.61],[679,883,212,411,.48,562,.49,.51],[-341,978,209,540,-.27,322,.34,.43],[176,1196,107,293,-.19,548,.47,.58],[-144,1377,117,357,.48,642,.29,.56],[-573,1556,418,920,.25,446,.5,.57],[-852,2316,455,386,.26,833,.45,.53],[-1062,865,553,1534,-.42,29,.27,.44],[971,2027,302,341,.43,958,.17,.28],[1529,2390,346,762,.24,1106,.04,.31],[2088,1231,852,1788,.54,-70,.24,.27]],[[47,20,41,94,.1,-2,.33,.72],[-65,21,44,91,-.31,27,.53,.74],[-152,327,102,410,-.15,105,.39,.38],[242,296,165,493,.12,108,.23,.34],[127,565,87,175,-.36,357,.4,.54],[-213,731,143,314,.29,348,.35,.53],[247,917,149,415,-.29,342,.27,.51],[-113,1131,58,183,-.34,507,.27,.61],[-431,1211,101,235,.6,589,.43,.51],[244,1487,174,465,.44,571,.25,.52],[481,1598,243,612,-.21,762,.48,.36],[865,1903,414,709,.59,699,.61,.27],[-894,202,611,1075,-.29,-42,.4,.33],[1077,864,789,1176,.19,-67,.31,.33],[-1398,1665,344,527,-.26,746,.28,.31]],[[-47,27,39,118,-.13,4,.63,.73],[108,47,81,175,.35,-36,.43,.67],[-200,278,153,416,-.3,47,.47,.52],[229,352,127,404,-.13,178,.29,.46],[-111,597,55,304,.21,337,.37,.58],[451,661,234,639,.48,75,.46,.36],[-268,856,178,464,-.24,240,.54,.43],[199,1016,151,491,-.2,478,.41,.52],[-187,1330,144,428,.39,549,.34,.49],[187,1527,110,435,-.34,681,.45,.46],[-456,1454,262,671,-.4,509,.49,.34],[486,1703,364,719,.63,716,.44,.44],[-802,786,460,1443,.28,-177,.23,.22],[916,942,378,1598,.19,-294,.47,.25],[-1371,2076,702,1525,-.58,-106,.36,.22],[1514,2366,469,1481,.38,219,.25,.2]],[[64,38,49,149,.22,19,.47,.76],[-42,6,29,64,-.21,21,.21,.8],[-196,337,148,417,-.42,214,.38,.72],[152,329,76,345,.12,99,.47,.61],[369,612,298,662,.48,186,.37,.62],[-164,682,128,319,-.36,419,.38,.73],[137,890,84,271,-.31,428,.46,.67],[-318,793,141,320,.45,468,.4,.52],[264,1307,215,601,.07,487,.54,.59],[-224,1214,71,214,.23,559,.38,.72],[587,1669,410,591,.33,577,.38,.55],[913,594,598,1230,.28,19,.39,.5],[-668,1339,133,184,-.77,776,.17,.72],[-913,1854,124,137,.58,992,.05,.69],[-623,2373,121,293,.53,1082,.11,.62],[-361,1600,115,186,.11,991,.17,.71],[-576,1545,83,157,.45,939,.18,.64],[-477,1436,68,85,-.11,1075,.15,.54],[-1372,3108,543,210,.21,1002,.18,.61]],[[56,24,49,98,.23,16,.51,.67],[-67,31,47,120,-.25,-2,.46,.72],[194,296,137,366,-.07,123,.32,.53],[-257,357,176,520,-.35,51,.32,.4],[-115,586,54,261,.29,369,.48,.65],[255,712,182,281,-.14,327,.44,.49],[-390,962,290,343,.4,388,.45,.41],[152,1049,88,348,.29,488,.46,.55],[-126,1272,77,369,-.31,552,.27,.49],[283,1448,225,492,-.45,616,.18,.53],[-522,1588,337,602,-.46,588,.39,.37],[864,785,467,933,.47,11,.25,.24],[-967,744,550,1215,-.45,46,.28,.25],[1257,1616,603,925,.21,501,.32,.31],[-1050,2427,505,901,.18,572,.29,.32]],[[-57,34,43,133,-.29,-3,.47,.78],[48,14,36,82,.29,15,.54,.71],[183,265,136,376,.29,136,.49,.62],[-184,361,96,401,.14,83,.42,.54],[136,602,79,359,-.24,359,.39,.68],[-309,758,239,555,-.1,304,.42,.63],[354,961,261,435,.21,361,.47,.6],[-140,1018,84,249,.26,481,.31,.71],[132,1309,87,426,-.3,573,.4,.56],[-253,1539,189,568,.35,596,.45,.58],[347,1662,235,421,.22,675,.29,.53],[-727,1274,442,1154,-.36,181,.42,.49],[1021,1124,551,1303,.36,-12,.31,.41],[-1251,437,754,1123,.62,-151,.37,.32],[1271,2464,504,533,-.24,797,.39,.58],[1952,3106,476,363,.48,913,.2,.42]]],U1=[[[-22,56,21,66,.06,30,.56,.23],[-46,122,42,102,-.19,90,.43,.32],[42,212,45,105,-.09,137,.46,.19],[57,297,45,97,.14,155,.49,.28],[-32,338,36,99,.13,208,.28,.22]],[[26,39,22,49,-.04,25,.43,.24],[52,124,53,114,.27,89,.44,.21],[-74,303,67,180,.04,167,.33,.24]],[[-55,116,52,134,.05,91,.41,.25],[89,195,74,125,.04,109,.48,.38]],[[-34,77,33,83,.08,34,.5,.17],[69,214,57,153,-.06,101,.36,.24],[-102,336,82,162,.04,202,.29,.27]],[[34,101,37,78,.09,40,.76,.21],[65,167,52,88,.3,71,.43,.31],[-48,265,44,150,-.07,164,.36,.18]],[],[[-27,91,26,92,-.04,62,.64,.22],[60,173,55,135,.04,101,.39,.41],[-65,310,62,174,-.12,136,.32,.23]],[[56,120,50,119,.15,52,.48,.36],[-89,216,71,130,-.06,129,.42,.31],[79,308,76,128,-.07,149,.35,.22]]];function F1(n,t,e,i,s,r,o){let a=1.37*ue(.053*e+.011*t,s)+.61*ue(.221*e,s+.009*t);for(let c of U1[n]){let l=e-c[1],h=l/c[3];if(Math.abs(h)>1.02)continue;let u=(t-c[0]-l*c[4]+a)/c[2],f=Math.max(Math.abs(u+h*.22),Math.abs(h-u*.16)*1.11,Math.sqrt(.92*u*u+h*h));if(f>=1)continue;let d=.68-.07*Math.abs(h)+.065*r,g=O((f-d)/(1-d)),x=-c[5]-l*c[6]-Math.abs(u)*c[2]*c[7]-c[2]*(.265*f*f+.57*g)+r*4.8+o*1.65+1.17*a,m=At(x,i,g);m>i&&(i=js(i,m,1.6*(1-g)+.001))}return i}var N1=[[[-195,1644,325,287,.44,779,.31,.68],[11,1679,112,304,-.16,817,.37,.54],[86,1802,413,460,-.32,913,.4,.59],[68,2015,342,258,-.43,988,.46,.42],[-304,1726,167,328,.58,364,.18,.39],[-206,1693,124,310,.02,410,.62,.46],[-170,1578,116,211,.18,584,.53,.57],[-148,1848,103,180,-.37,685,.55,.36],[-27,1655,47,219,.05,662,.42,.42],[-33,1730,44,178,-.1,731,.06,.61],[97,1589,94,258,-.22,766,.53,.65],[331,1889,246,448,-.37,498,.23,.32],[235,1845,136,296,.21,654,.71,.35],[183,2005,74,174,-.14,731,.32,.33],[65,1969,65,227,-.09,721,.53,.41],[57,2040,53,175,-.01,841,.15,.45],[-18,2082,143,185,.31,933,.25,.71],[-152,2048,162,238,.39,784,.14,.48]],[[165,1693,377,264,-.68,923,.13,.81],[-42,1872,319,214,-.11,975,.09,.73],[294,1660,218,248,-.34,523,.1,.85],[148,1613,76,203,-.11,566,.05,.79],[164,1813,113,155,.28,714,.18,.77],[25,1624,28,201,-.06,638,.13,.81],[26,1725,36,118,.1,722,.23,.78],[-80,1617,110,206,-.18,771,.26,.79],[-184,1791,131,249,.18,678,.1,.73],[-192,1890,97,153,-.41,588,.15,.81],[-39,1882,115,137,.21,869,.19,.86],[-46,1901,22,124,.1,832,.27,.78],[174,1906,181,192,.45,822,.22,.71],[331,1954,125,146,-.43,633,.11,.74]],[[-182,1764,509,333,-.52,877,.49,.65],[-331,1839,262,460,-.12,404,.54,.33],[-282,1678,266,367,-.49,624,.63,.47],[-123,1738,119,251,.24,684,.56,.54],[21,1656,156,251,-.31,765,.37,.76],[164,1776,137,181,.37,934,.32,.59],[79,1942,162,298,-.12,955,.28,.62],[64,1923,39,217,-.04,715,.26,.53],[67,1997,52,186,.03,817,.62,.43],[191,1904,83,198,-.38,846,.41,.35],[-241,2268,467,426,.47,1024,.33,.46],[-208,2237,204,275,.5,719,.29,.47],[-117,2281,121,175,-.12,839,.63,.43],[-2,2234,31,171,.01,884,.28,.48],[7,2237,157,161,-.41,978,.21,.65],[143,2298,133,193,-.24,1023,.34,.52],[336,2160,114,161,-.14,970,.25,.61]],[[-226,1603,512,342,.39,838,.38,.71],[-296,1520,225,272,-.23,542,.51,.56],[-198,1635,112,273,.29,655,.64,.59],[147,1611,295,260,.42,848,.48,.61],[35,1552,55,180,.08,679,.84,.65],[43,1620,61,153,.19,716,.38,.67],[224,1638,175,248,.31,583,.74,.52],[-152,1771,235,191,-.62,854,.31,.58],[-18,1778,145,159,.4,839,.34,.69],[-75,1723,101,163,.23,820,.27,.68],[-53,1762,52,143,.07,786,.33,.7],[106,1737,89,199,.31,824,.39,.57]],[[78,1874,438,433,-.2,913,.43,.65],[-196,2127,601,541,.52,1055,.44,.61],[183,2352,584,423,-.48,1106,.43,.71],[-457,1980,264,476,.59,284,.63,.28],[-286,1755,158,345,-.17,507,.46,.31],[-159,1913,104,371,.14,486,.25,.26],[-117,2032,86,308,.06,680,.58,.45],[52,1846,58,269,-.08,683,.94,.26],[71,1739,47,193,-.09,817,.57,.34],[51,1928,48,173,.15,808,.27,.49],[447,1981,328,419,-.72,285,.47,.29],[239,1972,156,360,.13,627,.61,.38],[196,2020,131,276,-.25,759,.49,.33],[-26,2149,41,205,.05,855,.73,.37],[-216,2323,194,292,-.59,714,.16,.31],[-124,2443,121,313,.18,841,.35,.41],[57,2282,163,165,.36,1036,.48,.63],[126,2307,106,278,-.12,992,.53,.29],[167,2503,264,253,-.43,1063,.49,.61],[48,2438,55,199,-.04,1004,.53,.52],[46,2337,66,128,-.09,979,.48,.59],[168,2611,185,245,.63,1078,.16,.39]],[[77,1620,330,301,-.31,853,.54,.75],[287,1777,216,297,-.24,593,.41,.57],[171,1589,92,200,-.15,712,.22,.62],[20,1666,159,202,-.49,771,.31,.71],[-109,1670,81,128,-.42,810,.26,.64],[-74,1602,57,95,-.31,645,.12,.79],[-218,1725,93,136,-.13,804,.14,.71],[43,1790,92,181,.25,911,.47,.59],[39,1821,62,127,.18,728,.21,.72],[20,1827,41,94,-.05,702,.16,.7],[177,2072,357,272,.71,963,.33,.67],[184,2186,111,230,.05,799,.41,.65],[-137,2159,195,231,-.49,1067,.22,.6],[-70,2135,38,157,.06,826,.24,.64],[-143,2103,59,154,-.38,927,.07,.73],[-245,2013,88,131,-.41,835,.14,.64],[-278,2211,103,116,.72,992,.28,.73]],[[57,1573,391,249,-.52,806,.25,.69],[108,1830,452,263,.69,912,.42,.71],[-72,1953,359,201,-.61,970,.34,.63],[244,1603,171,232,-.32,661,.64,.62],[-214,1618,144,186,.45,631,.37,.67],[-118,1590,42,112,.08,646,.42,.7],[31,1574,142,171,.69,774,.42,.82],[92,1623,117,145,-.52,817,.63,.65],[-72,1776,151,196,-.42,860,.21,.71],[-25,1753,50,185,-.02,784,.52,.67],[-28,1809,41,121,.09,766,.48,.65],[-107,1798,149,188,.24,843,.54,.76],[7,1552,122,141,.11,767,.46,.67],[225,1811,156,226,.33,639,.42,.68],[121,1905,121,173,-.47,871,.44,.66],[23,1941,132,123,.35,903,.37,.72],[41,1949,21,122,-.03,862,.42,.62],[50,1909,87,152,-.18,901,.33,.72],[-184,1917,146,211,.34,729,.53,.6]],[[-178,1794,509,316,-.93,928,.44,.81],[159,1978,629,299,-.72,957,.38,.77],[-116,2210,514,282,-1.21,1043,.45,.78],[-82,2406,566,262,.87,1189,.43,.68],[198,1800,214,259,-.38,774,.49,.74],[119,1713,71,124,-.42,668,.56,.74],[-16,1703,157,201,-.86,801,.5,.75],[-65,1841,43,133,-.02,756,.56,.68],[-64,1806,27,114,-.03,713,.44,.71],[-322,1851,156,289,-.67,603,.36,.66],[156,1984,94,257,.14,655,.39,.68],[95,1993,51,217,-.12,769,.61,.54],[15,2067,46,130,-.07,868,.45,.63],[13,2121,30,169,.03,866,.4,.63],[-170,2082,117,252,-.32,815,.33,.69],[-254,2251,171,243,.15,676,.41,.67],[-32,2266,176,113,-.23,1016,.26,.77],[-52,2303,22,128,.01,962,.22,.68],[-148,2382,99,178,.26,899,.46,.65],[135,2468,116,212,-.19,981,.16,.6],[-73,2493,209,167,.47,1094,.14,.76]]];function O1(n,t,e,i,s,r,o,a,c){let l=t*.016+e*.006+s,h=e*.019-t*.004-s,u=Math.abs(pa(l,h)+.14),f=Math.abs(pa(2.67*l-h,1.93*h+.51*l)-.12),d=6.8*o-4.4*u+1.5*a,g=10*r+5.5*f+1.65*c,x=n===4?.85:n===0?.38:n===6?.3:.1,m=ud(N1[n],t+d,e+g,i,x),p=O((m-i)/27),_=n===4||n===7,y=6.8*Ue(u/.19)+3.7*Ue(f/.17),v=5*a+1.9*c+7.5*r+3.1-y;return m+=p*(_?.66:1)*v,n===1&&(m+=p*(4.8*Math.sin(.103*m+.0011*t)+2.6*Math.sin(.244*m-.0011*e))),m}var B1=[[31,346,847,1460,1,1.08],[26,458,972,1330,-1,.57],[38,536,775,1610,1,.93],[34,394,960,1445,-1,.64],[30,487,1130,1760,1,1.33],[23,480,809,1310,-1,.38],[34,325,1045,1405,-1,.75],[26,487,835,1625,1,.89]],Cn;function V1(){Cn=new Float32Array(65536);for(let n=0,t=2047237946;n<Cn.length;n++)t^=t<<13,t^=t>>>17,t^=t<<5,Cn[n]=t/2147483648}function ue(n,t){let e=Math.floor(n),i=Math.floor(t),s=e+(i<<8)&65535,r=n-e,o=t-i,a=r*r*(3-2*r),c=o*o*(3-2*o),l=Cn[s],h=Cn[s+256&65535],u=l+a*(Cn[s+1&65535]-l),f=h+a*(Cn[s+257&65535]-h);return u+c*(f-u)}function pa(n,t){let e=Math.floor(n),i=Math.floor(t),s=e+(i<<8)&65535,r=Cn[s],o=Cn[s+1&65535],a=Cn[s+256&65535],c=Cn[s+257&65535],l=n-e,h=t-i;return l+h<=1?r+l*(o-r)+h*(a-r):c+(1-l)*(a-c)+(1-h)*(o-c)}function Ue(n){let t=$(1-n*n);return t*t}function js(n,t,e){let i=Math.max(0,e-Math.abs(n-t));return Math.max(n,t)+.25*i*i/e}function ud(n,t,e,i,s){let r=i;for(let o=0;o<n.length;o++){let a=n[o],c=e-a[1];if(Math.abs(c)>a[3])continue;let l=t-a[0]-c*a[4];if(Math.abs(l)>a[2])continue;let h=l*l/(a[2]*a[2])+c*c/(a[3]*a[3]);if(h>=1)continue;let u=a[7],f=l/a[2],d=c/a[3],g=(o%3-1)*.16,x=Math.abs(f+.45*d),m=Math.abs((.84+g)*d-(.54-g)*f),p=Math.abs(d-(.15+g)*f),_=Math.max(Math.sqrt(h),x,m*1.18,p*1.1);if(_>=1)continue;let y=Math.abs(l)/a[2]*.6+Math.abs(c)/a[3]*.4,v=Math.min(a[2],a[3]),w=-a[5]-c*a[6]-(_*.28+h*.72+s*y)*v*(1.17-u),S=O((w-i-1.2*v)/(3.4*v)),E=u*(1-.38*S),R=1-O((_-E)/(1-E)),b=w-v*(1-R)*(u>.55?1.6:1.15),M=At(i,b,R);M>i&&(r=js(r,M,Math.min(12,v*.06)*R+.001))}return r}function H1(n,t,e,i,s,r,o){let a=n===2,c=n===5,l=a||c,h=c?-t:a?t:t*s,u=197*ue(e*.0011,n*13+3)+39*ue(e*.004,n*16+87),f=220*Ue((e-i-470)/624),d=Ue((e-1120)/1170),g=c?584-373*d:a?667-386*d:720,x=h-g-u+(l?f:0),m=254+110*ue(t*.001+e*.0014,17+n),p=l?O((x+181)/(c?202:326)):Ue(x/m),_=310*ue(t*9e-4+1,e*53e-5-n)+119*ue(t*.0018,e*.0019+n),y=Math.abs(t+_)-701,v=O((e-i+864)/2150),S=Math.abs(t+.68*_+238*s)-609-v*(973+.42*Math.max(0,e-3890)),E=At(y,S,v),R=x+(h-g-x)*O((e-i)/1286),b=c?1-O((R-236)/856):a?1-O((R+521)/394)*O((1540-R)/854):1,M=Math.max(E/1560,-e/965);n===3&&(M*=.32+.68*O((i+875-e)/1800));let A=r*O(M)*b*(1-.57*v-.21*O((e-5250)/2320)),L=t*72e-5+ue(t*94e-5+2,e*.00113+n)*.33+3.74*n,D=e*57e-5+ue(e*.00132-3,t*.00106)*.24,k=ue(L,D),U=1-Math.abs(ue(L*.65+D*1.97,D*.93-L*1.67)),z=1-Math.abs(ue(D*4.61+L*1.12,L*3.23-D*2.16)),V=1-Math.abs(ue(L*6.12+D*5.48,D*7.91-L*6.28)),N=A*(1260-715*k+U*(438+341*z+101*V)+36*o),X=o*12.5+7.1*ue(t*.0021,e*.002+n),it=1-O((e-i-93)/2875),xt=(8.7*o+21*ue(.0016*e,n-t*.0013))*O((e-i+320)/1031),bt=O((Math.abs(t)-1090)/1120)*v,It=U*(z+.4)*bt*(l?105:272)*b,Xt=p*(l?152:117),j=(l?92:22)*O((e-i-457+_)/(2039+n*113));return N+X*it+xt+It-Xt-j}function fd(n,t,e){Cn||V1();let i=n.theme,s=B1[i],r=-n.lz.z,o=n.exit.y,a=17.91*i,c=t*.0147+e*.0064+a,l=e*.0113-t*.0079-a,h=ue(c*.41,l*.41),u=ue((c+l*.8)*2.9,(l-c*.66)*2.9),f=ue((c-l*.36)*9,(l+c*.25)*9),d=Math.abs(t),g=ue(e*.0068+a,t*.0041),x=O(d/520)*64,m=1-.48*O((d-135)/243),p=t+18*ue(l*.73,c*.77)+m*(3.8*u+.73*f)+x*ue(l*.18,c*.23),_=e+31*ue(l*.39+3,c*.45)+7*ue(c-.5,l*.84)+1.52*f+x*ue(c*.22,l*.15),y=s[4],v=H1(i,p,_,r,y,s[5],h),w=v-n.site.drop;if(e<5200&&d<4200){let k=s[3]-_+145*Math.sin(p*.006+a)+91*g,U=1-O((d-280)/940);if(i===2||i===5||i===3){let Mt=i===2?p:-p,Ot=Ue((e-(i===2?763:1090))/945),kt=i===3?190:97;U*=1-O((Mt+69*h-kt)/(i===3?242:156))*Math.min(1,Ot*2.65)}let z=-387-.37*e+118*h+56*g+24*u;w=js(w,At(w-40,z,U*O((k+481)/559)),24);let V=i===4?1.16:i===0?.65:i===7?.32:i===6?.27:0,N=O((d-34)/107)*O((3120-e)/910),X=t*.009+e*.0041+a+.075*h,it=e*.0088-t*.0051-a+.055*g,xt=1-Math.abs(pa(X,it)-.24),bt=1-Math.abs(pa(2.82*X+.43*it,X*.52-2.73*it)+.19),It=N*(18*xt+8*bt-16);w=ud(z1[i],p+It,_-.63*It,w,V);let Xt=y*(p*.7+t*.3),Nt=43*Math.sin(e*.0056+a)+34*g,j=i===2||i===5,q=(i===4?107:i===6?252:i===1?156:i===3?175:i===7?126:190)+74*h+55*g,et=(Xt-Nt)/Math.max(82,q),st=Ue((e-s[1]-p*.53)/181),dt=Ue((e-s[2]+p*.72)/205),vt=e-s[3]+68*h+112*g+p*y*.52,I=.355*e+205+42*st+33*dt+19*g-12*h-24*O((2200-o)/650),ot=j||i===3?O((Xt-59)/139)*O((e-315)/250):0,nt=-I-130*et*et-ot*(j?1320:1010),lt=Ue((p*y-125-93*g)/84)*Ue((e-s[1])/261),Q=Ue((p*y+141+52*h)/116)*Ue((e-s[2]-253)/309),_t=lt+Q;w=js(w,At(w-17,-.39*e-136,Math.min(1,_t*1.65)),11),w=js(w,At(w-34,nt,(1-O((vt+67)/150))*O((e+112)/161)),19);let ht=O((d-33)/88),Et=Ue((p*y-167-85*g+.18*(_-s[1]))/93),Zt=Ue((p*y+143-57*h-.24*(_-s[2]))/68);w-=ht*(Et*118+Zt*86)*O((e-35)/135)*O((s[3]+216-e)/318);let te=i===4||i===7,P=(te?3.6:5.5)*u+(te?1.5:2.4)*f;i===1&&(w+=6.2*Math.sin(.103*w+.0011*p)+2.6*Math.sin(w*.244-.0011*_)),w+=P*O((w+n.site.drop-4)/65);let T=N*O((w+n.site.drop-74)/270),W=T*(i===1?21:37),tt=Ue((xt-1)/.185),at=Ue((bt-1)/.085);w+=W*(.33-.59*tt-.24*at+.64*h+.27*g);let Tt=(w+p*.095+_*.051+16*g)*(i===1?.033:.014),ut=Tt-Math.floor(Tt);w+=T*(O((ut-.38)/.16)-ut)*(i===1?7:14);let Pt=O((5200-e)/500)*O((4200-d)/500);w=At(v-n.site.drop,w,Pt);let Dt=(1-O((d-20-O(e/1200)*18)/58))*O((e+240)/171)*O((s[3]+258-e)/255),ft=-.357*e-190-8*h+11*g+P+24*O((2200-o)/650);w>ft&&(w=At(w,ft,Dt))}if(e<355&&d<994){let k=O((d-1.35)/21),U=21*ue(t*.028,a+5)+2.6*ue(t*.165,a)-7,z=.12+k*(U+O((d-31)/300)*(117*ue(t*.004+11,a)-49)),V=Math.max(0,e-z),N=$(V/s[0]),X=1-(1-N)*(1-N),it=O((d-1.35)/5)+O((-e-2)/6),xt=26*k*h+28*O((-e-2)/118)*g+3*k*u+105*O((-e-3)/340)+Math.min(1,it)*(.62*f+.27*ue(.77*t,a+e*.81)),bt=ue(.48*t-.14*e,a+e*.19),It=(9*u+4*f+1.6*bt+1.1*ue(t*1.31,e*.32))*X,Xt=xt+It-(245+22*h+31*g)*X,Nt=1-O((d-62)/204),j=1-O((d-240)/675),rt=(1-O((V-s[0]*.81)/115))*O((e+990)/626);w=At(w,js(w,Xt,5),j*rt),w=At(w,Xt,Nt*(1-O((V-2)/18))*O((e+298)/250))}if(e>0&&e<495&&d<230){let k=F1(i,t,e,w,a,u,f);w=At(w,k,O(e/24)*O((495-e)/52)*O((230-d)/44))}let S=O((Math.abs(t-n.lz.x)-221)/219),E=1-O((Math.abs(e-r)-253)/642),R=(1-S)*E,b=O((Math.abs(t-n.lz.x)+Math.abs(e-r)*.51-178)/425),M=(3.1*h+1.2*u)*b,A=At(w,M-n.site.drop,R),L=i===3?1920:r-690;if(e>1430&&e<L&&d<970){let k=O((e-1430)/107)*O((L-e)/121)*O((970-d)/130);i===4&&(A-=11*Ue((t+12*g)/63)*Ue((e-1592-.4*t)/132));let U=O1(i,t,e,A,a,h,g,u,f);A=At(A,U,k)}let D=o+A;return e<300||e>1500||d>510?D:G1(n,t,e,D,h,u,f)}function G1(n,t,e,i,s,r,o){let a=Un(n);for(let c=0;c<a.length;c++){let l=a[c],h=e+l.z;if(Math.abs(h)>238)continue;let u=t-l.x,f=l.half-Math.abs(u);if(f>18){let b=u-(.065*h+s*13+3*r),M=1-O((Math.abs(b)-9)/47),A=n.theme===0&&h>0?65:110,L=1-O((Math.abs(h)-16)/A),D=l.style==="rock"?15:6,k=l.y-32-D-.34*h+4*s+2.5*r+1.3*o;i=At(i,Math.min(i,k),M*L)}if(f>80||f<-270)continue;let d=l.style==="rock",g=.18*h*Math.sign(u)+14*s+5.6*r+1.2*o,x=f+g*O((Math.abs(h)-l.depth*.48)/40),m=1-O((x-(d?12:6))/52),p=O((f+260)/195),_=1-O((Math.abs(h+.23*f)-14)/213),y=O((9-f)/10)*(1-O((Math.abs(h)-l.depth*.65)/13))*O((f+65)/54),v=Kn(l,Math.sign(u)*l.half),w=v+(d?32:15)+27*s+9*r+3*o-.28*h-.23*f,S=m*_*p,E=i+Math.max(0,w-i)*S,R=d?Math.max(E,v+4+2*r):v+Math.max(0,-f*.024);i=At(E,R,y)}return i}var dd=[["\uBCA8\uB8E8\uC544 \uCCA8\uBD09","\uC11C\uC54C\uD504\uC2A4",2700,1260,62,2993,1389,.35,.76],["\uCF54\uD37C \uBA54\uC0AC","\uBBF8\uAD6D \uB0A8\uC11C\uBD80",2250,1190,13,2787,1021,-.52,.45],["\uC194\uBE44\uD06C \uD53C\uC624\uB974","\uB178\uB974\uC6E8\uC774 \uC11C\uD574\uC548",1402,1390,3,3384,0,.59,.63],["\uC2DC\uD2F0 \uD06C\uB808\uC2A4\uD2B8","\uBD81\uBBF8 \uC11C\uBD80",2180,1300,-68,3083,862,-.38,.24],["\uB8E8\uB9C8 \uC124\uBD09","\uB3D9\uD788\uB9D0\uB77C\uC57C",3210,1460,68,3512,1717,.15,.38],["\uCF54\uB784 \uD5E4\uB4DC","\uD638\uC8FC \uB0A8\uB3D9\uBD80",1288,1280,-2,3092,0,-.62,.82],["\uC544\uCE74\uB124 \uB2A5\uC120","\uC77C\uBCF8 \uC911\uBD80",2450,1210,-27,2825,1214,.48,.27],["\uB178\uB974\uB2EC \uBE59\uBCBD","\uBD81\uADF9\uAD8C",2390,1410,12,3411,963,-.59,.62]],Je=dd.map(([n,t,e,i],s)=>({name:n,origin:t,theme:s,altitude:e,drop:i})),Qs=class{constructor(t=0){this.theme=Number.isInteger(t)&&Je[t]?t:0,this.site=Je[this.theme];let[,,e,i,s,r,o,a,c]=dd[this.theme];this.exit={x:0,y:e,z:0,yaw:0},this.lz={x:s,y:e-i,z:-r,r:this.theme===3?90:110},this.water=o,this.drift=a,this.tail=c}ground(t,e){return fd(this,t,-e)}height(t,e){return Math.max(this.water,this.ground(t,e))}wet(t,e){return this.ground(t,e)<this.water}wind(t,e,i,s,r={}){let o=t*.0027-i*.0031+e*.0039+s*.14+this.theme*41,a=.22*Math.sin(o),l=(.16+.84*O((e-this.lz.y)/82))*(.3+.7*O(-i/155));return r.x=l*(this.drift+a),r.y=l*(.065*Math.sin(o*2.17-.006*i)+.07*Math.cos(o*.73)),r.z=l*(-this.tail+a-.1*Math.cos(.18*s+i*.0017)),r}};var gd="wing.dive.pilot.v2",xd="wing.dive.log.v2";function di(n,t){try{return JSON.parse(localStorage.getItem(n)||"null")??t}catch{return t}}function ds(n,t){try{localStorage.setItem(n,JSON.stringify(t))}catch{}}var pd={site:0,kit:0,first:!1,assist:!0,autoDeploy:!0,guide:!0,challenges:!0,motion:!0,sound:!0,music:!1,hud:!0,fps:!1,sensitivity:1,reverse:!1};function vd(){let n=di(gd,{}),t={...pd};for(let e in pd)typeof n[e]==typeof t[e]&&typeof t[e]=="boolean"&&(t[e]=n[e]);return Number.isInteger(n.site)&&n.site>=0&&n.site<Je.length&&(t.site=n.site),Number.isInteger(n.kit)&&n.kit>=0&&n.kit<nn.length&&(t.kit=n.kit),[.65,1,1.35].includes(n.sensitivity)&&(t.sensitivity=n.sensitivity),t}var yd=n=>ds(gd,n);function _d(){let n=di(xd,{});return typeof n=="object"&&!Array.isArray(n)?n:{}}function er(n,t=_d()){let e=t[n]||{},i={jumps:0,landings:0,precision:null,distance:0,peak:0,duration:0,near:0};for(let s in i)!Number.isFinite(e[s])||e[s]<0||(s==="jumps"||s==="landings")&&!Number.isSafeInteger(e[s])||(i[s]=e[s]);return i}function Md(n,t,e=!1){let i=_d(),s=er(n,i);e||s.jumps++;let r=!1;return t.landing&&(s.landings++,(s.precision==null||s.precision>t.landing.error)&&(s.precision=t.landing.error,r=!0),s.distance=Math.max(s.distance,t.distance),s.duration=Math.max(s.duration,t.airTime),Number.isFinite(t.nearDistance)&&(s.near=Math.max(s.near,t.nearDistance)),s.peak=Math.max(s.peak,t.maxSpeed)),i[n]=s,ds(xd,i),{data:s,improved:r}}var fs=["x","y","z","vx","vy","vz","v","vertical","horizontal","glide","pitch","yaw","bank","path","airPath","phaseTime","time","clearance","terrainDistance","terrainSide","nearDistance","passes","passMask","passSpeed","passTime","g","tuck","flare","rollRate","opening","aoa","airTime","distance","heightLoss","maxSpeed","minClearance","brake","slip","separation"],md=["ready","exit","flight","opening","canopy","landed","crashed"],vh=fs.indexOf("passes"),W1=fs.indexOf("passTime"),jn=fs.length+5,yh=8192,ma=class{constructor(){this.times=new Float64Array(yh),this.data=new Float32Array(jn*yh),this.reset()}reset(){this.length=0,this.duration=0,this.next=0,this.gap=1/60,this.track=[],this.trackTime=0,this.last=null,this.lastPass=0,this.impact=null}compact(){let{data:t,times:e}=this,i=1;for(let s=1;s<this.length;s++){let r=s*jn;s%2&&s<this.length-1&&t[r]===t[r-jn]&&t[r]===t[r+jn]&&t[r+5+vh]===t[r-jn+5+vh]||(t.copyWithin(i*jn,r,r+jn),e[i++]=e[s])}this.length=i,this.gap*=2}push(t,e=!1){let i=t.phase==="landed"||t.phase==="crashed",s=t.time+(i?t.phaseTime:0);if(s<this.duration||!Number.isFinite(s))return;let r=this.last!==t.phase||this.lastPass!==t.passes;if(!r&&!e&&s+1e-8<this.next)return;this.length&&s===this.duration&&(this.length--,this.track.length&&this.track[this.track.length-1].time===t.time&&!i&&this.track.pop()),this.length===yh&&this.compact(),this.last=t.phase,this.lastPass=t.passes,t.impact&&(this.impact=t.impact);let o=this.data;this.times[this.length]=this.duration=s;let a=this.length++*jn;o[a]=md.indexOf(t.phase),o[a+1]=t.stalled?1:0,o[a+2]=t.wind.x,o[a+3]=t.wind.y,o[a+4]=t.wind.z;for(let c=0;c<fs.length;c++){let l=t[fs[c]];o[a+c+5]=Number.isFinite(l)?l:0}this.next=(r||s>this.next+this.gap?s:this.next)+this.gap,(s>=this.trackTime||e||r)&&(this.track.push({x:t.x,y:t.y,z:t.z,time:t.time}),this.trackTime=s+.45)}branch(t){for(;this.length&&this.times[this.length-1]>=t.time-1e-9;)this.length--;for(;this.track.length&&this.track[this.track.length-1].time>=t.time-1e-9;)this.track.pop();this.duration=this.length?this.times[this.length-1]:0,this.impact=null,this.last=null,this.next=this.trackTime=t.time,this.push(t,!0)}sample(t,e={}){if(!this.length)return null;let{data:i,times:s}=this;t=$(t,s[0],this.duration);let r=0,o=this.length-1;for(;r+1<o;){let u=r+o>>1;s[u]>t?o=u:r=u}t>=s[o]&&(r=o);let a=r*jn,c=o*jn,l=r===o?0:(t-s[r])/(s[o]-s[r]);e.phase=md[i[a]],e.stalled=!!i[a+1],e.impact=e.phase==="crashed"?this.impact:null;let h=e.wind||(e.wind={});h.x=At(i[a+2],i[c+2],l),h.y=At(i[a+3],i[c+3],l),h.z=At(i[a+4],i[c+4],l);for(let u=0;u<fs.length;u++){let f=fs[u];e[f]=u>=vh&&u<=W1?i[a+u+5]:f==="phaseTime"&&i[a]!==i[c]?i[a+u+5]+t-s[r]:At(i[a+u+5],i[c+u+5],l)}return e}},tr=class{constructor(t=240){this.work=new Float32Array(t),this.times=new Float64Array(t),this.sortable=new Float64Array(t),this.reset()}reset(){this.last=null,this.index=0,this.count=0,this.frames=0}sample(t,e=0){!Number.isFinite(t)||this.last!==null&&t<=this.last||(this.last!==null&&(this.work[this.index]=Number.isFinite(e)&&e>0?e:0,this.times[this.index]=t-this.last,this.index=(this.index+1)%this.work.length,this.count=Math.min(this.count+1,this.times.length)),this.last=t,this.frames++)}summary(){if(!this.count)return{hz:0,p95:0,cpu:0,long:0,count:0};let t=0,e=0,i=0;for(let r=0;r<this.count;r++)t+=this.times[r],e+=this.work[r],i+=this.times[r]>25+1e-7?1:0,this.sortable[r]=this.times[r];let s=this.sortable.subarray(0,this.count).sort();return{hz:1e3*this.count/t,p95:s[Math.ceil(this.count*.95)-1],cpu:e/this.count,long:i,count:this.count}}};var ps={knife:{title:"\uCE7C\uB0A0 \uD611\uACE1",time:10,tag:"\uC5F0\uC18D \uC120\uD68C",goal:"\uC624\uB978\uCABD \uBCBD\uBD80\uD130 \uCC28\uB840\uB85C \uC2A4\uCE58\uC138\uC694. \uC591\uCABD \uBCBD 10\xA0m \uC774\uB0B4\uC5D0\uC11C \uAC01\uAC01 30\xA0m \uC774\uC0C1 \uB0A0\uC544\uC57C \uD569\uB2C8\uB2E4.",first:"\uC67C\uCABD",label:"\uBCBD"},towers:{title:"\uC720\uB9AC \uC808\uBCBD",time:15,tag:"\uBE4C\uB529 \uC0AC\uC774\uB85C",goal:"\uC624\uB978\uCABD\uACFC \uC67C\uCABD \uD0C0\uC6CC\uB97C \uCC28\uB840\uB85C \uC2A4\uCE58\uC138\uC694. \uAC01 \uD0C0\uC6CC 10\xA0m \uC774\uB0B4\uC5D0\uC11C 20\xA0m\uC529 \uBE44\uD589\uD558\uC138\uC694.",first:"\uC624\uB978\uCABD",label:"\uD0C0\uC6CC"},mesa:{title:"\uBD89\uC740 \uB3D9\uAD74",time:10,tag:"\uAE09\uAC15\uD558",goal:"\uAE09\uAC15\uD558\uB85C 200\xA0km/h\uB97C \uB118\uAE30\uACE0 \uB3D9\uAD74 \uC548\uC5D0\uC11C \uAE30\uC218\uB97C \uB4E4\uC5B4 \uCD9C\uAD6C\uAE4C\uC9C0 \uD1B5\uACFC\uD558\uC138\uC694."}},pi=n=>document.getElementById(n),mi=(n,t,e,i="secondary")=>'<button class="'+i+'" id="'+(n==="lines"?"pick-line":n)+'" data-action="'+n+'">'+se(e)+t+"</button>",ga=n=>"wing.dive.segment."+n.id,wd=new Map,Sd=new Set,bd=n=>Sd.has(n.id)||di(ga(n)+".gold",!1)===!0,Td=n=>n.id==="mesa"?"220\xA0km/h \uC774\uC0C1 \xB7 \uB3D9\uAD74 \uAC04\uACA9 4\xA0m \uC774\uB0B4":"\uC591\uCABD \uBAA8\uB450 3\xA0m \uC774\uB0B4\uB85C \uC2A4\uCE58\uAE30";function xa(n){let t=wd.get(n.id)||di(ga(n),0);return t>0&&Number.isFinite(t)?t:0}function _h(n){return n.id==="mesa"?"km/h":"m"}function Ed(n){let t=xa(n.line);n.tight&&(Sd.add(n.line.id),ds(ga(n.line)+".gold",!0));let e=n.won&&n.score>t;return e&&(ds(ga(n.line),n.score),wd.set(n.line.id,n.score)),{prev:t,improved:e,best:e?n.score:t}}function Ad(n){let t=zn.filter(xa).length,e=zn.map((i,s)=>{let r=ps[i.id],o=xa(i);return'<button data-line="'+i.id+'" class="line-tile"><img alt="" src="'+pn("line-"+i.id+".webp")+'"><div><small>0'+(s+1)+" &nbsp; / &nbsp; "+r.tag+"</small><strong>"+r.title+'</strong><span class="'+(bd(i)?"gold":"")+'">'+(o?se(bd(i)?"medal":"check")+"\uCD5C\uACE0 "+o.toFixed(1)+" "+_h(i):"\uC57D "+r.time+"\uCD08")+"</span></div>"+se("right")+"</button>"}).join("");n.show("lines","\uAD6C\uAC04 \uB3C4\uC804","PROXIMITY &nbsp; "+t+" / "+zn.length,'<div class="line-grid">'+e+"</div>")}function Cd(n,t){let e=ps[n.id];pi("line-number").textContent="0"+(zn.indexOf(n)+1)+"  /  "+e.tag,pi("line-time").textContent="\uC57D "+e.time+"\uCD08";let i=pi("line-bonus");i.hidden=!xa(n),i.innerHTML=se("medal")+Td(n),pi("line-name").textContent=e.title,pi("line-task").textContent=e.goal;let s=t.analog?"\uC2A4\uD2F1":"\uBC29\uD5A5\uD0A4",r;n.id==="mesa"?(r=t.options.reverse?"\uC544\uB798\uB85C \uAE09\uAC15\uD558 \xB7 \uC704\uB85C \uB2F9\uAE30\uAE30":"\uC704\uB85C \uAE09\uAC15\uD558 \xB7 \uC544\uB798\uB85C \uB2F9\uAE30\uAE30",r=s+" \uB05D\uAE4C\uC9C0 \xB7 "+r):r=e.first+(t.analog?"\uC73C\uB85C \uC2A4\uD2F1\uC744 \uC808\uBC18\uB9CC \uBC00\uACE0":" \uBC29\uD5A5\uD0A4\uB97C \uB204\uB974\uACE0")+" \uC2E0\uD638\uC5D0 \uB193\uC73C\uC138\uC694.",pi("line-tip").innerHTML=se(t.analog?"hand":"compass")+"<span>"+r+"</span>",pi("line-label-a").textContent=e.label?"\uC624\uB978\uCABD "+e.label:"\uAE09\uAC15\uD558",pi("line-label-b").textContent=e.label?"\uC67C\uCABD "+e.label:"\uB3D9\uAD74"}function Rd(n){let{line:t}=n.run,e=ps[t.id];n.panel.show("pause","\uC77C\uC2DC\uC815\uC9C0",e.title,"<p>"+e.goal+'</p><div class="line-links">'+mi("lines","\uAD6C\uAC04 \uC120\uD0DD","skim")+mi("home","\uC2DC\uC791 \uD654\uBA74","home")+"</div>","<footer>"+mi("retry","\uB2E4\uC2DC \uB3C4\uC804","retry")+mi("resume","\uACC4\uC18D\uD558\uAE30","play","primary")+"</footer>")}function X1(n){let{flight:t,run:e,lineReport:i}=n,{id:s,goal:r}=e.line,o=ps[s].label;if(e.won){let l=" "+_h(e.line);return i.improved&&i.prev?"\uC774\uC804 \uCD5C\uACE0 \uAE30\uB85D\uC5D0\uC11C "+(e.score-i.prev).toFixed(1)+l+(o?" \uB354 \uB0A0\uC558\uC2B5\uB2C8\uB2E4.":" \uB354 \uBE68\uB77C\uC84C\uC2B5\uB2C8\uB2E4."):e.tight?"\uC644\uC8FC\uC640 \uD55C\uACC4 \uB3C4\uC804\uC744 \uD568\uAED8 \uB2EC\uC131\uD588\uC2B5\uB2C8\uB2E4.":o?"\uC591\uCABD \uCD5C\uC18C \uAC04\uACA9\uC740 \uC624\uB978\uCABD "+e.rightGap.toFixed(2)+"\xA0m, \uC67C\uCABD "+e.leftGap.toFixed(2)+"\xA0m\uC785\uB2C8\uB2E4.":"\uB3D9\uAD74\uC5D0\uC11C \uAC00\uC7A5 \uAC00\uAE4C\uC6E0\uB358 \uC554\uBCBD\uACFC\uC758 \uAC04\uACA9\uC740 "+e.boreGap.toFixed(2)+"\xA0m\uC785\uB2C8\uB2E4."}if(e.timedOut)return"30\uCD08 \uC548\uC5D0 \uAD6C\uAC04\uC744 \uBE60\uC838\uB098\uC624\uC138\uC694. \uD06C\uAC8C \uB3CC\uC544\uAC08\uC218\uB85D \uC2DC\uAC04\uC774 \uBD80\uC871\uD574\uC9D1\uB2C8\uB2E4.";if(t.impact){if(s==="mesa")return-t.z<1300?"\uB3D9\uAD74 \uC55E \uC9C0\uBA74\uC5D0 \uB2FF\uC558\uC2B5\uB2C8\uB2E4. \uC870\uAE08 \uB354 \uB2A6\uAC8C \uAE09\uAC15\uD558\uD558\uC138\uC694.":t.impact.ny>.34?"\uBC14\uB2E5\uC5D0 \uB2FF\uC558\uC2B5\uB2C8\uB2E4. \uC870\uAE08 \uB354 \uC77C\uCC0D \uAE30\uC218\uB97C \uB4E4\uC5B4 \uBCF4\uC138\uC694.":t.impact.ny<-.34?"\uCC9C\uC7A5\uC5D0 \uB2FF\uC558\uC2B5\uB2C8\uB2E4. \uAE30\uC218\uB97C \uC870\uAE08 \uB354 \uB2A6\uAC8C \uB4E4\uC5B4 \uBCF4\uC138\uC694.":-t.z<1340?"\uAE09\uAC15\uD558 \uC2E0\uD638\uC5D0 \uB9DE\uCDB0 \uC2A4\uD2F1\uC744 \uB05D\uAE4C\uC9C0 \uBC00\uC5B4 \uC785\uAD6C\uB97C \uACA8\uB0E5\uD558\uC138\uC694.":"\uC88C\uC6B0\uB85C \uAE30\uC6B8\uC9C0 \uC54A\uAC8C \uCD9C\uAD6C\uB97C \uC815\uBA74\uC5D0 \uB450\uC138\uC694.";let l=t.impact.part==="left"||t.impact.part!=="right"&&t.terrainSide<0,h=l?"\uC870\uAE08 \uB354 \uC77C\uCC0D \uC624\uB978\uCABD\uC73C\uB85C \uAE30\uC6B8\uC5EC \uBCF4\uC138\uC694.":"\uC870\uAE08 \uB354 \uC77C\uCC0D \uC67C\uCABD\uC73C\uB85C \uAE30\uC6B8\uC5EC \uBCF4\uC138\uC694.";return(l?"\uC67C\uCABD":"\uC624\uB978\uCABD")+"\uC5D0 \uB2FF\uC558\uC2B5\uB2C8\uB2E4. "+h}if(s==="mesa")return e.right?e.left?"\uC18D\uB3C4\uAC00 \uBD80\uC871\uD569\uB2C8\uB2E4. \uAE09\uAC15\uD558\uD560 \uB54C \uC2A4\uD2F1\uC744 \uB05D\uAE4C\uC9C0 \uBBF8\uC138\uC694.":"\uB3D9\uAD74 \uC548\uC5D0\uC11C \uAE30\uC218\uB97C \uB4E4\uACE0 \uCD9C\uAD6C\uB97C \uD5A5\uD574 \uBE60\uC838\uB098\uC624\uC138\uC694.":"\uC785\uAD6C\uB97C \uB193\uCCE4\uC2B5\uB2C8\uB2E4. \uAE09\uAC15\uD558 \uC2E0\uD638\uC5D0 \uB9DE\uCDB0 \uCD5C\uB300\uD55C \uBAB8\uC744 \uC219\uC774\uC138\uC694.";let a=e.missed===1,c=Math.max(0,r-(a?e.right:e.left));return(a?"\uC624\uB978\uCABD ":"\uC67C\uCABD ")+o+" \uADFC\uC811 \uAC70\uB9AC\uAC00 "+(Math.ceil(c*10)/10).toFixed(1)+" m \uBD80\uC871\uD569\uB2C8\uB2E4. "+(a?"\uC624\uB978\uCABD":"\uC67C\uCABD")+"\uC5D0 \uB354 \uBD99\uC5B4 \uBCF4\uC138\uC694."}function Id(n){let{run:t,lineReport:e,flight:i}=n,s=t.line,r=ps[s.id],o=zn[(zn.indexOf(s)+1)%zn.length],a=t.tight?"\uD55C\uACC4 \uB3C4\uC804 \uC131\uACF5":t.won?e.improved&&e.prev?"\uCD5C\uACE0 \uAE30\uB85D \uACBD\uC2E0":"\uAD6C\uAC04 \uD1B5\uACFC":t.timedOut?"\uC2DC\uAC04 \uCD08\uACFC":i.impact?s.id==="mesa"?"\uC554\uBCBD \uCDA9\uB3CC":r.label+" \uCDA9\uB3CC":"\uBAA9\uD45C \uBBF8\uB2EC",c=_h(s),l=Number.isFinite(t.gap)&&t.gap<32?t.gap.toFixed(1)+" m":"\u2013",h=(p,_,y=!1)=>"<div><span>"+p+"</span><b>"+(y?se("check"):"")+_+"</b></div>",u=s.id==="mesa"?h("\uCD5C\uACE0 \uC18D\uB3C4",t.peak.toFixed(1)+" km/h",t.peak>=s.goal)+h("\uB3D9\uAD74 \uD1B5\uACFC",t.left&&t.right?"\uC131\uACF5":t.right?"\uC9C4\uC785":"\uBBF8\uC9C4\uC785",t.left&&t.right):h("\uC624\uB978\uCABD "+r.label,t.right.toFixed(1)+" m",t.right>=s.goal)+h("\uC67C\uCABD "+r.label,t.left.toFixed(1)+" m",t.left>=s.goal),f=t.won?'<button class="secondary" data-line="'+o.id+'">\uB2E4\uC74C \uAD6C\uAC04'+se("arrow")+"</button>":mi("lines","\uAD6C\uAC04 \uC120\uD0DD","skim"),d='<div class="line-score">'+(t.won?"<strong>"+t.score.toFixed(1)+"</strong> "+c:"<strong>"+(i.time-s.start).toFixed(2)+"</strong> \uCD08")+"<small>"+(e.best?"\uCD5C\uACE0 "+e.best.toFixed(1)+" "+c:r.label?"\uAC01 "+s.goal+" m \uC774\uC0C1":"\uBAA9\uD45C 200 km/h")+"</small></div>",g='<div class="line-links">'+(t.won?mi("lines","\uAD6C\uAC04 \uC120\uD0DD","skim"):"")+mi("replay","\uB9AC\uD50C\uB808\uC774","watch")+mi("home","\uC2DC\uC791 \uD654\uBA74","home")+"</div>",x=t.won?'<div class="line-bonus'+(t.tight?" earned":"")+'">'+se("medal")+"<span>"+(t.tight?"\uB2EC\uC131":"\uD55C\uACC4 \uB3C4\uC804")+" \xB7 "+Td(s)+"</span></div>":"",m='<div id="line-result" data-win="'+t.won+'">'+d+'<div class="line-marks">'+u+h("\uCD5C\uC18C \uAC04\uACA9",l)+h(r.label?"\uCD5C\uACE0 \uC18D\uB3C4":"\uBE44\uD589 \uC2DC\uAC04",r.label?Math.round(t.peak)+" km/h":(i.time-s.start).toFixed(2)+" \uCD08")+"</div><p>"+X1(n)+"</p>"+x+g+"</div>";n.panel.show("results",a,r.title+" &nbsp; / &nbsp; "+r.tag,m,"<footer>"+mi("retry","\uB2E4\uC2DC \uB3C4\uC804","retry","primary")+f+"</footer>",!1),pi("retry").focus({preventScroll:!0})}function Pd(n,t){let{goal:e,id:i}=n.line,s=i==="mesa";!n.markA&&(s?n.peak>=e:n.right>=e)&&(t.event({type:"line",side:s?0:1}),n.markA=!0),!n.markB&&(s?n.left&&n.right:n.left>=e)&&(t.event({type:"line",side:s?0:-1}),n.markB=!0),s&&n.right&&!n.entered&&(t.event({type:"pass",side:0}),n.entered=!0)}var Fn=15,Ld=.48,ms=["x","y","z","pitch","bank","yaw","tuck","flare","opening","brake","v","clearance","phaseTime","g"],Mh=[64,8,8,1e4,1e4,1e4,3e4,3e4,3e4,3e4,256,16,250,1024],Dd=["exit","flight","opening","canopy","landed"],Fe=ms.length+1;function kd(n,t,e){let i=e*Fe;t[i]=Dd.indexOf(n.phase);for(let s=0;s<ms.length;s++){let r=Math.round(n[ms[s]]*Mh[s]),o=t.BYTES_PER_ELEMENT===2?32768:2147483648;if(!Number.isFinite(r)||r>=o||r<-o)throw Error("Out of range "+ms[s]+" at "+n.time);t[i+1+s]=r}}function zd(n,t,e){let i=$(t*Fn,0,n.length/Fe-1),s=Math.floor(i)*Fe,r=Math.min(n.length-Fe,s+Fe),o=i-Math.floor(i);e.time=t,e.phase=Dd[n[s]];for(let a=0;a<ms.length;a++)e[ms[a]]=ms[a]==="phaseTime"&&n[s]!==n[r]?n[s+1+a]/Mh[a]+o/Fn:At(n[s+1+a],n[r+1+a],o)/Mh[a];return e}function va(n,t,e,i){if(!n||!e||t.phase==="ready"||t.phase==="crashed"||t.phase==="landed"||t.time+Ld>=n.length/(Fn*Fe))return null;zd(n,t.time+Ld,i);let s=i.x-t.x,r=i.y-t.y,o=i.z-t.z,a=Math.sqrt(s*s+r*r+o*o),c=i.opening>.15?9:2.4;return i.opacity=O((a-c)/Math.max(1,c))*(1-O((a-140)/95))*(1-O((i.time-(n.length/(Fn*Fe)-2))/1.5)),i.opacity>.005?i:null}var Bi=26;function ya(n,t,e){if(!t||t.time<1.7||t.phase!=="flight")return 0;let i=O((t.time-1.7)/1.6)*t.opacity;for(let s=0;s<Bi;s++){let r=s/(Bi-1),o=t.time-r*.32,a=$(o*Fn,0,n.length/Fe-1),c=a|0,l=c*Fe,h=Math.min(n.length-Fe,l+Fe),u=a-c,f=o*4.5+s*.35,d=Math.sin(f*.68+o*5.45)*r,g=At(n[l+5],n[h+5],u)/1e4,x=At(n[l+6],n[h+6],u)/1e4,m=At(n[l+4],n[h+4],u)/1e4,p=.49+.05*Math.sin(f)+.62*d,_=.94+.35*r,y=e[s];y.x=At(n[l+1],n[h+1],u)/64+p*Math.cos(g)-_*Math.sin(x),y.y=At(n[l+2],n[h+2],u)/8-p*Math.sin(g)-_*Math.sin(m)+.61*r+.38*Math.sin(1.67*f)*r,y.z=At(n[l+3],n[h+3],u)/8+_*Math.cos(m),y.size=(.115+r*.62)*(.96+.16*Math.sin(f*1.94)),y.alpha=i*(.4+.13*Math.sin(f*1.1))*(1-O(r))*.54}return Bi}var _a=()=>Array.from({length:Bi},()=>({})),bh=[[[23.75,25.95,27.45]],[[22.45,25.64,27.15]],[[14.5,17.28,18.7]],[[27.85,30.7,31.95]],[[24.35,27.55,29.85]],[[18.35,21.45,23.75]],[[14.85,17.75,19.05],[26.8,28.4,30.8]],[[28.25,31.42,33.6]]];function Ud(n,t,e){if(!n.guide)return null;let i=bh[n.theme];if(!i)return null;for(let s=0;s<i.length;s++){let r=i[s];if(t<r[0]-1.15||t>=r[2]+.68)continue;zd(n.guide,t,e);let o=t<r[0]?-1:t<r[1]?0:t<r[2]?1:2;return e.action=o===-1?"ready":o===0?"up":o===1?"down":"release",e.remaining=o===2?0:(r[o+1]-t)/(o===-1?1.15:r[o+1]-r[o]),e}return null}var Fd=n=>"wing.dive.wingman.v1."+n,wh=Fe+1,Sh=Fn*150,Ma=n=>n*Fe;function q1(n){let t=new Uint8Array(n.buffer,n.byteOffset,n.byteLength),e="";for(let i=0;i<t.length;i+=8192)e+=String.fromCharCode(...t.subarray(i,i+8192));return btoa(e)}function Nd(n,t,e){if(!n.landing||n.impact||!Number.isFinite(n.nearDistance)||n.nearDistance<1||e&&n.nearDistance<=e.near||!t.length||t.impact||t.times[0]!==0||t.duration<n.airTime||!(n.airTime>2.5&&n.airTime<=150))return null;let i=Math.min(Sh,1+Math.floor(n.airTime*Fn)),s=new Int32Array(i*wh),r=s.subarray(0,Ma(i)),o=s.subarray(Ma(i)),a={wind:{}};for(let h=0;h<i;h++){if(t.sample(h/Fn,a),a.phase!=="exit"&&a.phase!=="flight"&&a.phase!=="opening"||!Number.isFinite(a.nearDistance))return null;try{kd(a,r,h)}catch{return null}o[h]=Math.round(Math.min(n.nearDistance,a.nearDistance)*100)}let c=n.nearDistance;o[i-1]=Math.round(c*100);let l=!1;try{localStorage.setItem(Fd(n.world.theme),JSON.stringify({near:c,data:q1(s)})),l=!0}catch{}return{near:c,course:r,distance:o,saved:l}}function Od(n){let t=di(Fd(n),null);if(!t||!Number.isFinite(t.near)||t.near<1||typeof t.data!="string"||t.data.length>Math.ceil(Sh*wh*Int32Array.BYTES_PER_ELEMENT/3)*4)return null;try{let e=atob(t.data),i=e.length/(wh*4);if(!Number.isInteger(i)||i<2*Fn||i>Sh)return null;let s=new Uint8Array(e.length);for(let c=0;c<e.length;c++)s[c]=e.charCodeAt(c);let r=new Int32Array(s.buffer),o=r.subarray(0,Ma(i)),a=r.subarray(Ma(i));if(a[i-1]!==Math.round(t.near*100)||o[0]!==0||a[0]!==0)return null;for(let c=0;c<i;c++){let l=c*Fe;if(o[l]<0||o[l]>2||Math.abs(o[l+1])>64e4||Math.abs(o[l+2])>8e4||Math.abs(o[l+3])>8e4||c&&a[c]<a[c-1])return null;for(let h=4;h<Fe;h++)if(Math.abs(o[l+h])>(h===6?2e6:2e5))return null}return{near:t.near,course:o,distance:a,saved:!0}}catch{return null}}function Bd(n,t){let e=n.distance,i=$(t*Fn,0,e.length-1),s=Math.floor(i);return At(e[s],e[Math.min(s+1,e.length-1)],i-s)/100}var Hd="wing.dive.achievements.v1",Vd=[420,210,110,165,200,330,210,100],ba=25,gs=n=>Vd[n]||Vd[0],Th=n=>Un({theme:n}).length,Jr=n=>(n&1)+(n>>1&1)+(n>>2&1),Eh=n=>!!n.landing&&n.landing.error<=ba&&n.landing.vertical<=4.5,$r=n=>{let t=n.world.theme;return+(n.passes>=Th(t))|(n.nearDistance>=gs(t)?2:0)|(Eh(n)?4:0)};function Gd(){let n=di(Hd,{});return typeof n=="object"&&!Array.isArray(n)?n:{}}function xs(n,t=Gd()){let e=t?.[n]||{};return{mask:Number.isInteger(e.mask)?e.mask&7:0,speed:Number.isFinite(e.speed)&&e.speed>0?e.speed:0,perfect:e.perfect===!0}}function Wd(n){let t=n.world.theme,e=Gd(),i=xs(t,e),s=$r(n),r=n.landing?s&~i.mask:0;return n.landing&&(e[t]={mask:s|i.mask,speed:Math.max(n.bestPass||n.passSpeed||0,i.speed),perfect:i.perfect||s===7},ds(Hd,e)),{mask:s,added:r,previous:i}}function Xd(n){let t=n.world.spans;if(t){for(let e of t)if(n.z>e.z+e.depth/2&&!(n.passMask&1<<e.id))return e}return null}function Ah(n){n.terrainDistance<=10?(n._line=n.nearDistance-n._lineStart,n._latest=n.time,n._edge=n.terrainSide):n._line>0&&n.time-n._latest>.36?(n._line>=80&&n._event("line",{length:n._line,side:n._edge}),n._lineStart=n.nearDistance,n._line=0):n._line||(n._lineStart=n.nearDistance),!n._reached&&n.nearDistance>=gs(n.world.theme)&&(n._reached=!0,n._event("goal",{length:gs(n.world.theme)})),n.previousNear>0&&!n._record&&n.nearDistance>=n.previousNear+1&&(n._record=!0,n._event("record",{length:n.nearDistance,side:n.terrainSide}))}var nr=9.80665,ce=1/120,Yd=90,Y1=-.343,Ch=4.3,Zd=.68/Ch,ir=n=>1-Math.exp(-n*ce),Z1=ir(13.5),qd=ir(8.5),J1=ir(7.55),$1=ir(4.25),K1=ir(10.5),j1=ir(1.7);function Jd(n,t,e,i=4.05,s=7.1){n.rollRate+=($((t-n.bank)*s,-i,i)-n.rollRate)*e,n.bank+=n.rollRate*ce}function wa(n){let t=n.wind;n.ux=n.vx-t.x,n.uy=n.vy-t.y,n.uz=n.vz-t.z;let e=Math.sqrt(n.ux*n.ux+n.uz*n.uz);n.v=Math.sqrt(e*e+n.uy*n.uy),n.airPath=Math.atan2(n.uy,e),n.airForward=e,n.airYaw=e>.1?Math.atan2(n.ux,-n.uz):n.yaw;let i=n.airYaw-n.yaw;n.slip=Math.atan2(Math.sin(i),Math.cos(i))}function $d(n,t,e,i){let s=Math.cos(n.airPath),r=Math.sin(n.airPath),o=Math.sin(n.airYaw),a=Math.cos(n.airYaw),c=t*Math.cos(n.bank),l=t*Math.sin(n.bank),h=Math.sin(n.slip),u=l-i*$(3.8*h,-.78,.78);n.yaw+=ce*(l/Math.max(3,n.airForward)+h*.09*O((n.v-8)/22)),e+=i*h*h;let f=-c*r-e*s;n.ax=f*o+u*a,n.ay=c*s-e*r-nr,n.az=-f*a+u*o,n.g=Math.sqrt(c*c+u*u+e*e)/nr}function Q1(n,t,e){let i=O((n.v-4)/13),s=e*(.75+.25*Math.abs(e));Jd(n,s*1.22*i,Z1);let r=(Y1-n.airPath)*(n.assist?2.15:1.52),o=(1-Math.cos(n.bank))*(n.assist?.87:.55),a=$(.68+r+o,.31,1.85),c=.095+.2*O((-n.airPath-.9)/.55);a=At(a,c,n.tuck*(1.45-.45*n.tuck)),n.pressure=Math.max(n.pressure,O((n.v-28)/10));let l=O((40-n.v)/10)*n.pressure,h=1.8+.95*Math.max(l,.87*n.separation);a=At(a,h,n.flare);let u=3.35*nr/Math.max(.01,t);n.aoa+=(Math.min(a,u)/Ch-n.aoa)*J1;let f=O((n.aoa-.436)/.13);n.separation+=(f-n.separation)*$1;let d=At(n.aoa*Ch,.45,n.separation),g=1+1.12*O((d-.68)/1.12),x=.121*g+.264*d*d/g+.18*(1-i)+.72*n.separation+.018*n.tuck;n.pitch=At(-.72*O(n.time/.9),n.airPath+n.aoa,O((n.time-.6)/.92)),n.suitLift=d*i,n.suitDrag=x,$d(n,t*n.suitLift,t*x,t)}var Kr=.51,Rh=10.55,Kd=n=>1.225*(1-225577e-10*$(n,-300,9e3))**4.25588;function jd(n){return Math.sin(Kr)*Math.sqrt(2*Yd*nr*Math.cos(Kr)/(Kd(n)*Rh))}function tg(n,t,e){let i=n.opening,s=O((i-.35)/.65);Jd(n,e*.65*s,K1,1.85,4.25),n.brake+=(n.flare-n.brake)*j1;let r=n.flare*s,o=n.tuck*s,a=-Kr-.21*o-.24*(1-Math.cos(n.bank))+.29*(r-n.brake),c=1+.99*r+.55*n.brake-.49*o,l=Rh*c*$(1+1.75*(a-n.airPath),.42,2.1),h=Rh*c*Math.tan(-a),u=At(n.suitLift,l,i),f=At(n.suitDrag,h,i),d=Math.min(t*f,nr*(.6+3.15*O(i*4))),g=Math.min(t*u,nr*(1.15+1.5*s));n.pitch=At(n.airPath+n.aoa,-.08+.14*r-.15*o,i),$d(n,g,d,t)}function Sa(n,t,e){let s=.5*Kd(n.y)*n.v*n.v/Yd;n.tuck+=(Math.max(0,-e)-n.tuck)*qd,n.flare+=(Math.max(0,e)-n.flare)*qd,n.phase==="opening"||n.phase==="canopy"?tg(n,s,t):Q1(n,s,t)}function Qd(n,t,e,i){let s=[],r=-1/0;for(let o=0;o<i.length;o++){let[a,c]=i[o],[l,h]=i[(o+1)%i.length],u=l-a,f=h-c,d=u*u+f*f;d<1e-14||(r=Math.max(r,c),s.push({x:a,y:c,a:u,c:f,inv:1/d,xmin:Math.min(a,l),xmax:Math.max(a,l),ymin:Math.min(c,h),ymax:Math.max(c,h)}))}return{b:n,z:t,half:e*.5,high:r,edges:s}}function tp(n){let t=[];for(let e of Un(n)){let i=n.water-200,s=2*e.radius+e.pier,r=[[-e.half,i]],o=(e.count-1)/2;for(let c=-o;c<=o;c++){let l=s*c;r.push([l-e.radius,i]);for(let h=0;h<=$n;h++){let{u,y:f}=Ks(e,c,h);r.push([u,f])}r.push([l+e.radius,i])}r.push([e.half,i]);let a=e.style==="rock"?Math.ceil(e.half):1;for(let c=0;c<=a;c++){let l=e.half*(1-2*c/a);r.push([l,Kn(e,l)])}if(t.push(Qd(e,e.z,e.depth,r)),e.style!=="rock"){let c=e.y+e.top;for(let l of[-1,1])t.push(Qd(e,e.z+l*(e.depth-$s)*.5,$s,[[-e.half,c],[e.half,c],[e.half,c+An],[-e.half,c+An]]))}}return t}function ep(n,t,e){if(Math.abs(t)>n.b.half||e>n.high)return!1;let i=!1;for(let s of n.edges)t<s.xmin||t>=s.xmax||e<s.y+(t-s.x)*s.c/s.a&&(i=!i);return i}function Ih(n,t,e,i,s,r){n.t=e,n.kind=t.style==="rock"?"arch":"bridge";let o=Math.sqrt(i*i+s*s+r*r);n.nx=o?i/o:0,n.ny=o?s/o:1,n.nz=o?r/o:0}function eg(n,t,e,i,s,r,o,a,c,l,h){i-=n.x,s-=n.y;let u=(i*n.a+s*n.c)*n.inv,f=(o*n.a+a*n.c)*n.inv,d=0;for(let g=0;g<5;g++){let x=Math.min(1,h.t);if(f){let z=-u/f,V=(1-u)/f;z>d&&z<x&&(x=z),V>d&&V<x&&(x=V)}if(c){let z=(-e-r)/c,V=(e-r)/c;z>d&&z<x&&(x=z),V>d&&V<x&&(x=V)}let m=(d+x)*.5,p=$(u+f*d),_=u+f*m,y=_>0&&_<1?f:0,v=r+c*d,w=i+o*d-p*n.a,S=s+a*d-p*n.c,E=v-$(v,-e,e),R=o-y*n.a,b=a-y*n.c,M=Math.abs(r+c*m)<e?0:c,A=w*w+S*S+E*E-l*l,L=w*R+S*b+E*M,D=R*R+b*b+M*M,k=L*L-D*A,U=Number.EPSILON*8*(Math.abs(D*A)+L*L);if(A<=1e-13||L<0&&k>=-Math.max(1e-14,U)){let z=A<=1e-13?0:A/(-L+Math.sqrt(Math.max(0,k)));if(z<=x-d+1e-11){let V=Math.min(x,d+z);V<h.t&&(l>1e-7?Ih(h,t,V,w+R*z,S+b*z,E+M*z):Ih(h,t,V,-R,-b,-M));return}}if(x>=1||x>=h.t)return;d=x}}function Ta(n,t,e,i,s,r,o,a,c){for(let l=0;l<n.length;l++){let h=n[l],u=h.half,f=h.b;if(Math.min(i,o)-a>h.z+u||Math.max(i,o)+a<h.z-u||Math.min(e,r)-a>h.high)continue;let d=t-f.x,g=i-h.z,x=s-t,m=r-e,p=o-i,_=Math.min(d,s-f.x)-a,y=Math.max(d,s-f.x)+a;if(_>f.half||y<-f.half)continue;let v=g>=0?1:-1,w=Math.abs(g)<=u+a?0:(v*(u+a)-g)/p;if(w>=0&&w<=1&&w<c.t&&ep(h,d+x*w,e+m*w)&&Ih(c,f,w,0,0,v),c.t===0)return;let S=Math.min(e,r)-a,E=Math.max(e,r)+a;for(let R of h.edges)_>R.xmax||y<R.xmin||S>R.ymax||E<R.ymin||eg(R,f,u,d,e,g,x,m,p,a,c)}}function np(n,t){for(let e=0;e<n.length;e++){let i=n[e],s=t.x-i.b.x,r=t.y,o=-t.n-i.z,a=o-$(o,-i.half,i.half),c=a*a;if(c>=t.best)continue;let l=t.best,h=0;if(ep(i,s,r))l=c;else for(let u of i.edges){let f=$(((s-u.x)*u.a+(r-u.y)*u.c)*u.inv),d=u.x+f*u.a-s,g=u.y+f*u.c-r,x=c+d*d+g*g;x<l&&(l=x,h=d)}l<t.best&&(t.best=l,t.east=h,t.north=a)}}function ip(n,t){let e=n.world.spans;if(e)for(let i=0;i<e.length;i++){let s=e[i],r=1<<s.id;if(n.passMask&r)continue;let o=s.z+s.depth*.5,a=s.z-s.depth*.5-1.4;if(n.z>o){n._entered&=~r;continue}let c=n.x-s.x,l=2*s.radius+s.pier,h=Math.round(c/l),u=c-l*h;t>o&&Math.abs(h)<s.count/2&&Math.abs(u)<s.radius&&n.y<s.y+5&&(n._entered|=r),n._entered&r&&n.z<=a&&t>a&&(n._entered&=~r,n.passMask|=r,n.passes++,n.passSpeed=n.v,n.bestPass=Math.max(n.v,n.bestPass),n.passTime=n.time,n._event("pass",{id:s.id,style:s.style,speed:n.v,side:$(u/s.radius,-1,1),passes:n.passes,total:e.length}))}}var xe=32,Wt=xe+1,Aa=Wt*Wt,Ph=526,ng=-8192,ig=-4096,sg=16384;function rg(){let n=[];function t(i,s,r){let o=Math.max(0,Math.abs(i+r*.5)-r*.5),a=s+r;if(o<16&&a>-12&&s<30&&r>8||o<48&&a>-16&&s<64&&r>16||o<128&&a>-32&&s<160&&r>32||o<240&&a>-96&&s<320&&r>64||o<448&&a>-128&&s<2048&&r>128||o<832&&a>-256&&s<2816&&r>256||o<1800&&a>-768&&s<4608&&r>512||o<3328&&a>-1024&&s<5632&&r>1024||r>2048){let l=r*.5;return{x:i+l,z:s+l,c:[t(i,s,l),t(i+l,s,l),t(i,s+l,l),t(i+l,s+l,l)]}}let c={x:i,z:s,size:r,id:n.length,step:r/xe,offset:n.length*Aa};return n.push(c),c}let e=t(ng,ig,sg);if(n.length!==Ph)throw Error("Survey format mismatch");return{root:e,leaves:n}}function sp(n,t,e){let i=n;for(;i.c;)i=i.c[(t>=i.x?1:0)+(e>=i.z?2:0)];return i}var Qn=Ph*Aa,sr=class{constructor(t){Object.assign(this,rg()),this.dem=t}tile(t,e){return sp(this.root,t,e)}ground(t,e){let i=-e,s=sp(this.root,t,i),r=this.dem,o=Math.max(0,Math.min(xe,(t-s.x)/s.step)),a=Math.max(0,Math.min(xe,(i-s.z)/s.step)),c=Math.min(xe-1,o|0),l=Math.min(xe-1,a|0),h=o-c,u=a-l,f=s.offset+l*Wt+c;return h+u<1?r[f]+h*(r[f+1]-r[f])+u*(r[f+Wt]-r[f]):r[f+Wt+1]+(1-h)*(r[f+Wt]-r[f+Wt+1])+(1-u)*(r[f+1]-r[f+Wt+1])}},Ea=Qn*2;function rp(n,t){let e=new Float32Array(Qn),i=Ea+Qn+8+Ph*4,s=n[1]===3?(n[6]+256*n[7])*Fe:0;if(n.length!==i+2*s||n[0]!==87||n[1]!==2&&n[1]!==3||n[2]!==t)throw Error("Invalid relief "+t);let r=new DataView(n.buffer,n.byteOffset+8+Ea+Qn);for(let a=0;a<Qn;a++){let c=a%Aa,l=0;c!==0&&(c<Wt?l=e[a-1]:c%Wt===0?l=e[a-Wt]:l=e[a-1]+e[a-Wt]-e[a-1-Wt]);let h=n[8+a]+(n[8+Qn+a]<<8)<<16>>16;c||(l=r.getFloat32(a/Aa*4,!0)),e[a]=l+h*.03125}let o=null;if(s){let a=n.byteOffset+i;a%2?(o=new Int16Array(s),new Uint8Array(o.buffer).set(n.subarray(i))):o=new Int16Array(n.buffer,a,s)}return{dem:e,guide:o,shade:n.subarray(8+Ea,8+Ea+Qn)}}function Ca(n,t){return n.ground=t.ground.bind(t),n.relief=t,n}var Ia=32,Ra=10,og=5,op=new WeakMap;function ag(n){let t=op.get(n);if(t)return t;t=new Float32Array(n.leaves.length*32);for(let e of n.leaves){let i=e.id*32;for(let s=0;s<xe;s+=8)for(let r=0;r<xe;r+=8){let o=1/0,a=-1/0,c=e.offset+s*Wt+r;for(let l=0;l<=8;l++,c+=Wt)for(let h=0;h<=8;h++){let u=n.dem[c+h];o=Math.min(o,u),a=Math.max(a,u)}t[i++]=o,t[i++]=a}}return op.set(n,t),t}function cp(n,t,e,i){let s=t*t+e*e+i*i;s<n.best&&(n.best=s,n.east=-t,n.north=-i)}function Lh(n,t,e,i,s,r,o){let a=$((t*s+e*r+i*o)/(s*s+r*r+o*o));cp(n,t-a*s,e-a*r,i-a*o)}function ap(n,t,e,i,s,r,o){let a=r/s,c=o/s,l=(e-t*a-i*c)/(1+a*a+c*c),h=(t+l*a)/s,u=(i+l*c)/s;if(h>=0&&u>=0&&h+u<=1){cp(n,-l*a,l,-l*c);return}u<0&&Lh(n,t,e,i,s,r,0),h<0&&Lh(n,t,e,i,0,o,s),h+u>1&&Lh(n,t-s,e-r,i,-s,o-r,s)}function jr(n,t){if(n.c){let x=n.x-t.x,m=n.z-t.n,p=(x<=0?1:0)+(m<=0?2:0);jr(n.c[p],t),x*x<t.best&&jr(n.c[p^1],t),m*m<t.best&&jr(n.c[p^2],t),x*x+m*m<t.best&&jr(n.c[p^3],t);return}let e=n.step,i=t.x-n.x,s=t.n-n.z,r=t.y,o=t.dem,a=t.table,c=n.id*32,l=8*e,h=Math.sqrt(t.best),u=Math.max(0,Math.floor((i-h)/l)),f=Math.min(3,Math.floor((i+h)/l)),d=Math.max(0,Math.floor((s-h)/l)),g=Math.min(3,Math.floor((s+h)/l));for(let x=d;x<=g;x++)for(let m=u;m<=f;m++){let p=c+(x*4+m)*2,_=Math.max(m*l-i,i-(m+1)*l,0),y=Math.max(x*l-s,s-(x+1)*l,0),v=Math.max(a[p]-r,r-a[p+1],0);if(!(_*_+y*y+v*v>=t.best))for(let w=x*8;w<x*8+8;w++){let S=s-w*e,E=Math.max(-S,S-e,0),R=E*E;if(R>=t.best)continue;let b=n.offset+w*Wt+8*m;for(let M=m*8;M<m*8+8;M++,b++){let A=i-M*e,L=Math.max(-A,A-e,0),D=L*L+R;if(D>=t.best)continue;let k=o[b],U=o[b+1],z=o[b+Wt],V=o[b+Wt+1],N=Math.max(Math.min(k,U,z,V)-r,r-Math.max(k,U,z,V),0);D+N*N>=t.best||(ap(t,A,r-k,S,e,U-k,z-k),ap(t,A-e,r-V,S-e,-e,z-V,U-V))}}}}function lp(n){let t=n.world.relief;n.terrainDistance=Ia,n.terrainSide=0,n.closestDistance=1/0,n.closestTime=0,n.wallTime=n._wallStart=n._wallTime=n._wallSide=n._wallUntil=0,n.wallGap=n._wallGap=1/0,n.nearDistance=0,n._proximity=t?.leaves?{dem:t.dem,table:ag(t),wait:0,valid:!1}:null}function hp(n){let t=n._proximity;if(!t||n.time<2.5||n.phase!=="flight"||t.wait-- >0)return;t.wait=og-1;let e=n.terrainDistance;t.x=n.x,t.y=n.y,t.n=-n.z,t.east=t.north=0,t.best=Ia*Ia,jr(n.world.relief.root,t),n.y-n.world.water<Math.sqrt(t.best)&&(t.best=Math.max(0,n.y-n.world.water)**2,t.east=t.north=0),n.world.spanHulls&&np(n.world.spanHulls,t),n.world.sandstone&&n.world.sandstone.nearest(t),n.world.theme===3&&n.world.contacts?.nearTower(t);let i=n.terrainDistance=Math.sqrt(t.best);if(n.terrainSide=$((t.east*Math.cos(n.yaw)-t.north*Math.sin(n.yaw))/Math.max(i,.1),-1,1),n.passes===n.world.spans?.length&&n.passes&&n.time>n.passTime+1.8&&(i<=Ra&&Math.abs(n.terrainSide)>.58&&(n._wallStart||(n._wallStart=n.time),i<n._wallGap&&(n._wallSide=n.terrainSide,n._wallGap=i,n._wallTime=n.time),n._wallUntil=n.time+.21),n._wallStart&&n.time>n._wallUntil&&(n._wallUntil-n._wallStart>=.39&&n._wallGap<n.wallGap&&(n.wallTime=n._wallTime,n.wallGap=n._wallGap,n._event("line",{gap:n.wallGap,side:n._wallSide})),n._wallStart=0,n._wallGap=1/0)),i<Ia&&i<n.closestDistance&&(n.closestDistance=i,n.closestTime=n.time),t.valid&&Math.min(i,e)<Ra){let s=Math.max(i,e)<=Ra?1:(Ra-Math.min(i,e))/Math.abs(i-e);n.nearDistance+=(n.distance-t.distance)*s}t.valid=!0,t.distance=n.distance}function Qr(n,t){let e=n.phase==="canopy"||n.phase==="landed"?1:n.opening||0,i=O((e-.035)/.82),s=O((e+.035)/.91),r=O(e/.925),o=n.phase==="landed"||n.phase==="crashed",a=n.phaseTime??0,c=o?O((a-.08)/1.72):0,l=n.phase==="opening"?O((a-.09)/.72):1,h=(n.bank||0)*.65*(1-c)*i;return t.sin=Math.sin(h),t.cos=Math.cos(h),t.x=-c*1.28,t.y=(.24+l*(1.8+4.55*s))*(1-c)-.846*c,t.z=(.08+l*(3.5-3.64*s))*(1-c)+5.56*c,t.arc=(.16+1.14*r)*(1-c),t.half=(.118+3.582*r)*(1-c*.29),t.chord=.14+3.06*O((e-.01)/.64),t.air=r,t.fold=c,t.line=l,t}var cg={};function Pa(n,t,e){let i=Qr(n,cg),s=i.x+i.half*t,r=t*t,o=i.y-i.arc*r*(.69+.31*r),a=i.cos*s+i.sin*o,c=Math.cos(n.yaw||0),l=Math.sin(n.yaw||0);return e.x=n.x+c*a-l*i.z,e.y=n.y+i.cos*o-i.sin*s,e.z=n.z+l*a+c*i.z,e}var up=170,fp=.85,lg=Object.freeze([]),dp=["x","y","z","yaw","pitch","bank","airPath","path","rollRate","g","v","tuck","flare","brake","opening","time","phaseTime"];function Dh(n,t,e,i){if(Math.abs(t)<1e-10)return 1;let s=(n+t*e)/i,r=t>0?Math.floor(s)+1:Math.ceil(s)-1;return Math.max(e,(r*i-n)/t)}function hg(n,t,e,i,s,r,o,a){let c=s-t,l=r-e,h=o-i,u=0,f=1;if(n.relief)for(;u<1;){let d=u+1e-7,g=n.relief.tile(t+c*d,-i-h*d).step;f=Math.min(1,Dh(t,c,d,g),Dh(i,h,d,g),Dh(t-i,c-h,d,g));let x=f===1?a:n.height(t+c*f,i+h*f);if(e+l*f<=x)break;if(f>=1)return 2;u=f}else if(.5*(e+r)<=n.height(.5*(t+s),.5*(i+o)))f=.5;else if(r<=a)u=.5;else return 2;for(let d=0;d<11;d++){let g=(u+f)*.5;e+l*g<=n.height(t+c*g,i+h*g)?f=g:u=g}return f}function pp(n,t,e){return n.wet?n.wet(t,e):Number.isFinite(n.water)?n.ground?n.ground(t,e)<n.water:n.height(t,e)<=n.water:!1}var vs=class{constructor(t,e={}){this.world=t,this.autoDeploy=e.autoDeploy!==!1,this.assist=e.assist!==!1;let i=t.exit;this.x=i.x,this.y=i.y+1,this.z=i.z,this.yaw=i.yaw||0,this.pitch=this.bank=this.path=this.airPath=this.rollRate=0,this.airForward=this.slip=0,this.airYaw=this.yaw,this.vx=this.vy=this.vz=this.v=this.vertical=this.horizontal=this.glide=0,this.ax=this.ay=this.az=this.ux=this.uy=this.uz=0,this.wind={x:0,y:0,z:0},this.phase="ready",this.phaseTime=this.time=this.airTime=this.distance=this.heightLoss=this.maxSpeed=0,this.clearance=1,this.minClearance=1/0,this.tuck=this.flare=this.opening=this.brake=this.separation=this.pressure=0,this.aoa=Zd,this.suitLift=this.suitDrag=0,this.stalled=!1,this.g=1,this.landing=this.impact=null,this._events=[],this._fraction=0,this._previousPose={},this._visiblePose=Object.create(this),this._solid={},this._hit={},this._points=Array.from({length:12},()=>({active:!1,x:0,y:0,z:0,r:0})),this._canopyPoint={},this._basis={},this._wing={},this.passMask=this._entered=this.passes=this.bestPass=this.passSpeed=this.passTime=0,lp(this)}popEvents(){if(!this._events.length)return lg;let t=this._events;return this._events=[],t}_event(t,e){this._events.push({type:t,time:this.time,...e})}_phase(t){this.phase=t,this.phaseTime=0}start(){return this.phase!=="ready"?!1:(this._phase("exit"),this.vx=Math.sin(this.yaw)*5.4,this.vz=-Math.cos(this.yaw)*5.4,this.vy=.52,this._sample(),this._event("exit"),!0)}deploy(t=!1){return this.phase!=="flight"?!1:(this._phase("opening"),Number.isFinite(this.minClearance)||(this.minClearance=this.clearance),this.tuck=this.flare=0,this.stalled=!1,this._event("deploy",{auto:t,altitude:this.clearance,speed:this.v}),!0)}update(t,e=0,i=0,s=null){if(!(t>0)||!Number.isFinite(t)||this.phase==="ready")return;if(this.landing||this.impact){this.phaseTime+=t;return}let r=this._fraction+t/ce,o=Math.floor(r+1e-10);this._fraction=r-o,e=$(e,-1,1),i=$(i,-1,1);for(let a=0;a<o;a++){if(a===o-1){let c=this._previousPose;c.phase=this.phase;for(let l of dp)c[l]=this[l]}if(this._step(e,i),s&&s(this)){this._fraction=0,this._previousPose.phase=null;break}if(this.landing||this.impact){this.phaseTime+=(r-a-1)*ce,this._fraction=0;break}}}display(t=this._fraction){let e=this._previousPose;if(e.phase!==this.phase||this.impact||this.landing)return this;let i=this._visiblePose,s=$(t);for(let r of dp)i[r]=At(e[r],this[r],s);return i.clearance=i.y-this.world.height(i.x,i.z),i}_sample(){this.world.wind?.(this.x,this.y,this.z,this.time,this.wind),wa(this),this.horizontal=Math.sqrt(this.vx*this.vx+this.vz*this.vz),this.vertical=-this.vy,this.path=Math.atan2(this.vy,this.horizontal),this.glide=this.vertical>0?this.horizontal/this.vertical:0,this.maxSpeed=Math.max(this.maxSpeed,this.v),this.heightLoss=this.world.exit.y+1-this.y}_auto(){let t=this.world,e=t.lz;if(!this.autoDeploy||!e||this.y>e.y+up+24||this.clearance>up||this.vy>=0)return!1;let i=this.y-this.clearance;if(Math.abs(i-e.y)>26||pp(t,this.x,this.z))return!1;let{x:s,z:r}=this,o=this.y-e.y;if(this.passes&&o>88&&this.clearance>88&&this.vertical<22&&Math.abs(this.bank)<.25){let a=e.x-s,c=e.z-r,l=(a*this.vx+c*this.vz)/Math.max(this.horizontal,1);if(Math.abs(a*this.vz-c*this.vx)/Math.max(this.horizontal,1)<115&&l<570&&Math.hypot(a,c)>1.88*o+52&&l>100&&Math.abs(t.height(s+this.vx,r+this.vz)-i)<12)return!1}return Math.abs(t.height(s+9,r)-i)<2.1&&Math.abs(t.height(s-9,r)-i)<2.1&&Math.abs(t.height(s,r+9)-i)<2.1&&Math.abs(t.height(s,r-9)-i)<2.1}_step(t,e){this.phase==="flight"&&this._auto()&&this.deploy(!0),this.phase==="opening"&&(this.opening=O((this.phaseTime-.35)/1.95),this.opening>=1&&(this._phase("canopy"),this._event("canopy",{altitude:this.clearance,speed:this.v}))),Sa(this,t,e);let i=this.x+(this.vx+.5*this.ax*ce)*ce,s=this.y+(this.vy+.5*this.ay*ce)*ce,r=this.z+(this.vz+.5*this.az*ce)*ce,o=this._sweep(i,s,r),a=o?o.t:1,c=ce*a;this.time+=c,this.phaseTime+=c,this.airTime+=this.phase==="flight"||this.phase==="exit"?c:0;let l=(i-this.x)*a,h=(r-this.z)*a;if(this.distance+=Math.sqrt(l*l+h*h),this.x+=l,this.y+=(s-this.y)*a,this.z+=h,this.vx+=this.ax*c,this.vy+=this.ay*c,this.vz+=this.az*c,this._sample(),this.clearance=this.y-(o?this.world.height(this.x,this.z):this._floor),o){this._touch(o),this.phaseTime+=ce-c;return}this.phase==="exit"&&this.time>=fp-1e-9&&(this._phase("flight"),this._event("flight")),this.phase==="flight"&&(ip(this,this.z-h),hp(this),this.time>2.5&&(this.minClearance=Math.min(this.minClearance,this.clearance)),!this.stalled&&this.separation>.49?(this.stalled=!0,this._event("stall")):this.stalled&&this.separation<.18&&(this.stalled=!1,this._event("recover")))}_sweep(t,e,i){this._hit.t=2,this._dx=t-this.x,this._dy=e-this.y,this._dz=i-this.z;let s=Math.max(1-O(this.time/fp),O((this.opening-.035)/.82));this._floor=this.world.height(t,i);let r=!!this.world.relief||e-this._floor<80;if(this._probe(0,"pilot",t,e,i,At(.345,1,s),!0),s<1){let o=Oi(this.yaw,this.pitch,this.bank,this._basis),a=Js(this,this._wing),c=1-s;this._probe(1,"head",t+(.762*o.fx+.16*o.ux)*c,e+(.762*o.fy+.16*o.uy)*c+.72*s,i+(.762*o.fz+.16*o.uz)*c,.19,r),this._probe(2,"feet",t-.77*o.fx*c,e-.77*o.fy*c-.74*s,i-.77*o.fz*c,.2,r);for(let l=-1;l<=1;l+=2){let h=(a.cx+l*a.hx)*c,u=(a.cy+l*a.hy)*c,f=-(a.cz+l*a.hz)*c,d=h*o.rx+u*o.ux+f*o.fx,g=h*o.ry+u*o.uy+f*o.fy,x=h*o.rz+u*o.uz+f*o.fz,m=l===1?"right":"left";this._probe(l===1?3:4,m,t+d,e+g,i+x,.115,r),this._probe(l===1?10:11,m,t+.55*d,e+.55*g,i+.55*x,.188,r)}}else this._probe(1,"head",t,e+.72,i,.19,!1),this._probe(2,"feet",t,e-.74,i,.2,!1);if(this.opening>.12){let o=.28+.87*O(this.opening/.54);for(let a=0;a<5;a++){let c=Pa(this,(a-2)*.4,this._canopyPoint);this._probe(5+a,"canopy",c.x+this._dx,c.y+this._dy,c.z+this._dz,o,!0)}}return this._hit.t<=1?this._hit:null}_probe(t,e,i,s,r,o,a){let c=this._points[t],l=this.world,h=this._solid,u=this._hit,f=c.active?c.x:i-this._dx,d=c.active?c.y:s-this._dy,g=c.active?c.z:r-this._dz,x=c.active?c.r:o;c.x=i,c.y=s,c.z=r,c.r=o,c.active=!0;let m=t===0?Math.min(o,.41):o;if(l.sweep&&l.sweep(f,d,g,i,s,r,m,h)&&h.t<u.t&&(u.t=$(h.t),u.kind=h.kind,u.nx=h.nx,u.ny=h.ny,u.nz=h.nz,u.part=e),!a)return;let p=t===0?this._floor:l.height(i,r),_=hg(l,f,d-x,g,i,s-o,r,p);if(_>=u.t)return;let y=At(f,i,_),v=At(g,r,_),w=l.height(y-.25,v)-l.height(y+.25,v),S=l.height(y,v-.25)-l.height(y,v+.25),E=1/Math.sqrt(w*w+.25+S*S);u.kind=pp(l,y,v)?"water":"ground",u.t=_,u.nx=w*E,u.ny=.5*E,u.nz=S*E,u.part=e}_touch(t){Number.isFinite(this.minClearance)||(this.minClearance=this.clearance);let{x:e,y:i,z:s,vertical:r,horizontal:o,bank:a}=this,c=Math.sqrt(o*o+r*r),l=-(this.vx*t.nx+this.vy*t.ny+this.vz*t.nz);if(this.phase==="canopy"&&t.part==="pilot"&&t.kind==="ground"&&t.ny>.94&&Math.abs(a)<.46&&l<7.8&&r<7.6&&o<17){let u=this.world.lz,f=u?Math.hypot(e-u.x,s-u.z):1/0;this.landing={x:e,y:i,z:s,error:f,onTarget:!!u&&f<=u.r,speed:c,vertical:r,horizontal:o,hard:r>6||l>6.4},this._phase("landed"),this._event("landed",this.landing)}else this.impact={...t,x:e,y:i,z:s,speed:c,vertical:r,horizontal:o,stalled:this.stalled},this._phase("crashed"),this._event("crash",this.impact);this.vx=this.vy=this.vz=this.v=this.vertical=this.horizontal=this.glide=0,this.g=1,this.stalled=!1}};var Vi=1200,eo=8e3,to=Vi+eo,ug=17,kh=1e-7;function fg(n,t){let e=.32*Math.sin(t*Math.PI/2),i=O((t-1.8)/.3),s=O((3.4-t)/.4);n.update(ce,e,-.76*(1-i)+.75*i*s)}var La=class{constructor(t,e){this.world=t,this.options={...e},this.clock=new tr(4096),this.rows=[]}start(){let t=new vs(this.world,this.options);return this.flight=t,t.start(),t.update(ug),t.popEvents(),this.first=this.rows.length===0,this.startTime=null,this.previous=null,this.elapsedMs=0,this.steps=0,this.delivered=0,this.complete=!1,this.clock.reset(),t}tick(t,e){if(this.complete)return!0;if(!Number.isFinite(t))return!1;this.startTime??(this.startTime=t);let i=t-this.startTime;if(Math.abs(i-Vi)<kh&&(i=Vi),Math.abs(i-to)<kh&&(i=to),this.previous!==null&&i<=this.elapsedMs)return!1;this.elapsedMs=Math.min(to,i);let s=Math.floor((this.elapsedMs+kh)/(1e3*ce));for(;this.steps<s;this.steps++)fg(this.flight,this.steps*ce);this.flight.popEvents();let r=this.previous!==null&&e>this.previous;if(this.previous=e,r&&i>=Vi&&i<=to&&(this.clock.sample(t),i>Vi&&this.delivered++),i<to)return!1;let o=this.delivered*1e3/eo;return this.rows.push({...this.clock.summary(),first:this.first,hz:o}),this.complete=!0,!0}};/**
 * @license
 * Copyright 2010-2025 Three.js Authors
 * SPDX-License-Identifier: MIT
 */var Lp=0,lu=1,Dp=2;var hu=1,kp=2,ni=3,wi=0,je=1,an=2,Ci=0,Ss=1,uu=2,fu=3,du=4,zp=5,Ki=100,Up=101,Fp=102,Np=103,Op=104,Bp=200,Vp=201,Hp=202,Gp=203,ja=204,Qa=205,Wp=206,Xp=207,qp=208,Yp=209,Zp=210,Jp=211,$p=212,Kp=213,jp=214,Sc=0,Tc=1,Ec=2,Ts=3,Ac=4,Cc=5,Rc=6,Ic=7,pu=0,Qp=1,t0=2,Ri=0,e0=1,n0=2,i0=3,s0=4,r0=5,o0=6,a0=7;var mu=300,Rs=301,Is=302,Pc=303,Lc=304,Co=306,vr=1e3,Ji=1001,tc=1002,on=1003,c0=1004;var Ro=1005;var Ke=1006,Dc=1007;var ii=1008,gu=1008,Dn=1009,xu=1010,vu=1011,Tr=1012,kc=1013,es=1014,si=1015,Er=1016,zc=1017,Uc=1018,Ar=1020,yu=35902,_u=35899,Mu=1021,bu=1022,cn=1023,yr=1026,Cr=1027,wu=1028,Fc=1029,Su=1030,Nc=1031;var Oc=1033,Io=33776,Po=33777,Lo=33778,Do=33779,Bc=35840,Vc=35841,Hc=35842,Gc=35843,Wc=36196,Xc=37492,qc=37496,Yc=37808,Zc=37809,Jc=37810,$c=37811,Kc=37812,jc=37813,Qc=37814,tl=37815,el=37816,nl=37817,il=37818,sl=37819,rl=37820,ol=37821,al=36492,cl=36494,ll=36495,hl=36283,ul=36284,fl=36285,dl=36286;var ao=2300,ec=2301,Ka=2302,su=2400,ru=2401,ou=2402;var l0=3200,h0=3201;var u0=0,f0=1,Ii="",vn="srgb",Es="srgb-linear",co="linear",fe="srgb";var ws=7680;var au=519,d0=512,p0=513,m0=514,Tu=515,g0=516,x0=517,v0=518,y0=519,nc=35044,Pi=35048;var Eu="300 es",Vn=2e3,lo=2001;var Si=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let i=this._listeners;i[t]===void 0&&(i[t]=[]),i[t].indexOf(e)===-1&&i[t].push(e)}hasEventListener(t,e){let i=this._listeners;return i===void 0?!1:i[t]!==void 0&&i[t].indexOf(e)!==-1}removeEventListener(t,e){let i=this._listeners;if(i===void 0)return;let s=i[t];if(s!==void 0){let r=s.indexOf(e);r!==-1&&s.splice(r,1)}}dispatchEvent(t){let e=this._listeners;if(e===void 0)return;let i=e[t.type];if(i!==void 0){t.target=this;let s=i.slice(0);for(let r=0,o=s.length;r<o;r++)s[r].call(this,t);t.target=null}}},He=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];var zh=Math.PI/180,ic=180/Math.PI;function $i(){let n=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,i=Math.random()*4294967295|0;return(He[n&255]+He[n>>8&255]+He[n>>16&255]+He[n>>24&255]+"-"+He[t&255]+He[t>>8&255]+"-"+He[t>>16&15|64]+He[t>>24&255]+"-"+He[e&63|128]+He[e>>8&255]+"-"+He[e>>16&255]+He[e>>24&255]+He[i&255]+He[i>>8&255]+He[i>>16&255]+He[i>>24&255]).toLowerCase()}function ne(n,t,e){return Math.max(t,Math.min(e,n))}function dg(n,t){return(n%t+t)%t}function Uh(n,t,e){return(1-e)*n+e*t}function rn(n,t){switch(t.constructor){case Float32Array:return n;case Uint32Array:return n/4294967295;case Uint16Array:return n/65535;case Uint8Array:return n/255;case Int32Array:return Math.max(n/2147483647,-1);case Int16Array:return Math.max(n/32767,-1);case Int8Array:return Math.max(n/127,-1);default:throw new Error("Invalid component type.")}}function $t(n,t){switch(t.constructor){case Float32Array:return n;case Uint32Array:return Math.round(n*4294967295);case Uint16Array:return Math.round(n*65535);case Uint8Array:return Math.round(n*255);case Int32Array:return Math.round(n*2147483647);case Int16Array:return Math.round(n*32767);case Int8Array:return Math.round(n*127);default:throw new Error("Invalid component type.")}}var jt=class n{constructor(t=0,e=0){n.prototype.isVector2=!0,this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,i=this.y,s=t.elements;return this.x=s[0]*e+s[3]*i+s[6],this.y=s[1]*e+s[4]*i+s[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=ne(this.x,t.x,e.x),this.y=ne(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=ne(this.x,t,e),this.y=ne(this.y,t,e),this}clampLength(t,e){let i=this.length();return this.divideScalar(i||1).multiplyScalar(ne(i,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let i=this.dot(t)/e;return Math.acos(ne(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,i=this.y-t.y;return e*e+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){let i=Math.cos(e),s=Math.sin(e),r=this.x-t.x,o=this.y-t.y;return this.x=r*i-o*s+t.x,this.y=r*s+o*i+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},Gn=class{constructor(t=0,e=0,i=0,s=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=i,this._w=s}static slerpFlat(t,e,i,s,r,o,a){let c=i[s+0],l=i[s+1],h=i[s+2],u=i[s+3],f=r[o+0],d=r[o+1],g=r[o+2],x=r[o+3];if(a===0){t[e+0]=c,t[e+1]=l,t[e+2]=h,t[e+3]=u;return}if(a===1){t[e+0]=f,t[e+1]=d,t[e+2]=g,t[e+3]=x;return}if(u!==x||c!==f||l!==d||h!==g){let m=1-a,p=c*f+l*d+h*g+u*x,_=p>=0?1:-1,y=1-p*p;if(y>Number.EPSILON){let w=Math.sqrt(y),S=Math.atan2(w,p*_);m=Math.sin(m*S)/w,a=Math.sin(a*S)/w}let v=a*_;if(c=c*m+f*v,l=l*m+d*v,h=h*m+g*v,u=u*m+x*v,m===1-a){let w=1/Math.sqrt(c*c+l*l+h*h+u*u);c*=w,l*=w,h*=w,u*=w}}t[e]=c,t[e+1]=l,t[e+2]=h,t[e+3]=u}static multiplyQuaternionsFlat(t,e,i,s,r,o){let a=i[s],c=i[s+1],l=i[s+2],h=i[s+3],u=r[o],f=r[o+1],d=r[o+2],g=r[o+3];return t[e]=a*g+h*u+c*d-l*f,t[e+1]=c*g+h*f+l*u-a*d,t[e+2]=l*g+h*d+a*f-c*u,t[e+3]=h*g-a*u-c*f-l*d,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,i,s){return this._x=t,this._y=e,this._z=i,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let i=t._x,s=t._y,r=t._z,o=t._order,a=Math.cos,c=Math.sin,l=a(i/2),h=a(s/2),u=a(r/2),f=c(i/2),d=c(s/2),g=c(r/2);switch(o){case"XYZ":this._x=f*h*u+l*d*g,this._y=l*d*u-f*h*g,this._z=l*h*g+f*d*u,this._w=l*h*u-f*d*g;break;case"YXZ":this._x=f*h*u+l*d*g,this._y=l*d*u-f*h*g,this._z=l*h*g-f*d*u,this._w=l*h*u+f*d*g;break;case"ZXY":this._x=f*h*u-l*d*g,this._y=l*d*u+f*h*g,this._z=l*h*g+f*d*u,this._w=l*h*u-f*d*g;break;case"ZYX":this._x=f*h*u-l*d*g,this._y=l*d*u+f*h*g,this._z=l*h*g-f*d*u,this._w=l*h*u+f*d*g;break;case"YZX":this._x=f*h*u+l*d*g,this._y=l*d*u+f*h*g,this._z=l*h*g-f*d*u,this._w=l*h*u-f*d*g;break;case"XZY":this._x=f*h*u-l*d*g,this._y=l*d*u-f*h*g,this._z=l*h*g+f*d*u,this._w=l*h*u+f*d*g;break;default:console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: "+o)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let i=e/2,s=Math.sin(i);return this._x=t.x*s,this._y=t.y*s,this._z=t.z*s,this._w=Math.cos(i),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,i=e[0],s=e[4],r=e[8],o=e[1],a=e[5],c=e[9],l=e[2],h=e[6],u=e[10],f=i+a+u;if(f>0){let d=.5/Math.sqrt(f+1);this._w=.25/d,this._x=(h-c)*d,this._y=(r-l)*d,this._z=(o-s)*d}else if(i>a&&i>u){let d=2*Math.sqrt(1+i-a-u);this._w=(h-c)/d,this._x=.25*d,this._y=(s+o)/d,this._z=(r+l)/d}else if(a>u){let d=2*Math.sqrt(1+a-i-u);this._w=(r-l)/d,this._x=(s+o)/d,this._y=.25*d,this._z=(c+h)/d}else{let d=2*Math.sqrt(1+u-i-a);this._w=(o-s)/d,this._x=(r+l)/d,this._y=(c+h)/d,this._z=.25*d}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let i=t.dot(e)+1;return i<1e-8?(i=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=i):(this._x=0,this._y=-t.z,this._z=t.y,this._w=i)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=i),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(ne(this.dot(t),-1,1)))}rotateTowards(t,e){let i=this.angleTo(t);if(i===0)return this;let s=Math.min(1,e/i);return this.slerp(t,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let i=t._x,s=t._y,r=t._z,o=t._w,a=e._x,c=e._y,l=e._z,h=e._w;return this._x=i*h+o*a+s*l-r*c,this._y=s*h+o*c+r*a-i*l,this._z=r*h+o*l+i*c-s*a,this._w=o*h-i*a-s*c-r*l,this._onChangeCallback(),this}slerp(t,e){if(e===0)return this;if(e===1)return this.copy(t);let i=this._x,s=this._y,r=this._z,o=this._w,a=o*t._w+i*t._x+s*t._y+r*t._z;if(a<0?(this._w=-t._w,this._x=-t._x,this._y=-t._y,this._z=-t._z,a=-a):this.copy(t),a>=1)return this._w=o,this._x=i,this._y=s,this._z=r,this;let c=1-a*a;if(c<=Number.EPSILON){let d=1-e;return this._w=d*o+e*this._w,this._x=d*i+e*this._x,this._y=d*s+e*this._y,this._z=d*r+e*this._z,this.normalize(),this}let l=Math.sqrt(c),h=Math.atan2(l,a),u=Math.sin((1-e)*h)/l,f=Math.sin(e*h)/l;return this._w=o*u+this._w*f,this._x=i*u+this._x*f,this._y=s*u+this._y*f,this._z=r*u+this._z*f,this._onChangeCallback(),this}slerpQuaternions(t,e,i){return this.copy(t).slerp(e,i)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),i=Math.random(),s=Math.sqrt(1-i),r=Math.sqrt(i);return this.set(s*Math.sin(t),s*Math.cos(t),r*Math.sin(e),r*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},H=class n{constructor(t=0,e=0,i=0){n.prototype.isVector3=!0,this.x=t,this.y=e,this.z=i}set(t,e,i){return i===void 0&&(i=this.z),this.x=t,this.y=e,this.z=i,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(mp.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(mp.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,i=this.y,s=this.z,r=t.elements;return this.x=r[0]*e+r[3]*i+r[6]*s,this.y=r[1]*e+r[4]*i+r[7]*s,this.z=r[2]*e+r[5]*i+r[8]*s,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,i=this.y,s=this.z,r=t.elements,o=1/(r[3]*e+r[7]*i+r[11]*s+r[15]);return this.x=(r[0]*e+r[4]*i+r[8]*s+r[12])*o,this.y=(r[1]*e+r[5]*i+r[9]*s+r[13])*o,this.z=(r[2]*e+r[6]*i+r[10]*s+r[14])*o,this}applyQuaternion(t){let e=this.x,i=this.y,s=this.z,r=t.x,o=t.y,a=t.z,c=t.w,l=2*(o*s-a*i),h=2*(a*e-r*s),u=2*(r*i-o*e);return this.x=e+c*l+o*u-a*h,this.y=i+c*h+a*l-r*u,this.z=s+c*u+r*h-o*l,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,i=this.y,s=this.z,r=t.elements;return this.x=r[0]*e+r[4]*i+r[8]*s,this.y=r[1]*e+r[5]*i+r[9]*s,this.z=r[2]*e+r[6]*i+r[10]*s,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=ne(this.x,t.x,e.x),this.y=ne(this.y,t.y,e.y),this.z=ne(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=ne(this.x,t,e),this.y=ne(this.y,t,e),this.z=ne(this.z,t,e),this}clampLength(t,e){let i=this.length();return this.divideScalar(i||1).multiplyScalar(ne(i,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this.z=t.z+(e.z-t.z)*i,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let i=t.x,s=t.y,r=t.z,o=e.x,a=e.y,c=e.z;return this.x=s*c-r*a,this.y=r*o-i*c,this.z=i*a-s*o,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let i=t.dot(this)/e;return this.copy(t).multiplyScalar(i)}projectOnPlane(t){return Fh.copy(this).projectOnVector(t),this.sub(Fh)}reflect(t){return this.sub(Fh.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let i=this.dot(t)/e;return Math.acos(ne(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,i=this.y-t.y,s=this.z-t.z;return e*e+i*i+s*s}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,i){let s=Math.sin(e)*t;return this.x=s*Math.sin(i),this.y=Math.cos(e)*t,this.z=s*Math.cos(i),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,i){return this.x=t*Math.sin(e),this.y=i,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),i=this.setFromMatrixColumn(t,1).length(),s=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=i,this.z=s,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,i=Math.sqrt(1-e*e);return this.x=i*Math.cos(t),this.y=e,this.z=i*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},Fh=new H,mp=new Gn,Jt=class n{constructor(t,e,i,s,r,o,a,c,l){n.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,i,s,r,o,a,c,l)}set(t,e,i,s,r,o,a,c,l){let h=this.elements;return h[0]=t,h[1]=s,h[2]=a,h[3]=e,h[4]=r,h[5]=c,h[6]=i,h[7]=o,h[8]=l,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,i=t.elements;return e[0]=i[0],e[1]=i[1],e[2]=i[2],e[3]=i[3],e[4]=i[4],e[5]=i[5],e[6]=i[6],e[7]=i[7],e[8]=i[8],this}extractBasis(t,e,i){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),i.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let i=t.elements,s=e.elements,r=this.elements,o=i[0],a=i[3],c=i[6],l=i[1],h=i[4],u=i[7],f=i[2],d=i[5],g=i[8],x=s[0],m=s[3],p=s[6],_=s[1],y=s[4],v=s[7],w=s[2],S=s[5],E=s[8];return r[0]=o*x+a*_+c*w,r[3]=o*m+a*y+c*S,r[6]=o*p+a*v+c*E,r[1]=l*x+h*_+u*w,r[4]=l*m+h*y+u*S,r[7]=l*p+h*v+u*E,r[2]=f*x+d*_+g*w,r[5]=f*m+d*y+g*S,r[8]=f*p+d*v+g*E,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],i=t[1],s=t[2],r=t[3],o=t[4],a=t[5],c=t[6],l=t[7],h=t[8];return e*o*h-e*a*l-i*r*h+i*a*c+s*r*l-s*o*c}invert(){let t=this.elements,e=t[0],i=t[1],s=t[2],r=t[3],o=t[4],a=t[5],c=t[6],l=t[7],h=t[8],u=h*o-a*l,f=a*c-h*r,d=l*r-o*c,g=e*u+i*f+s*d;if(g===0)return this.set(0,0,0,0,0,0,0,0,0);let x=1/g;return t[0]=u*x,t[1]=(s*l-h*i)*x,t[2]=(a*i-s*o)*x,t[3]=f*x,t[4]=(h*e-s*c)*x,t[5]=(s*r-a*e)*x,t[6]=d*x,t[7]=(i*c-l*e)*x,t[8]=(o*e-i*r)*x,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,i,s,r,o,a){let c=Math.cos(r),l=Math.sin(r);return this.set(i*c,i*l,-i*(c*o+l*a)+o+t,-s*l,s*c,-s*(-l*o+c*a)+a+e,0,0,1),this}scale(t,e){return this.premultiply(Nh.makeScale(t,e)),this}rotate(t){return this.premultiply(Nh.makeRotation(-t)),this}translate(t,e){return this.premultiply(Nh.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),i=Math.sin(t);return this.set(e,-i,0,i,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,i=t.elements;for(let s=0;s<9;s++)if(e[s]!==i[s])return!1;return!0}fromArray(t,e=0){for(let i=0;i<9;i++)this.elements[i]=t[i+e];return this}toArray(t=[],e=0){let i=this.elements;return t[e]=i[0],t[e+1]=i[1],t[e+2]=i[2],t[e+3]=i[3],t[e+4]=i[4],t[e+5]=i[5],t[e+6]=i[6],t[e+7]=i[7],t[e+8]=i[8],t}clone(){return new this.constructor().fromArray(this.elements)}},Nh=new Jt;function Au(n){for(let t=n.length-1;t>=0;--t)if(n[t]>=65535)return!0;return!1}function ho(n){return document.createElementNS("http://www.w3.org/1999/xhtml",n)}function _0(){let n=ho("canvas");return n.style.display="block",n}var gp={};function _r(n){n in gp||(gp[n]=!0,console.warn(n))}function M0(n,t,e){return new Promise(function(i,s){function r(){switch(n.clientWaitSync(t,n.SYNC_FLUSH_COMMANDS_BIT,0)){case n.WAIT_FAILED:s();break;case n.TIMEOUT_EXPIRED:setTimeout(r,e);break;default:i()}}setTimeout(r,e)})}var xp=new Jt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),vp=new Jt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function pg(){let n={enabled:!0,workingColorSpace:Es,spaces:{},convert:function(s,r,o){return this.enabled===!1||r===o||!r||!o||(this.spaces[r].transfer===fe&&(s.r=bi(s.r),s.g=bi(s.g),s.b=bi(s.b)),this.spaces[r].primaries!==this.spaces[o].primaries&&(s.applyMatrix3(this.spaces[r].toXYZ),s.applyMatrix3(this.spaces[o].fromXYZ)),this.spaces[o].transfer===fe&&(s.r=xr(s.r),s.g=xr(s.g),s.b=xr(s.b))),s},workingToColorSpace:function(s,r){return this.convert(s,this.workingColorSpace,r)},colorSpaceToWorking:function(s,r){return this.convert(s,r,this.workingColorSpace)},getPrimaries:function(s){return this.spaces[s].primaries},getTransfer:function(s){return s===Ii?co:this.spaces[s].transfer},getToneMappingMode:function(s){return this.spaces[s].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(s,r=this.workingColorSpace){return s.fromArray(this.spaces[r].luminanceCoefficients)},define:function(s){Object.assign(this.spaces,s)},_getMatrix:function(s,r,o){return s.copy(this.spaces[r].toXYZ).multiply(this.spaces[o].fromXYZ)},_getDrawingBufferColorSpace:function(s){return this.spaces[s].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(s=this.workingColorSpace){return this.spaces[s].workingColorSpaceConfig.unpackColorSpace},fromWorkingColorSpace:function(s,r){return _r("THREE.ColorManagement: .fromWorkingColorSpace() has been renamed to .workingToColorSpace()."),n.workingToColorSpace(s,r)},toWorkingColorSpace:function(s,r){return _r("THREE.ColorManagement: .toWorkingColorSpace() has been renamed to .colorSpaceToWorking()."),n.colorSpaceToWorking(s,r)}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],i=[.3127,.329];return n.define({[Es]:{primaries:t,whitePoint:i,transfer:co,toXYZ:xp,fromXYZ:vp,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:vn},outputColorSpaceConfig:{drawingBufferColorSpace:vn}},[vn]:{primaries:t,whitePoint:i,transfer:fe,toXYZ:xp,fromXYZ:vp,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:vn}}}),n}var re=pg();function bi(n){return n<.04045?n*.0773993808:Math.pow(n*.9478672986+.0521327014,2.4)}function xr(n){return n<.0031308?n*12.92:1.055*Math.pow(n,.41666)-.055}var rr,sc=class{static getDataURL(t,e="image/png"){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let i;if(t instanceof HTMLCanvasElement)i=t;else{rr===void 0&&(rr=ho("canvas")),rr.width=t.width,rr.height=t.height;let s=rr.getContext("2d");t instanceof ImageData?s.putImageData(t,0,0):s.drawImage(t,0,0,t.width,t.height),i=rr}return i.toDataURL(e)}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){let e=ho("canvas");e.width=t.width,e.height=t.height;let i=e.getContext("2d");i.drawImage(t,0,0,t.width,t.height);let s=i.getImageData(0,0,t.width,t.height),r=s.data;for(let o=0;o<r.length;o++)r[o]=bi(r[o]/255)*255;return i.putImageData(s,0,0),e}else if(t.data){let e=t.data.slice(0);for(let i=0;i<e.length;i++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[i]=Math.floor(bi(e[i]/255)*255):e[i]=bi(e[i]);return{data:e,width:t.width,height:t.height}}else return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}},mg=0,Mr=class{constructor(t=null){this.isSource=!0,Object.defineProperty(this,"id",{value:mg++}),this.uuid=$i(),this.data=t,this.dataReady=!0,this.version=0}getSize(t){let e=this.data;return typeof HTMLVideoElement<"u"&&e instanceof HTMLVideoElement?t.set(e.videoWidth,e.videoHeight,0):e instanceof VideoFrame?t.set(e.displayHeight,e.displayWidth,0):e!==null?t.set(e.width,e.height,e.depth||0):t.set(0,0,0),t}set needsUpdate(t){t===!0&&this.version++}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];let i={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let o=0,a=s.length;o<a;o++)s[o].isDataTexture?r.push(Oh(s[o].image)):r.push(Oh(s[o]))}else r=Oh(s);i.url=r}return e||(t.images[this.uuid]=i),i}};function Oh(n){return typeof HTMLImageElement<"u"&&n instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&n instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&n instanceof ImageBitmap?sc.getDataURL(n):n.data?{data:Array.from(n.data),width:n.width,height:n.height,type:n.data.constructor.name}:(console.warn("THREE.Texture: Unable to serialize Texture."),{})}var gg=0,Bh=new H,Xe=class n extends Si{constructor(t=n.DEFAULT_IMAGE,e=n.DEFAULT_MAPPING,i=Ji,s=Ji,r=Ke,o=ii,a=cn,c=Dn,l=n.DEFAULT_ANISOTROPY,h=Ii){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:gg++}),this.uuid=$i(),this.name="",this.source=new Mr(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=i,this.wrapT=s,this.magFilter=r,this.minFilter=o,this.anisotropy=l,this.format=a,this.internalFormat=null,this.type=c,this.offset=new jt(0,0),this.repeat=new jt(1,1),this.center=new jt(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Jt,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0}get width(){return this.source.getSize(Bh).x}get height(){return this.source.getSize(Bh).y}get depth(){return this.source.getSize(Bh).z}get image(){return this.source.data}set image(t=null){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.renderTarget=t.renderTarget,this.isRenderTargetTexture=t.isRenderTargetTexture,this.isArrayTexture=t.isArrayTexture,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}setValues(t){for(let e in t){let i=t[e];if(i===void 0){console.warn(`THREE.Texture.setValues(): parameter '${e}' has value of undefined.`);continue}let s=this[e];if(s===void 0){console.warn(`THREE.Texture.setValues(): property '${e}' does not exist.`);continue}s&&i&&s.isVector2&&i.isVector2||s&&i&&s.isVector3&&i.isVector3||s&&i&&s.isMatrix3&&i.isMatrix3?s.copy(i):this[e]=i}}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let i={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(i.userData=this.userData),e||(t.textures[this.uuid]=i),i}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==mu)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case vr:t.x=t.x-Math.floor(t.x);break;case Ji:t.x=t.x<0?0:1;break;case tc:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case vr:t.y=t.y-Math.floor(t.y);break;case Ji:t.y=t.y<0?0:1;break;case tc:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};Xe.DEFAULT_IMAGE=null;Xe.DEFAULT_MAPPING=mu;Xe.DEFAULT_ANISOTROPY=1;var ie=class n{constructor(t=0,e=0,i=0,s=1){n.prototype.isVector4=!0,this.x=t,this.y=e,this.z=i,this.w=s}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,i,s){return this.x=t,this.y=e,this.z=i,this.w=s,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){let e=this.x,i=this.y,s=this.z,r=this.w,o=t.elements;return this.x=o[0]*e+o[4]*i+o[8]*s+o[12]*r,this.y=o[1]*e+o[5]*i+o[9]*s+o[13]*r,this.z=o[2]*e+o[6]*i+o[10]*s+o[14]*r,this.w=o[3]*e+o[7]*i+o[11]*s+o[15]*r,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);let e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,i,s,r,c=t.elements,l=c[0],h=c[4],u=c[8],f=c[1],d=c[5],g=c[9],x=c[2],m=c[6],p=c[10];if(Math.abs(h-f)<.01&&Math.abs(u-x)<.01&&Math.abs(g-m)<.01){if(Math.abs(h+f)<.1&&Math.abs(u+x)<.1&&Math.abs(g+m)<.1&&Math.abs(l+d+p-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;let y=(l+1)/2,v=(d+1)/2,w=(p+1)/2,S=(h+f)/4,E=(u+x)/4,R=(g+m)/4;return y>v&&y>w?y<.01?(i=0,s=.707106781,r=.707106781):(i=Math.sqrt(y),s=S/i,r=E/i):v>w?v<.01?(i=.707106781,s=0,r=.707106781):(s=Math.sqrt(v),i=S/s,r=R/s):w<.01?(i=.707106781,s=.707106781,r=0):(r=Math.sqrt(w),i=E/r,s=R/r),this.set(i,s,r,e),this}let _=Math.sqrt((m-g)*(m-g)+(u-x)*(u-x)+(f-h)*(f-h));return Math.abs(_)<.001&&(_=1),this.x=(m-g)/_,this.y=(u-x)/_,this.z=(f-h)/_,this.w=Math.acos((l+d+p-1)/2),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=ne(this.x,t.x,e.x),this.y=ne(this.y,t.y,e.y),this.z=ne(this.z,t.z,e.z),this.w=ne(this.w,t.w,e.w),this}clampScalar(t,e){return this.x=ne(this.x,t,e),this.y=ne(this.y,t,e),this.z=ne(this.z,t,e),this.w=ne(this.w,t,e),this}clampLength(t,e){let i=this.length();return this.divideScalar(i||1).multiplyScalar(ne(i,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this.z=t.z+(e.z-t.z)*i,this.w=t.w+(e.w-t.w)*i,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},rc=class extends Si{constructor(t=1,e=1,i={}){super(),i=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Ke,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1},i),this.isRenderTarget=!0,this.width=t,this.height=e,this.depth=i.depth,this.scissor=new ie(0,0,t,e),this.scissorTest=!1,this.viewport=new ie(0,0,t,e);let s={width:t,height:e,depth:i.depth},r=new Xe(s);this.textures=[];let o=i.count;for(let a=0;a<o;a++)this.textures[a]=r.clone(),this.textures[a].isRenderTargetTexture=!0,this.textures[a].renderTarget=this;this._setTextureOptions(i),this.depthBuffer=i.depthBuffer,this.stencilBuffer=i.stencilBuffer,this.resolveDepthBuffer=i.resolveDepthBuffer,this.resolveStencilBuffer=i.resolveStencilBuffer,this._depthTexture=null,this.depthTexture=i.depthTexture,this.samples=i.samples,this.multiview=i.multiview}_setTextureOptions(t={}){let e={minFilter:Ke,generateMipmaps:!1,flipY:!1,internalFormat:null};t.mapping!==void 0&&(e.mapping=t.mapping),t.wrapS!==void 0&&(e.wrapS=t.wrapS),t.wrapT!==void 0&&(e.wrapT=t.wrapT),t.wrapR!==void 0&&(e.wrapR=t.wrapR),t.magFilter!==void 0&&(e.magFilter=t.magFilter),t.minFilter!==void 0&&(e.minFilter=t.minFilter),t.format!==void 0&&(e.format=t.format),t.type!==void 0&&(e.type=t.type),t.anisotropy!==void 0&&(e.anisotropy=t.anisotropy),t.colorSpace!==void 0&&(e.colorSpace=t.colorSpace),t.flipY!==void 0&&(e.flipY=t.flipY),t.generateMipmaps!==void 0&&(e.generateMipmaps=t.generateMipmaps),t.internalFormat!==void 0&&(e.internalFormat=t.internalFormat);for(let i=0;i<this.textures.length;i++)this.textures[i].setValues(e)}get texture(){return this.textures[0]}set texture(t){this.textures[0]=t}set depthTexture(t){this._depthTexture!==null&&(this._depthTexture.renderTarget=null),t!==null&&(t.renderTarget=this),this._depthTexture=t}get depthTexture(){return this._depthTexture}setSize(t,e,i=1){if(this.width!==t||this.height!==e||this.depth!==i){this.width=t,this.height=e,this.depth=i;for(let s=0,r=this.textures.length;s<r;s++)this.textures[s].image.width=t,this.textures[s].image.height=e,this.textures[s].image.depth=i,this.textures[s].isArrayTexture=this.textures[s].image.depth>1;this.dispose()}this.viewport.set(0,0,t,e),this.scissor.set(0,0,t,e)}clone(){return new this.constructor().copy(this)}copy(t){this.width=t.width,this.height=t.height,this.depth=t.depth,this.scissor.copy(t.scissor),this.scissorTest=t.scissorTest,this.viewport.copy(t.viewport),this.textures.length=0;for(let e=0,i=t.textures.length;e<i;e++){this.textures[e]=t.textures[e].clone(),this.textures[e].isRenderTargetTexture=!0,this.textures[e].renderTarget=this;let s=Object.assign({},t.textures[e].image);this.textures[e].source=new Mr(s)}return this.depthBuffer=t.depthBuffer,this.stencilBuffer=t.stencilBuffer,this.resolveDepthBuffer=t.resolveDepthBuffer,this.resolveStencilBuffer=t.resolveStencilBuffer,t.depthTexture!==null&&(this.depthTexture=t.depthTexture.clone()),this.samples=t.samples,this}dispose(){this.dispatchEvent({type:"dispose"})}},ei=class extends rc{constructor(t=1,e=1,i={}){super(t,e,i),this.isWebGLRenderTarget=!0}},uo=class extends Xe{constructor(t=null,e=1,i=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:t,width:e,height:i,depth:s},this.magFilter=on,this.minFilter=on,this.wrapR=Ji,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(t){this.layerUpdates.add(t)}clearLayerUpdates(){this.layerUpdates.clear()}};var oc=class extends Xe{constructor(t=null,e=1,i=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:t,width:e,height:i,depth:s},this.magFilter=on,this.minFilter=on,this.wrapR=Ji,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var ji=class{constructor(t=new H(1/0,1/0,1/0),e=new H(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,i=t.length;e<i;e+=3)this.expandByPoint(Nn.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,i=t.count;e<i;e++)this.expandByPoint(Nn.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,i=t.length;e<i;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let i=Nn.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(i),this.max.copy(t).add(i),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);let i=t.geometry;if(i!==void 0){let r=i.getAttribute("position");if(e===!0&&r!==void 0&&t.isInstancedMesh!==!0)for(let o=0,a=r.count;o<a;o++)t.isMesh===!0?t.getVertexPosition(o,Nn):Nn.fromBufferAttribute(r,o),Nn.applyMatrix4(t.matrixWorld),this.expandByPoint(Nn);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),Da.copy(t.boundingBox)):(i.boundingBox===null&&i.computeBoundingBox(),Da.copy(i.boundingBox)),Da.applyMatrix4(t.matrixWorld),this.union(Da)}let s=t.children;for(let r=0,o=s.length;r<o;r++)this.expandByObject(s[r],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,Nn),Nn.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,i;return t.normal.x>0?(e=t.normal.x*this.min.x,i=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,i=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,i+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,i+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,i+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,i+=t.normal.z*this.min.z),e<=-t.constant&&i>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(no),ka.subVectors(this.max,no),or.subVectors(t.a,no),ar.subVectors(t.b,no),cr.subVectors(t.c,no),Hi.subVectors(ar,or),Gi.subVectors(cr,ar),ys.subVectors(or,cr);let e=[0,-Hi.z,Hi.y,0,-Gi.z,Gi.y,0,-ys.z,ys.y,Hi.z,0,-Hi.x,Gi.z,0,-Gi.x,ys.z,0,-ys.x,-Hi.y,Hi.x,0,-Gi.y,Gi.x,0,-ys.y,ys.x,0];return!Vh(e,or,ar,cr,ka)||(e=[1,0,0,0,1,0,0,0,1],!Vh(e,or,ar,cr,ka))?!1:(za.crossVectors(Hi,Gi),e=[za.x,za.y,za.z],Vh(e,or,ar,cr,ka))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,Nn).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(Nn).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(gi[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),gi[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),gi[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),gi[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),gi[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),gi[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),gi[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),gi[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(gi),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(t){return this.min.fromArray(t.min),this.max.fromArray(t.max),this}},gi=[new H,new H,new H,new H,new H,new H,new H,new H],Nn=new H,Da=new ji,or=new H,ar=new H,cr=new H,Hi=new H,Gi=new H,ys=new H,no=new H,ka=new H,za=new H,_s=new H;function Vh(n,t,e,i,s){for(let r=0,o=n.length-3;r<=o;r+=3){_s.fromArray(n,r);let a=s.x*Math.abs(_s.x)+s.y*Math.abs(_s.y)+s.z*Math.abs(_s.z),c=t.dot(_s),l=e.dot(_s),h=i.dot(_s);if(Math.max(-Math.max(c,l,h),Math.min(c,l,h))>a)return!1}return!0}var xg=new ji,io=new H,Hh=new H,In=class{constructor(t=new H,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){let i=this.center;e!==void 0?i.copy(e):xg.setFromPoints(t).getCenter(i);let s=0;for(let r=0,o=t.length;r<o;r++)s=Math.max(s,i.distanceToSquared(t[r]));return this.radius=Math.sqrt(s),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){let e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){let i=this.center.distanceToSquared(t);return e.copy(t),i>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;io.subVectors(t,this.center);let e=io.lengthSq();if(e>this.radius*this.radius){let i=Math.sqrt(e),s=(i-this.radius)*.5;this.center.addScaledVector(io,s/i),this.radius+=s}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(Hh.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(io.copy(t.center).add(Hh)),this.expandByPoint(io.copy(t.center).sub(Hh))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(t){return this.radius=t.radius,this.center.fromArray(t.center),this}},xi=new H,Gh=new H,Ua=new H,Wi=new H,Wh=new H,Fa=new H,Xh=new H,ac=class{constructor(t=new H,e=new H(0,0,-1)){this.origin=t,this.direction=e}set(t,e){return this.origin.copy(t),this.direction.copy(e),this}copy(t){return this.origin.copy(t.origin),this.direction.copy(t.direction),this}at(t,e){return e.copy(this.origin).addScaledVector(this.direction,t)}lookAt(t){return this.direction.copy(t).sub(this.origin).normalize(),this}recast(t){return this.origin.copy(this.at(t,xi)),this}closestPointToPoint(t,e){e.subVectors(t,this.origin);let i=e.dot(this.direction);return i<0?e.copy(this.origin):e.copy(this.origin).addScaledVector(this.direction,i)}distanceToPoint(t){return Math.sqrt(this.distanceSqToPoint(t))}distanceSqToPoint(t){let e=xi.subVectors(t,this.origin).dot(this.direction);return e<0?this.origin.distanceToSquared(t):(xi.copy(this.origin).addScaledVector(this.direction,e),xi.distanceToSquared(t))}distanceSqToSegment(t,e,i,s){Gh.copy(t).add(e).multiplyScalar(.5),Ua.copy(e).sub(t).normalize(),Wi.copy(this.origin).sub(Gh);let r=t.distanceTo(e)*.5,o=-this.direction.dot(Ua),a=Wi.dot(this.direction),c=-Wi.dot(Ua),l=Wi.lengthSq(),h=Math.abs(1-o*o),u,f,d,g;if(h>0)if(u=o*c-a,f=o*a-c,g=r*h,u>=0)if(f>=-g)if(f<=g){let x=1/h;u*=x,f*=x,d=u*(u+o*f+2*a)+f*(o*u+f+2*c)+l}else f=r,u=Math.max(0,-(o*f+a)),d=-u*u+f*(f+2*c)+l;else f=-r,u=Math.max(0,-(o*f+a)),d=-u*u+f*(f+2*c)+l;else f<=-g?(u=Math.max(0,-(-o*r+a)),f=u>0?-r:Math.min(Math.max(-r,-c),r),d=-u*u+f*(f+2*c)+l):f<=g?(u=0,f=Math.min(Math.max(-r,-c),r),d=f*(f+2*c)+l):(u=Math.max(0,-(o*r+a)),f=u>0?r:Math.min(Math.max(-r,-c),r),d=-u*u+f*(f+2*c)+l);else f=o>0?-r:r,u=Math.max(0,-(o*f+a)),d=-u*u+f*(f+2*c)+l;return i&&i.copy(this.origin).addScaledVector(this.direction,u),s&&s.copy(Gh).addScaledVector(Ua,f),d}intersectSphere(t,e){xi.subVectors(t.center,this.origin);let i=xi.dot(this.direction),s=xi.dot(xi)-i*i,r=t.radius*t.radius;if(s>r)return null;let o=Math.sqrt(r-s),a=i-o,c=i+o;return c<0?null:a<0?this.at(c,e):this.at(a,e)}intersectsSphere(t){return t.radius<0?!1:this.distanceSqToPoint(t.center)<=t.radius*t.radius}distanceToPlane(t){let e=t.normal.dot(this.direction);if(e===0)return t.distanceToPoint(this.origin)===0?0:null;let i=-(this.origin.dot(t.normal)+t.constant)/e;return i>=0?i:null}intersectPlane(t,e){let i=this.distanceToPlane(t);return i===null?null:this.at(i,e)}intersectsPlane(t){let e=t.distanceToPoint(this.origin);return e===0||t.normal.dot(this.direction)*e<0}intersectBox(t,e){let i,s,r,o,a,c,l=1/this.direction.x,h=1/this.direction.y,u=1/this.direction.z,f=this.origin;return l>=0?(i=(t.min.x-f.x)*l,s=(t.max.x-f.x)*l):(i=(t.max.x-f.x)*l,s=(t.min.x-f.x)*l),h>=0?(r=(t.min.y-f.y)*h,o=(t.max.y-f.y)*h):(r=(t.max.y-f.y)*h,o=(t.min.y-f.y)*h),i>o||r>s||((r>i||isNaN(i))&&(i=r),(o<s||isNaN(s))&&(s=o),u>=0?(a=(t.min.z-f.z)*u,c=(t.max.z-f.z)*u):(a=(t.max.z-f.z)*u,c=(t.min.z-f.z)*u),i>c||a>s)||((a>i||i!==i)&&(i=a),(c<s||s!==s)&&(s=c),s<0)?null:this.at(i>=0?i:s,e)}intersectsBox(t){return this.intersectBox(t,xi)!==null}intersectTriangle(t,e,i,s,r){Wh.subVectors(e,t),Fa.subVectors(i,t),Xh.crossVectors(Wh,Fa);let o=this.direction.dot(Xh),a;if(o>0){if(s)return null;a=1}else if(o<0)a=-1,o=-o;else return null;Wi.subVectors(this.origin,t);let c=a*this.direction.dot(Fa.crossVectors(Wi,Fa));if(c<0)return null;let l=a*this.direction.dot(Wh.cross(Wi));if(l<0||c+l>o)return null;let h=-a*Wi.dot(Xh);return h<0?null:this.at(h/o,r)}applyMatrix4(t){return this.origin.applyMatrix4(t),this.direction.transformDirection(t),this}equals(t){return t.origin.equals(this.origin)&&t.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},Le=class n{constructor(t,e,i,s,r,o,a,c,l,h,u,f,d,g,x,m){n.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,i,s,r,o,a,c,l,h,u,f,d,g,x,m)}set(t,e,i,s,r,o,a,c,l,h,u,f,d,g,x,m){let p=this.elements;return p[0]=t,p[4]=e,p[8]=i,p[12]=s,p[1]=r,p[5]=o,p[9]=a,p[13]=c,p[2]=l,p[6]=h,p[10]=u,p[14]=f,p[3]=d,p[7]=g,p[11]=x,p[15]=m,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new n().fromArray(this.elements)}copy(t){let e=this.elements,i=t.elements;return e[0]=i[0],e[1]=i[1],e[2]=i[2],e[3]=i[3],e[4]=i[4],e[5]=i[5],e[6]=i[6],e[7]=i[7],e[8]=i[8],e[9]=i[9],e[10]=i[10],e[11]=i[11],e[12]=i[12],e[13]=i[13],e[14]=i[14],e[15]=i[15],this}copyPosition(t){let e=this.elements,i=t.elements;return e[12]=i[12],e[13]=i[13],e[14]=i[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,i){return t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),i.setFromMatrixColumn(this,2),this}makeBasis(t,e,i){return this.set(t.x,e.x,i.x,0,t.y,e.y,i.y,0,t.z,e.z,i.z,0,0,0,0,1),this}extractRotation(t){let e=this.elements,i=t.elements,s=1/lr.setFromMatrixColumn(t,0).length(),r=1/lr.setFromMatrixColumn(t,1).length(),o=1/lr.setFromMatrixColumn(t,2).length();return e[0]=i[0]*s,e[1]=i[1]*s,e[2]=i[2]*s,e[3]=0,e[4]=i[4]*r,e[5]=i[5]*r,e[6]=i[6]*r,e[7]=0,e[8]=i[8]*o,e[9]=i[9]*o,e[10]=i[10]*o,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,i=t.x,s=t.y,r=t.z,o=Math.cos(i),a=Math.sin(i),c=Math.cos(s),l=Math.sin(s),h=Math.cos(r),u=Math.sin(r);if(t.order==="XYZ"){let f=o*h,d=o*u,g=a*h,x=a*u;e[0]=c*h,e[4]=-c*u,e[8]=l,e[1]=d+g*l,e[5]=f-x*l,e[9]=-a*c,e[2]=x-f*l,e[6]=g+d*l,e[10]=o*c}else if(t.order==="YXZ"){let f=c*h,d=c*u,g=l*h,x=l*u;e[0]=f+x*a,e[4]=g*a-d,e[8]=o*l,e[1]=o*u,e[5]=o*h,e[9]=-a,e[2]=d*a-g,e[6]=x+f*a,e[10]=o*c}else if(t.order==="ZXY"){let f=c*h,d=c*u,g=l*h,x=l*u;e[0]=f-x*a,e[4]=-o*u,e[8]=g+d*a,e[1]=d+g*a,e[5]=o*h,e[9]=x-f*a,e[2]=-o*l,e[6]=a,e[10]=o*c}else if(t.order==="ZYX"){let f=o*h,d=o*u,g=a*h,x=a*u;e[0]=c*h,e[4]=g*l-d,e[8]=f*l+x,e[1]=c*u,e[5]=x*l+f,e[9]=d*l-g,e[2]=-l,e[6]=a*c,e[10]=o*c}else if(t.order==="YZX"){let f=o*c,d=o*l,g=a*c,x=a*l;e[0]=c*h,e[4]=x-f*u,e[8]=g*u+d,e[1]=u,e[5]=o*h,e[9]=-a*h,e[2]=-l*h,e[6]=d*u+g,e[10]=f-x*u}else if(t.order==="XZY"){let f=o*c,d=o*l,g=a*c,x=a*l;e[0]=c*h,e[4]=-u,e[8]=l*h,e[1]=f*u+x,e[5]=o*h,e[9]=d*u-g,e[2]=g*u-d,e[6]=a*h,e[10]=x*u+f}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(vg,t,yg)}lookAt(t,e,i){let s=this.elements;return gn.subVectors(t,e),gn.lengthSq()===0&&(gn.z=1),gn.normalize(),Xi.crossVectors(i,gn),Xi.lengthSq()===0&&(Math.abs(i.z)===1?gn.x+=1e-4:gn.z+=1e-4,gn.normalize(),Xi.crossVectors(i,gn)),Xi.normalize(),Na.crossVectors(gn,Xi),s[0]=Xi.x,s[4]=Na.x,s[8]=gn.x,s[1]=Xi.y,s[5]=Na.y,s[9]=gn.y,s[2]=Xi.z,s[6]=Na.z,s[10]=gn.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let i=t.elements,s=e.elements,r=this.elements,o=i[0],a=i[4],c=i[8],l=i[12],h=i[1],u=i[5],f=i[9],d=i[13],g=i[2],x=i[6],m=i[10],p=i[14],_=i[3],y=i[7],v=i[11],w=i[15],S=s[0],E=s[4],R=s[8],b=s[12],M=s[1],A=s[5],L=s[9],D=s[13],k=s[2],U=s[6],z=s[10],V=s[14],N=s[3],X=s[7],it=s[11],xt=s[15];return r[0]=o*S+a*M+c*k+l*N,r[4]=o*E+a*A+c*U+l*X,r[8]=o*R+a*L+c*z+l*it,r[12]=o*b+a*D+c*V+l*xt,r[1]=h*S+u*M+f*k+d*N,r[5]=h*E+u*A+f*U+d*X,r[9]=h*R+u*L+f*z+d*it,r[13]=h*b+u*D+f*V+d*xt,r[2]=g*S+x*M+m*k+p*N,r[6]=g*E+x*A+m*U+p*X,r[10]=g*R+x*L+m*z+p*it,r[14]=g*b+x*D+m*V+p*xt,r[3]=_*S+y*M+v*k+w*N,r[7]=_*E+y*A+v*U+w*X,r[11]=_*R+y*L+v*z+w*it,r[15]=_*b+y*D+v*V+w*xt,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],i=t[4],s=t[8],r=t[12],o=t[1],a=t[5],c=t[9],l=t[13],h=t[2],u=t[6],f=t[10],d=t[14],g=t[3],x=t[7],m=t[11],p=t[15];return g*(+r*c*u-s*l*u-r*a*f+i*l*f+s*a*d-i*c*d)+x*(+e*c*d-e*l*f+r*o*f-s*o*d+s*l*h-r*c*h)+m*(+e*l*u-e*a*d-r*o*u+i*o*d+r*a*h-i*l*h)+p*(-s*a*h-e*c*u+e*a*f+s*o*u-i*o*f+i*c*h)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,i){let s=this.elements;return t.isVector3?(s[12]=t.x,s[13]=t.y,s[14]=t.z):(s[12]=t,s[13]=e,s[14]=i),this}invert(){let t=this.elements,e=t[0],i=t[1],s=t[2],r=t[3],o=t[4],a=t[5],c=t[6],l=t[7],h=t[8],u=t[9],f=t[10],d=t[11],g=t[12],x=t[13],m=t[14],p=t[15],_=u*m*l-x*f*l+x*c*d-a*m*d-u*c*p+a*f*p,y=g*f*l-h*m*l-g*c*d+o*m*d+h*c*p-o*f*p,v=h*x*l-g*u*l+g*a*d-o*x*d-h*a*p+o*u*p,w=g*u*c-h*x*c-g*a*f+o*x*f+h*a*m-o*u*m,S=e*_+i*y+s*v+r*w;if(S===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let E=1/S;return t[0]=_*E,t[1]=(x*f*r-u*m*r-x*s*d+i*m*d+u*s*p-i*f*p)*E,t[2]=(a*m*r-x*c*r+x*s*l-i*m*l-a*s*p+i*c*p)*E,t[3]=(u*c*r-a*f*r-u*s*l+i*f*l+a*s*d-i*c*d)*E,t[4]=y*E,t[5]=(h*m*r-g*f*r+g*s*d-e*m*d-h*s*p+e*f*p)*E,t[6]=(g*c*r-o*m*r-g*s*l+e*m*l+o*s*p-e*c*p)*E,t[7]=(o*f*r-h*c*r+h*s*l-e*f*l-o*s*d+e*c*d)*E,t[8]=v*E,t[9]=(g*u*r-h*x*r-g*i*d+e*x*d+h*i*p-e*u*p)*E,t[10]=(o*x*r-g*a*r+g*i*l-e*x*l-o*i*p+e*a*p)*E,t[11]=(h*a*r-o*u*r-h*i*l+e*u*l+o*i*d-e*a*d)*E,t[12]=w*E,t[13]=(h*x*s-g*u*s+g*i*f-e*x*f-h*i*m+e*u*m)*E,t[14]=(g*a*s-o*x*s-g*i*c+e*x*c+o*i*m-e*a*m)*E,t[15]=(o*u*s-h*a*s+h*i*c-e*u*c-o*i*f+e*a*f)*E,this}scale(t){let e=this.elements,i=t.x,s=t.y,r=t.z;return e[0]*=i,e[4]*=s,e[8]*=r,e[1]*=i,e[5]*=s,e[9]*=r,e[2]*=i,e[6]*=s,e[10]*=r,e[3]*=i,e[7]*=s,e[11]*=r,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],i=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],s=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,i,s))}makeTranslation(t,e,i){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,i,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),i=Math.sin(t);return this.set(1,0,0,0,0,e,-i,0,0,i,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),i=Math.sin(t);return this.set(e,0,i,0,0,1,0,0,-i,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),i=Math.sin(t);return this.set(e,-i,0,0,i,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let i=Math.cos(e),s=Math.sin(e),r=1-i,o=t.x,a=t.y,c=t.z,l=r*o,h=r*a;return this.set(l*o+i,l*a-s*c,l*c+s*a,0,l*a+s*c,h*a+i,h*c-s*o,0,l*c-s*a,h*c+s*o,r*c*c+i,0,0,0,0,1),this}makeScale(t,e,i){return this.set(t,0,0,0,0,e,0,0,0,0,i,0,0,0,0,1),this}makeShear(t,e,i,s,r,o){return this.set(1,i,r,0,t,1,o,0,e,s,1,0,0,0,0,1),this}compose(t,e,i){let s=this.elements,r=e._x,o=e._y,a=e._z,c=e._w,l=r+r,h=o+o,u=a+a,f=r*l,d=r*h,g=r*u,x=o*h,m=o*u,p=a*u,_=c*l,y=c*h,v=c*u,w=i.x,S=i.y,E=i.z;return s[0]=(1-(x+p))*w,s[1]=(d+v)*w,s[2]=(g-y)*w,s[3]=0,s[4]=(d-v)*S,s[5]=(1-(f+p))*S,s[6]=(m+_)*S,s[7]=0,s[8]=(g+y)*E,s[9]=(m-_)*E,s[10]=(1-(f+x))*E,s[11]=0,s[12]=t.x,s[13]=t.y,s[14]=t.z,s[15]=1,this}decompose(t,e,i){let s=this.elements,r=lr.set(s[0],s[1],s[2]).length(),o=lr.set(s[4],s[5],s[6]).length(),a=lr.set(s[8],s[9],s[10]).length();this.determinant()<0&&(r=-r),t.x=s[12],t.y=s[13],t.z=s[14],On.copy(this);let l=1/r,h=1/o,u=1/a;return On.elements[0]*=l,On.elements[1]*=l,On.elements[2]*=l,On.elements[4]*=h,On.elements[5]*=h,On.elements[6]*=h,On.elements[8]*=u,On.elements[9]*=u,On.elements[10]*=u,e.setFromRotationMatrix(On),i.x=r,i.y=o,i.z=a,this}makePerspective(t,e,i,s,r,o,a=Vn,c=!1){let l=this.elements,h=2*r/(e-t),u=2*r/(i-s),f=(e+t)/(e-t),d=(i+s)/(i-s),g,x;if(c)g=r/(o-r),x=o*r/(o-r);else if(a===Vn)g=-(o+r)/(o-r),x=-2*o*r/(o-r);else if(a===lo)g=-o/(o-r),x=-o*r/(o-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return l[0]=h,l[4]=0,l[8]=f,l[12]=0,l[1]=0,l[5]=u,l[9]=d,l[13]=0,l[2]=0,l[6]=0,l[10]=g,l[14]=x,l[3]=0,l[7]=0,l[11]=-1,l[15]=0,this}makeOrthographic(t,e,i,s,r,o,a=Vn,c=!1){let l=this.elements,h=2/(e-t),u=2/(i-s),f=-(e+t)/(e-t),d=-(i+s)/(i-s),g,x;if(c)g=1/(o-r),x=o/(o-r);else if(a===Vn)g=-2/(o-r),x=-(o+r)/(o-r);else if(a===lo)g=-1/(o-r),x=-r/(o-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return l[0]=h,l[4]=0,l[8]=0,l[12]=f,l[1]=0,l[5]=u,l[9]=0,l[13]=d,l[2]=0,l[6]=0,l[10]=g,l[14]=x,l[3]=0,l[7]=0,l[11]=0,l[15]=1,this}equals(t){let e=this.elements,i=t.elements;for(let s=0;s<16;s++)if(e[s]!==i[s])return!1;return!0}fromArray(t,e=0){for(let i=0;i<16;i++)this.elements[i]=t[i+e];return this}toArray(t=[],e=0){let i=this.elements;return t[e]=i[0],t[e+1]=i[1],t[e+2]=i[2],t[e+3]=i[3],t[e+4]=i[4],t[e+5]=i[5],t[e+6]=i[6],t[e+7]=i[7],t[e+8]=i[8],t[e+9]=i[9],t[e+10]=i[10],t[e+11]=i[11],t[e+12]=i[12],t[e+13]=i[13],t[e+14]=i[14],t[e+15]=i[15],t}},lr=new H,On=new Le,vg=new H(0,0,0),yg=new H(1,1,1),Xi=new H,Na=new H,gn=new H,yp=new Le,_p=new Gn,Pn=class n{constructor(t=0,e=0,i=0,s=n.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=i,this._order=s}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,i,s=this._order){return this._x=t,this._y=e,this._z=i,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,i=!0){let s=t.elements,r=s[0],o=s[4],a=s[8],c=s[1],l=s[5],h=s[9],u=s[2],f=s[6],d=s[10];switch(e){case"XYZ":this._y=Math.asin(ne(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-h,d),this._z=Math.atan2(-o,r)):(this._x=Math.atan2(f,l),this._z=0);break;case"YXZ":this._x=Math.asin(-ne(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(a,d),this._z=Math.atan2(c,l)):(this._y=Math.atan2(-u,r),this._z=0);break;case"ZXY":this._x=Math.asin(ne(f,-1,1)),Math.abs(f)<.9999999?(this._y=Math.atan2(-u,d),this._z=Math.atan2(-o,l)):(this._y=0,this._z=Math.atan2(c,r));break;case"ZYX":this._y=Math.asin(-ne(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(f,d),this._z=Math.atan2(c,r)):(this._x=0,this._z=Math.atan2(-o,l));break;case"YZX":this._z=Math.asin(ne(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(-h,l),this._y=Math.atan2(-u,r)):(this._x=0,this._y=Math.atan2(a,d));break;case"XZY":this._z=Math.asin(-ne(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(f,l),this._y=Math.atan2(a,r)):(this._x=Math.atan2(-h,d),this._y=0);break;default:console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,i===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,i){return yp.makeRotationFromQuaternion(t),this.setFromRotationMatrix(yp,e,i)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return _p.setFromEuler(this),this.setFromQuaternion(_p,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};Pn.DEFAULT_ORDER="XYZ";var fo=class{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}},_g=0,Mp=new H,hr=new Gn,vi=new Le,Oa=new H,so=new H,Mg=new H,bg=new Gn,bp=new H(1,0,0),wp=new H(0,1,0),Sp=new H(0,0,1),Tp={type:"added"},wg={type:"removed"},ur={type:"childadded",child:null},qh={type:"childremoved",child:null},Ln=class n extends Si{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:_g++}),this.uuid=$i(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=n.DEFAULT_UP.clone();let t=new H,e=new Pn,i=new Gn,s=new H(1,1,1);function r(){i.setFromEuler(e,!1)}function o(){e.setFromQuaternion(i,void 0,!1)}e._onChange(r),i._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:i},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new Le},normalMatrix:{value:new Jt}}),this.matrix=new Le,this.matrixWorld=new Le,this.matrixAutoUpdate=n.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=n.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new fo,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.userData={}}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return hr.setFromAxisAngle(t,e),this.quaternion.multiply(hr),this}rotateOnWorldAxis(t,e){return hr.setFromAxisAngle(t,e),this.quaternion.premultiply(hr),this}rotateX(t){return this.rotateOnAxis(bp,t)}rotateY(t){return this.rotateOnAxis(wp,t)}rotateZ(t){return this.rotateOnAxis(Sp,t)}translateOnAxis(t,e){return Mp.copy(t).applyQuaternion(this.quaternion),this.position.add(Mp.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(bp,t)}translateY(t){return this.translateOnAxis(wp,t)}translateZ(t){return this.translateOnAxis(Sp,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(vi.copy(this.matrixWorld).invert())}lookAt(t,e,i){t.isVector3?Oa.copy(t):Oa.set(t,e,i);let s=this.parent;this.updateWorldMatrix(!0,!1),so.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?vi.lookAt(so,Oa,this.up):vi.lookAt(Oa,so,this.up),this.quaternion.setFromRotationMatrix(vi),s&&(vi.extractRotation(s.matrixWorld),hr.setFromRotationMatrix(vi),this.quaternion.premultiply(hr.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(console.error("THREE.Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(Tp),ur.child=t,this.dispatchEvent(ur),ur.child=null):console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let i=0;i<arguments.length;i++)this.remove(arguments[i]);return this}let e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(wg),qh.child=t,this.dispatchEvent(qh),qh.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),vi.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),vi.multiply(t.parent.matrixWorld)),t.applyMatrix4(vi),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(Tp),ur.child=t,this.dispatchEvent(ur),ur.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let i=0,s=this.children.length;i<s;i++){let o=this.children[i].getObjectByProperty(t,e);if(o!==void 0)return o}}getObjectsByProperty(t,e,i=[]){this[t]===e&&i.push(this);let s=this.children;for(let r=0,o=s.length;r<o;r++)s[r].getObjectsByProperty(t,e,i);return i}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(so,t,Mg),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(so,bg,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}traverse(t){t(this);let e=this.children;for(let i=0,s=e.length;i<s;i++)e[i].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let e=this.children;for(let i=0,s=e.length;i<s;i++)e[i].traverseVisible(t)}traverseAncestors(t){let e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale),this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let e=this.children;for(let i=0,s=e.length;i<s;i++)e[i].updateMatrixWorld(t)}updateWorldMatrix(t,e){let i=this.parent;if(t===!0&&i!==null&&i.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),e===!0){let s=this.children;for(let r=0,o=s.length;r<o;r++)s[r].updateWorldMatrix(!1,!0)}}toJSON(t){let e=t===void 0||typeof t=="string",i={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},i.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let s={};s.uuid=this.uuid,s.type=this.type,this.name!==""&&(s.name=this.name),this.castShadow===!0&&(s.castShadow=!0),this.receiveShadow===!0&&(s.receiveShadow=!0),this.visible===!1&&(s.visible=!1),this.frustumCulled===!1&&(s.frustumCulled=!1),this.renderOrder!==0&&(s.renderOrder=this.renderOrder),Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.matrixAutoUpdate===!1&&(s.matrixAutoUpdate=!1),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.geometryInfo=this._geometryInfo.map(a=>({...a,boundingBox:a.boundingBox?a.boundingBox.toJSON():void 0,boundingSphere:a.boundingSphere?a.boundingSphere.toJSON():void 0})),s.instanceInfo=this._instanceInfo.map(a=>({...a})),s.availableInstanceIds=this._availableInstanceIds.slice(),s.availableGeometryIds=this._availableGeometryIds.slice(),s.nextIndexStart=this._nextIndexStart,s.nextVertexStart=this._nextVertexStart,s.geometryCount=this._geometryCount,s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.matricesTexture=this._matricesTexture.toJSON(t),s.indirectTexture=this._indirectTexture.toJSON(t),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(s.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(s.boundingBox=this.boundingBox.toJSON()));function r(a,c){return a[c.uuid]===void 0&&(a[c.uuid]=c.toJSON(t)),c.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(t.geometries,this.geometry);let a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){let c=a.shapes;if(Array.isArray(c))for(let l=0,h=c.length;l<h;l++){let u=c[l];r(t.shapes,u)}else r(t.shapes,c)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(t.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let a=[];for(let c=0,l=this.material.length;c<l;c++)a.push(r(t.materials,this.material[c]));s.material=a}else s.material=r(t.materials,this.material);if(this.children.length>0){s.children=[];for(let a=0;a<this.children.length;a++)s.children.push(this.children[a].toJSON(t).object)}if(this.animations.length>0){s.animations=[];for(let a=0;a<this.animations.length;a++){let c=this.animations[a];s.animations.push(r(t.animations,c))}}if(e){let a=o(t.geometries),c=o(t.materials),l=o(t.textures),h=o(t.images),u=o(t.shapes),f=o(t.skeletons),d=o(t.animations),g=o(t.nodes);a.length>0&&(i.geometries=a),c.length>0&&(i.materials=c),l.length>0&&(i.textures=l),h.length>0&&(i.images=h),u.length>0&&(i.shapes=u),f.length>0&&(i.skeletons=f),d.length>0&&(i.animations=d),g.length>0&&(i.nodes=g)}return i.object=s,i;function o(a){let c=[];for(let l in a){let h=a[l];delete h.metadata,c.push(h)}return c}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let i=0;i<t.children.length;i++){let s=t.children[i];this.add(s.clone())}return this}};Ln.DEFAULT_UP=new H(0,1,0);Ln.DEFAULT_MATRIX_AUTO_UPDATE=!0;Ln.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var Bn=new H,yi=new H,Yh=new H,_i=new H,fr=new H,dr=new H,Ep=new H,Zh=new H,Jh=new H,$h=new H,Kh=new ie,jh=new ie,Qh=new ie,Zi=class n{constructor(t=new H,e=new H,i=new H){this.a=t,this.b=e,this.c=i}static getNormal(t,e,i,s){s.subVectors(i,e),Bn.subVectors(t,e),s.cross(Bn);let r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(t,e,i,s,r){Bn.subVectors(s,e),yi.subVectors(i,e),Yh.subVectors(t,e);let o=Bn.dot(Bn),a=Bn.dot(yi),c=Bn.dot(Yh),l=yi.dot(yi),h=yi.dot(Yh),u=o*l-a*a;if(u===0)return r.set(0,0,0),null;let f=1/u,d=(l*c-a*h)*f,g=(o*h-a*c)*f;return r.set(1-d-g,g,d)}static containsPoint(t,e,i,s){return this.getBarycoord(t,e,i,s,_i)===null?!1:_i.x>=0&&_i.y>=0&&_i.x+_i.y<=1}static getInterpolation(t,e,i,s,r,o,a,c){return this.getBarycoord(t,e,i,s,_i)===null?(c.x=0,c.y=0,"z"in c&&(c.z=0),"w"in c&&(c.w=0),null):(c.setScalar(0),c.addScaledVector(r,_i.x),c.addScaledVector(o,_i.y),c.addScaledVector(a,_i.z),c)}static getInterpolatedAttribute(t,e,i,s,r,o){return Kh.setScalar(0),jh.setScalar(0),Qh.setScalar(0),Kh.fromBufferAttribute(t,e),jh.fromBufferAttribute(t,i),Qh.fromBufferAttribute(t,s),o.setScalar(0),o.addScaledVector(Kh,r.x),o.addScaledVector(jh,r.y),o.addScaledVector(Qh,r.z),o}static isFrontFacing(t,e,i,s){return Bn.subVectors(i,e),yi.subVectors(t,e),Bn.cross(yi).dot(s)<0}set(t,e,i){return this.a.copy(t),this.b.copy(e),this.c.copy(i),this}setFromPointsAndIndices(t,e,i,s){return this.a.copy(t[e]),this.b.copy(t[i]),this.c.copy(t[s]),this}setFromAttributeAndIndices(t,e,i,s){return this.a.fromBufferAttribute(t,e),this.b.fromBufferAttribute(t,i),this.c.fromBufferAttribute(t,s),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return Bn.subVectors(this.c,this.b),yi.subVectors(this.a,this.b),Bn.cross(yi).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return n.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,e){return n.getBarycoord(t,this.a,this.b,this.c,e)}getInterpolation(t,e,i,s,r){return n.getInterpolation(t,this.a,this.b,this.c,e,i,s,r)}containsPoint(t){return n.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return n.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,e){let i=this.a,s=this.b,r=this.c,o,a;fr.subVectors(s,i),dr.subVectors(r,i),Zh.subVectors(t,i);let c=fr.dot(Zh),l=dr.dot(Zh);if(c<=0&&l<=0)return e.copy(i);Jh.subVectors(t,s);let h=fr.dot(Jh),u=dr.dot(Jh);if(h>=0&&u<=h)return e.copy(s);let f=c*u-h*l;if(f<=0&&c>=0&&h<=0)return o=c/(c-h),e.copy(i).addScaledVector(fr,o);$h.subVectors(t,r);let d=fr.dot($h),g=dr.dot($h);if(g>=0&&d<=g)return e.copy(r);let x=d*l-c*g;if(x<=0&&l>=0&&g<=0)return a=l/(l-g),e.copy(i).addScaledVector(dr,a);let m=h*g-d*u;if(m<=0&&u-h>=0&&d-g>=0)return Ep.subVectors(r,s),a=(u-h)/(u-h+(d-g)),e.copy(s).addScaledVector(Ep,a);let p=1/(m+x+f);return o=x*p,a=f*p,e.copy(i).addScaledVector(fr,o).addScaledVector(dr,a)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}},b0={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},qi={h:0,s:0,l:0},Ba={h:0,s:0,l:0};function tu(n,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?n+(t-n)*6*e:e<1/2?t:e<2/3?n+(t-n)*6*(2/3-e):n}var Qt=class{constructor(t,e,i){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,i)}set(t,e,i){if(e===void 0&&i===void 0){let s=t;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(t,e,i);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=vn){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,re.colorSpaceToWorking(this,e),this}setRGB(t,e,i,s=re.workingColorSpace){return this.r=t,this.g=e,this.b=i,re.colorSpaceToWorking(this,s),this}setHSL(t,e,i,s=re.workingColorSpace){if(t=dg(t,1),e=ne(e,0,1),i=ne(i,0,1),e===0)this.r=this.g=this.b=i;else{let r=i<=.5?i*(1+e):i+e-i*e,o=2*i-r;this.r=tu(o,r,t+1/3),this.g=tu(o,r,t),this.b=tu(o,r,t-1/3)}return re.colorSpaceToWorking(this,s),this}setStyle(t,e=vn){function i(r){r!==void 0&&parseFloat(r)<1&&console.warn("THREE.Color: Alpha component of "+t+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(t)){let r,o=s[1],a=s[2];switch(o){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return i(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,e);if(r=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return i(r[4]),this.setRGB(Math.min(100,parseInt(r[1],10))/100,Math.min(100,parseInt(r[2],10))/100,Math.min(100,parseInt(r[3],10))/100,e);break;case"hsl":case"hsla":if(r=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return i(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,e);break;default:console.warn("THREE.Color: Unknown color model "+t)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(t)){let r=s[1],o=r.length;if(o===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,e);if(o===6)return this.setHex(parseInt(r,16),e);console.warn("THREE.Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=vn){let i=b0[t.toLowerCase()];return i!==void 0?this.setHex(i,e):console.warn("THREE.Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=bi(t.r),this.g=bi(t.g),this.b=bi(t.b),this}copyLinearToSRGB(t){return this.r=xr(t.r),this.g=xr(t.g),this.b=xr(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=vn){return re.workingToColorSpace(Ge.copy(this),t),Math.round(ne(Ge.r*255,0,255))*65536+Math.round(ne(Ge.g*255,0,255))*256+Math.round(ne(Ge.b*255,0,255))}getHexString(t=vn){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=re.workingColorSpace){re.workingToColorSpace(Ge.copy(this),e);let i=Ge.r,s=Ge.g,r=Ge.b,o=Math.max(i,s,r),a=Math.min(i,s,r),c,l,h=(a+o)/2;if(a===o)c=0,l=0;else{let u=o-a;switch(l=h<=.5?u/(o+a):u/(2-o-a),o){case i:c=(s-r)/u+(s<r?6:0);break;case s:c=(r-i)/u+2;break;case r:c=(i-s)/u+4;break}c/=6}return t.h=c,t.s=l,t.l=h,t}getRGB(t,e=re.workingColorSpace){return re.workingToColorSpace(Ge.copy(this),e),t.r=Ge.r,t.g=Ge.g,t.b=Ge.b,t}getStyle(t=vn){re.workingToColorSpace(Ge.copy(this),t);let e=Ge.r,i=Ge.g,s=Ge.b;return t!==vn?`color(${t} ${e.toFixed(3)} ${i.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(i*255)},${Math.round(s*255)})`}offsetHSL(t,e,i){return this.getHSL(qi),this.setHSL(qi.h+t,qi.s+e,qi.l+i)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,i){return this.r=t.r+(e.r-t.r)*i,this.g=t.g+(e.g-t.g)*i,this.b=t.b+(e.b-t.b)*i,this}lerpHSL(t,e){this.getHSL(qi),t.getHSL(Ba);let i=Uh(qi.h,Ba.h,e),s=Uh(qi.s,Ba.s,e),r=Uh(qi.l,Ba.l,e);return this.setHSL(i,s,r),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){let e=this.r,i=this.g,s=this.b,r=t.elements;return this.r=r[0]*e+r[3]*i+r[6]*s,this.g=r[1]*e+r[4]*i+r[7]*s,this.b=r[2]*e+r[5]*i+r[8]*s,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},Ge=new Qt;Qt.NAMES=b0;var Sg=0,As=class extends Si{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:Sg++}),this.uuid=$i(),this.name="",this.type="Material",this.blending=Ss,this.side=wi,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=ja,this.blendDst=Qa,this.blendEquation=Ki,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new Qt(0,0,0),this.blendAlpha=0,this.depthFunc=Ts,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=au,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=ws,this.stencilZFail=ws,this.stencilZPass=ws,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(let e in t){let i=t[e];if(i===void 0){console.warn(`THREE.Material: parameter '${e}' has value of undefined.`);continue}let s=this[e];if(s===void 0){console.warn(`THREE.Material: '${e}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(i):s&&s.isVector3&&i&&i.isVector3?s.copy(i):this[e]=i}}toJSON(t){let e=t===void 0||typeof t=="string";e&&(t={textures:{},images:{}});let i={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};i.uuid=this.uuid,i.type=this.type,this.name!==""&&(i.name=this.name),this.color&&this.color.isColor&&(i.color=this.color.getHex()),this.roughness!==void 0&&(i.roughness=this.roughness),this.metalness!==void 0&&(i.metalness=this.metalness),this.sheen!==void 0&&(i.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(i.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(i.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(i.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(i.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(i.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(i.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(i.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(i.shininess=this.shininess),this.clearcoat!==void 0&&(i.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(i.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(i.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(i.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(i.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,i.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(i.sheenColorMap=this.sheenColorMap.toJSON(t).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(i.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(t).uuid),this.dispersion!==void 0&&(i.dispersion=this.dispersion),this.iridescence!==void 0&&(i.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(i.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(i.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(i.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(i.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(i.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(i.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(i.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(i.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(i.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(i.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(i.lightMap=this.lightMap.toJSON(t).uuid,i.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(i.aoMap=this.aoMap.toJSON(t).uuid,i.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(i.bumpMap=this.bumpMap.toJSON(t).uuid,i.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(i.normalMap=this.normalMap.toJSON(t).uuid,i.normalMapType=this.normalMapType,i.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(i.displacementMap=this.displacementMap.toJSON(t).uuid,i.displacementScale=this.displacementScale,i.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(i.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(i.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(i.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(i.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(i.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(i.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(i.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(i.combine=this.combine)),this.envMapRotation!==void 0&&(i.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(i.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(i.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(i.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(i.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(i.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(i.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(i.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(i.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(i.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(i.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(i.size=this.size),this.shadowSide!==null&&(i.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(i.sizeAttenuation=this.sizeAttenuation),this.blending!==Ss&&(i.blending=this.blending),this.side!==wi&&(i.side=this.side),this.vertexColors===!0&&(i.vertexColors=!0),this.opacity<1&&(i.opacity=this.opacity),this.transparent===!0&&(i.transparent=!0),this.blendSrc!==ja&&(i.blendSrc=this.blendSrc),this.blendDst!==Qa&&(i.blendDst=this.blendDst),this.blendEquation!==Ki&&(i.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(i.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(i.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(i.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(i.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(i.blendAlpha=this.blendAlpha),this.depthFunc!==Ts&&(i.depthFunc=this.depthFunc),this.depthTest===!1&&(i.depthTest=this.depthTest),this.depthWrite===!1&&(i.depthWrite=this.depthWrite),this.colorWrite===!1&&(i.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(i.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==au&&(i.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(i.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(i.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==ws&&(i.stencilFail=this.stencilFail),this.stencilZFail!==ws&&(i.stencilZFail=this.stencilZFail),this.stencilZPass!==ws&&(i.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(i.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(i.rotation=this.rotation),this.polygonOffset===!0&&(i.polygonOffset=!0),this.polygonOffsetFactor!==0&&(i.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(i.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(i.linewidth=this.linewidth),this.dashSize!==void 0&&(i.dashSize=this.dashSize),this.gapSize!==void 0&&(i.gapSize=this.gapSize),this.scale!==void 0&&(i.scale=this.scale),this.dithering===!0&&(i.dithering=!0),this.alphaTest>0&&(i.alphaTest=this.alphaTest),this.alphaHash===!0&&(i.alphaHash=!0),this.alphaToCoverage===!0&&(i.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(i.premultipliedAlpha=!0),this.forceSinglePass===!0&&(i.forceSinglePass=!0),this.wireframe===!0&&(i.wireframe=!0),this.wireframeLinewidth>1&&(i.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(i.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(i.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(i.flatShading=!0),this.visible===!1&&(i.visible=!1),this.toneMapped===!1&&(i.toneMapped=!1),this.fog===!1&&(i.fog=!1),Object.keys(this.userData).length>0&&(i.userData=this.userData);function s(r){let o=[];for(let a in r){let c=r[a];delete c.metadata,o.push(c)}return o}if(e){let r=s(t.textures),o=s(t.images);r.length>0&&(i.textures=r),o.length>0&&(i.images=o)}return i}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;let e=t.clippingPlanes,i=null;if(e!==null){let s=e.length;i=new Array(s);for(let r=0;r!==s;++r)i[r]=e[r].clone()}return this.clippingPlanes=i,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}},po=class extends As{constructor(t){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new Qt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Pn,this.combine=pu,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.fog=t.fog,this}},Mi=Tg();function Tg(){let n=new ArrayBuffer(4),t=new Float32Array(n),e=new Uint32Array(n),i=new Uint32Array(512),s=new Uint32Array(512);for(let c=0;c<256;++c){let l=c-127;l<-27?(i[c]=0,i[c|256]=32768,s[c]=24,s[c|256]=24):l<-14?(i[c]=1024>>-l-14,i[c|256]=1024>>-l-14|32768,s[c]=-l-1,s[c|256]=-l-1):l<=15?(i[c]=l+15<<10,i[c|256]=l+15<<10|32768,s[c]=13,s[c|256]=13):l<128?(i[c]=31744,i[c|256]=64512,s[c]=24,s[c|256]=24):(i[c]=31744,i[c|256]=64512,s[c]=13,s[c|256]=13)}let r=new Uint32Array(2048),o=new Uint32Array(64),a=new Uint32Array(64);for(let c=1;c<1024;++c){let l=c<<13,h=0;for(;(l&8388608)===0;)l<<=1,h-=8388608;l&=-8388609,h+=947912704,r[c]=l|h}for(let c=1024;c<2048;++c)r[c]=939524096+(c-1024<<13);for(let c=1;c<31;++c)o[c]=c<<23;o[31]=1199570944,o[32]=2147483648;for(let c=33;c<63;++c)o[c]=2147483648+(c-32<<23);o[63]=3347054592;for(let c=1;c<64;++c)c!==32&&(a[c]=1024);return{floatView:t,uint32View:e,baseTable:i,shiftTable:s,mantissaTable:r,exponentTable:o,offsetTable:a}}function sn(n){Math.abs(n)>65504&&console.warn("THREE.DataUtils.toHalfFloat(): Value out of range."),n=ne(n,-65504,65504),Mi.floatView[0]=n;let t=Mi.uint32View[0],e=t>>23&511;return Mi.baseTable[e]+((t&8388607)>>Mi.shiftTable[e])}function oo(n){let t=n>>10;return Mi.uint32View[0]=Mi.mantissaTable[Mi.offsetTable[t]+(n&1023)]+Mi.exponentTable[t],Mi.floatView[0]}var mo=class{static toHalfFloat(t){return sn(t)}static fromHalfFloat(t){return oo(t)}},Ce=new H,Va=new jt,Eg=0,Te=class{constructor(t,e,i=!1){if(Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:Eg++}),this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=i,this.usage=nc,this.updateRanges=[],this.gpuType=si,this.version=0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this}copyAt(t,e,i){t*=this.itemSize,i*=e.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[t+s]=e.array[i+s];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,i=this.count;e<i;e++)Va.fromBufferAttribute(this,e),Va.applyMatrix3(t),this.setXY(e,Va.x,Va.y);else if(this.itemSize===3)for(let e=0,i=this.count;e<i;e++)Ce.fromBufferAttribute(this,e),Ce.applyMatrix3(t),this.setXYZ(e,Ce.x,Ce.y,Ce.z);return this}applyMatrix4(t){for(let e=0,i=this.count;e<i;e++)Ce.fromBufferAttribute(this,e),Ce.applyMatrix4(t),this.setXYZ(e,Ce.x,Ce.y,Ce.z);return this}applyNormalMatrix(t){for(let e=0,i=this.count;e<i;e++)Ce.fromBufferAttribute(this,e),Ce.applyNormalMatrix(t),this.setXYZ(e,Ce.x,Ce.y,Ce.z);return this}transformDirection(t){for(let e=0,i=this.count;e<i;e++)Ce.fromBufferAttribute(this,e),Ce.transformDirection(t),this.setXYZ(e,Ce.x,Ce.y,Ce.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let i=this.array[t*this.itemSize+e];return this.normalized&&(i=rn(i,this.array)),i}setComponent(t,e,i){return this.normalized&&(i=$t(i,this.array)),this.array[t*this.itemSize+e]=i,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=rn(e,this.array)),e}setX(t,e){return this.normalized&&(e=$t(e,this.array)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=rn(e,this.array)),e}setY(t,e){return this.normalized&&(e=$t(e,this.array)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=rn(e,this.array)),e}setZ(t,e){return this.normalized&&(e=$t(e,this.array)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=rn(e,this.array)),e}setW(t,e){return this.normalized&&(e=$t(e,this.array)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,i){return t*=this.itemSize,this.normalized&&(e=$t(e,this.array),i=$t(i,this.array)),this.array[t+0]=e,this.array[t+1]=i,this}setXYZ(t,e,i,s){return t*=this.itemSize,this.normalized&&(e=$t(e,this.array),i=$t(i,this.array),s=$t(s,this.array)),this.array[t+0]=e,this.array[t+1]=i,this.array[t+2]=s,this}setXYZW(t,e,i,s,r){return t*=this.itemSize,this.normalized&&(e=$t(e,this.array),i=$t(i,this.array),s=$t(s,this.array),r=$t(r,this.array)),this.array[t+0]=e,this.array[t+1]=i,this.array[t+2]=s,this.array[t+3]=r,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(t.name=this.name),this.usage!==nc&&(t.usage=this.usage),t}};var go=class extends Te{constructor(t,e,i){super(new Uint16Array(t),e,i)}};var xo=class extends Te{constructor(t,e,i){super(new Uint32Array(t),e,i)}},vo=class extends Te{constructor(t,e,i){super(new Uint16Array(t),e,i),this.isFloat16BufferAttribute=!0}getX(t){let e=oo(this.array[t*this.itemSize]);return this.normalized&&(e=rn(e,this.array)),e}setX(t,e){return this.normalized&&(e=$t(e,this.array)),this.array[t*this.itemSize]=sn(e),this}getY(t){let e=oo(this.array[t*this.itemSize+1]);return this.normalized&&(e=rn(e,this.array)),e}setY(t,e){return this.normalized&&(e=$t(e,this.array)),this.array[t*this.itemSize+1]=sn(e),this}getZ(t){let e=oo(this.array[t*this.itemSize+2]);return this.normalized&&(e=rn(e,this.array)),e}setZ(t,e){return this.normalized&&(e=$t(e,this.array)),this.array[t*this.itemSize+2]=sn(e),this}getW(t){let e=oo(this.array[t*this.itemSize+3]);return this.normalized&&(e=rn(e,this.array)),e}setW(t,e){return this.normalized&&(e=$t(e,this.array)),this.array[t*this.itemSize+3]=sn(e),this}setXY(t,e,i){return t*=this.itemSize,this.normalized&&(e=$t(e,this.array),i=$t(i,this.array)),this.array[t+0]=sn(e),this.array[t+1]=sn(i),this}setXYZ(t,e,i,s){return t*=this.itemSize,this.normalized&&(e=$t(e,this.array),i=$t(i,this.array),s=$t(s,this.array)),this.array[t+0]=sn(e),this.array[t+1]=sn(i),this.array[t+2]=sn(s),this}setXYZW(t,e,i,s,r){return t*=this.itemSize,this.normalized&&(e=$t(e,this.array),i=$t(i,this.array),s=$t(s,this.array),r=$t(r,this.array)),this.array[t+0]=sn(e),this.array[t+1]=sn(i),this.array[t+2]=sn(s),this.array[t+3]=sn(r),this}},ae=class extends Te{constructor(t,e,i){super(new Float32Array(t),e,i)}},Ag=0,Rn=new Le,eu=new Ln,pr=new H,xn=new ji,ro=new ji,Ne=new H,Ae=class n extends Si{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:Ag++}),this.uuid=$i(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={}}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(Au(t)?xo:go)(t,1):this.index=t,this}setIndirect(t){return this.indirect=t,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,i=0){this.groups.push({start:t,count:e,materialIndex:i})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){let e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);let i=this.attributes.normal;if(i!==void 0){let r=new Jt().getNormalMatrix(t);i.applyNormalMatrix(r),i.needsUpdate=!0}let s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(t),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}applyQuaternion(t){return Rn.makeRotationFromQuaternion(t),this.applyMatrix4(Rn),this}rotateX(t){return Rn.makeRotationX(t),this.applyMatrix4(Rn),this}rotateY(t){return Rn.makeRotationY(t),this.applyMatrix4(Rn),this}rotateZ(t){return Rn.makeRotationZ(t),this.applyMatrix4(Rn),this}translate(t,e,i){return Rn.makeTranslation(t,e,i),this.applyMatrix4(Rn),this}scale(t,e,i){return Rn.makeScale(t,e,i),this.applyMatrix4(Rn),this}lookAt(t){return eu.lookAt(t),eu.updateMatrix(),this.applyMatrix4(eu.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(pr).negate(),this.translate(pr.x,pr.y,pr.z),this}setFromPoints(t){let e=this.getAttribute("position");if(e===void 0){let i=[];for(let s=0,r=t.length;s<r;s++){let o=t[s];i.push(o.x,o.y,o.z||0)}this.setAttribute("position",new ae(i,3))}else{let i=Math.min(t.length,e.count);for(let s=0;s<i;s++){let r=t[s];e.setXYZ(s,r.x,r.y,r.z||0)}t.length>e.count&&console.warn("THREE.BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new ji);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new H(-1/0,-1/0,-1/0),new H(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let i=0,s=e.length;i<s;i++){let r=e[i];xn.setFromBufferAttribute(r),this.morphTargetsRelative?(Ne.addVectors(this.boundingBox.min,xn.min),this.boundingBox.expandByPoint(Ne),Ne.addVectors(this.boundingBox.max,xn.max),this.boundingBox.expandByPoint(Ne)):(this.boundingBox.expandByPoint(xn.min),this.boundingBox.expandByPoint(xn.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new In);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new H,1/0);return}if(t){let i=this.boundingSphere.center;if(xn.setFromBufferAttribute(t),e)for(let r=0,o=e.length;r<o;r++){let a=e[r];ro.setFromBufferAttribute(a),this.morphTargetsRelative?(Ne.addVectors(xn.min,ro.min),xn.expandByPoint(Ne),Ne.addVectors(xn.max,ro.max),xn.expandByPoint(Ne)):(xn.expandByPoint(ro.min),xn.expandByPoint(ro.max))}xn.getCenter(i);let s=0;for(let r=0,o=t.count;r<o;r++)Ne.fromBufferAttribute(t,r),s=Math.max(s,i.distanceToSquared(Ne));if(e)for(let r=0,o=e.length;r<o;r++){let a=e[r],c=this.morphTargetsRelative;for(let l=0,h=a.count;l<h;l++)Ne.fromBufferAttribute(a,l),c&&(pr.fromBufferAttribute(t,l),Ne.add(pr)),s=Math.max(s,i.distanceToSquared(Ne))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let i=e.position,s=e.normal,r=e.uv;this.hasAttribute("tangent")===!1&&this.setAttribute("tangent",new Te(new Float32Array(4*i.count),4));let o=this.getAttribute("tangent"),a=[],c=[];for(let R=0;R<i.count;R++)a[R]=new H,c[R]=new H;let l=new H,h=new H,u=new H,f=new jt,d=new jt,g=new jt,x=new H,m=new H;function p(R,b,M){l.fromBufferAttribute(i,R),h.fromBufferAttribute(i,b),u.fromBufferAttribute(i,M),f.fromBufferAttribute(r,R),d.fromBufferAttribute(r,b),g.fromBufferAttribute(r,M),h.sub(l),u.sub(l),d.sub(f),g.sub(f);let A=1/(d.x*g.y-g.x*d.y);isFinite(A)&&(x.copy(h).multiplyScalar(g.y).addScaledVector(u,-d.y).multiplyScalar(A),m.copy(u).multiplyScalar(d.x).addScaledVector(h,-g.x).multiplyScalar(A),a[R].add(x),a[b].add(x),a[M].add(x),c[R].add(m),c[b].add(m),c[M].add(m))}let _=this.groups;_.length===0&&(_=[{start:0,count:t.count}]);for(let R=0,b=_.length;R<b;++R){let M=_[R],A=M.start,L=M.count;for(let D=A,k=A+L;D<k;D+=3)p(t.getX(D+0),t.getX(D+1),t.getX(D+2))}let y=new H,v=new H,w=new H,S=new H;function E(R){w.fromBufferAttribute(s,R),S.copy(w);let b=a[R];y.copy(b),y.sub(w.multiplyScalar(w.dot(b))).normalize(),v.crossVectors(S,b);let A=v.dot(c[R])<0?-1:1;o.setXYZW(R,y.x,y.y,y.z,A)}for(let R=0,b=_.length;R<b;++R){let M=_[R],A=M.start,L=M.count;for(let D=A,k=A+L;D<k;D+=3)E(t.getX(D+0)),E(t.getX(D+1)),E(t.getX(D+2))}}computeVertexNormals(){let t=this.index,e=this.getAttribute("position");if(e!==void 0){let i=this.getAttribute("normal");if(i===void 0)i=new Te(new Float32Array(e.count*3),3),this.setAttribute("normal",i);else for(let f=0,d=i.count;f<d;f++)i.setXYZ(f,0,0,0);let s=new H,r=new H,o=new H,a=new H,c=new H,l=new H,h=new H,u=new H;if(t)for(let f=0,d=t.count;f<d;f+=3){let g=t.getX(f+0),x=t.getX(f+1),m=t.getX(f+2);s.fromBufferAttribute(e,g),r.fromBufferAttribute(e,x),o.fromBufferAttribute(e,m),h.subVectors(o,r),u.subVectors(s,r),h.cross(u),a.fromBufferAttribute(i,g),c.fromBufferAttribute(i,x),l.fromBufferAttribute(i,m),a.add(h),c.add(h),l.add(h),i.setXYZ(g,a.x,a.y,a.z),i.setXYZ(x,c.x,c.y,c.z),i.setXYZ(m,l.x,l.y,l.z)}else for(let f=0,d=e.count;f<d;f+=3)s.fromBufferAttribute(e,f+0),r.fromBufferAttribute(e,f+1),o.fromBufferAttribute(e,f+2),h.subVectors(o,r),u.subVectors(s,r),h.cross(u),i.setXYZ(f+0,h.x,h.y,h.z),i.setXYZ(f+1,h.x,h.y,h.z),i.setXYZ(f+2,h.x,h.y,h.z);this.normalizeNormals(),i.needsUpdate=!0}}normalizeNormals(){let t=this.attributes.normal;for(let e=0,i=t.count;e<i;e++)Ne.fromBufferAttribute(t,e),Ne.normalize(),t.setXYZ(e,Ne.x,Ne.y,Ne.z)}toNonIndexed(){function t(a,c){let l=a.array,h=a.itemSize,u=a.normalized,f=new l.constructor(c.length*h),d=0,g=0;for(let x=0,m=c.length;x<m;x++){a.isInterleavedBufferAttribute?d=c[x]*a.data.stride+a.offset:d=c[x]*h;for(let p=0;p<h;p++)f[g++]=l[d++]}return new Te(f,h,u)}if(this.index===null)return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let e=new n,i=this.index.array,s=this.attributes;for(let a in s){let c=s[a],l=t(c,i);e.setAttribute(a,l)}let r=this.morphAttributes;for(let a in r){let c=[],l=r[a];for(let h=0,u=l.length;h<u;h++){let f=l[h],d=t(f,i);c.push(d)}e.morphAttributes[a]=c}e.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let a=0,c=o.length;a<c;a++){let l=o[a];e.addGroup(l.start,l.count,l.materialIndex)}return e}toJSON(){let t={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.type,this.name!==""&&(t.name=this.name),Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0){let c=this.parameters;for(let l in c)c[l]!==void 0&&(t[l]=c[l]);return t}t.data={attributes:{}};let e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});let i=this.attributes;for(let c in i){let l=i[c];t.data.attributes[c]=l.toJSON(t.data)}let s={},r=!1;for(let c in this.morphAttributes){let l=this.morphAttributes[c],h=[];for(let u=0,f=l.length;u<f;u++){let d=l[u];h.push(d.toJSON(t.data))}h.length>0&&(s[c]=h,r=!0)}r&&(t.data.morphAttributes=s,t.data.morphTargetsRelative=this.morphTargetsRelative);let o=this.groups;o.length>0&&(t.data.groups=JSON.parse(JSON.stringify(o)));let a=this.boundingSphere;return a!==null&&(t.data.boundingSphere=a.toJSON()),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let e={};this.name=t.name;let i=t.index;i!==null&&this.setIndex(i.clone());let s=t.attributes;for(let l in s){let h=s[l];this.setAttribute(l,h.clone(e))}let r=t.morphAttributes;for(let l in r){let h=[],u=r[l];for(let f=0,d=u.length;f<d;f++)h.push(u[f].clone(e));this.morphAttributes[l]=h}this.morphTargetsRelative=t.morphTargetsRelative;let o=t.groups;for(let l=0,h=o.length;l<h;l++){let u=o[l];this.addGroup(u.start,u.count,u.materialIndex)}let a=t.boundingBox;a!==null&&(this.boundingBox=a.clone());let c=t.boundingSphere;return c!==null&&(this.boundingSphere=c.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this}dispose(){this.dispatchEvent({type:"dispose"})}},Ap=new Le,Ms=new ac,Ha=new In,Cp=new H,Ga=new H,Wa=new H,Xa=new H,nu=new H,qa=new H,Rp=new H,Ya=new H,me=class extends Ln{constructor(t=new Ae,e=new po){super(),this.isMesh=!0,this.type="Mesh",this.geometry=t,this.material=e,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),t.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=t.morphTargetInfluences.slice()),t.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary)),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}updateMorphTargets(){let e=this.geometry.morphAttributes,i=Object.keys(e);if(i.length>0){let s=e[i[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){let a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}getVertexPosition(t,e){let i=this.geometry,s=i.attributes.position,r=i.morphAttributes.position,o=i.morphTargetsRelative;e.fromBufferAttribute(s,t);let a=this.morphTargetInfluences;if(r&&a){qa.set(0,0,0);for(let c=0,l=r.length;c<l;c++){let h=a[c],u=r[c];h!==0&&(nu.fromBufferAttribute(u,t),o?qa.addScaledVector(nu,h):qa.addScaledVector(nu.sub(e),h))}e.add(qa)}return e}raycast(t,e){let i=this.geometry,s=this.material,r=this.matrixWorld;s!==void 0&&(i.boundingSphere===null&&i.computeBoundingSphere(),Ha.copy(i.boundingSphere),Ha.applyMatrix4(r),Ms.copy(t.ray).recast(t.near),!(Ha.containsPoint(Ms.origin)===!1&&(Ms.intersectSphere(Ha,Cp)===null||Ms.origin.distanceToSquared(Cp)>(t.far-t.near)**2))&&(Ap.copy(r).invert(),Ms.copy(t.ray).applyMatrix4(Ap),!(i.boundingBox!==null&&Ms.intersectsBox(i.boundingBox)===!1)&&this._computeIntersections(t,e,Ms)))}_computeIntersections(t,e,i){let s,r=this.geometry,o=this.material,a=r.index,c=r.attributes.position,l=r.attributes.uv,h=r.attributes.uv1,u=r.attributes.normal,f=r.groups,d=r.drawRange;if(a!==null)if(Array.isArray(o))for(let g=0,x=f.length;g<x;g++){let m=f[g],p=o[m.materialIndex],_=Math.max(m.start,d.start),y=Math.min(a.count,Math.min(m.start+m.count,d.start+d.count));for(let v=_,w=y;v<w;v+=3){let S=a.getX(v),E=a.getX(v+1),R=a.getX(v+2);s=Za(this,p,t,i,l,h,u,S,E,R),s&&(s.faceIndex=Math.floor(v/3),s.face.materialIndex=m.materialIndex,e.push(s))}}else{let g=Math.max(0,d.start),x=Math.min(a.count,d.start+d.count);for(let m=g,p=x;m<p;m+=3){let _=a.getX(m),y=a.getX(m+1),v=a.getX(m+2);s=Za(this,o,t,i,l,h,u,_,y,v),s&&(s.faceIndex=Math.floor(m/3),e.push(s))}}else if(c!==void 0)if(Array.isArray(o))for(let g=0,x=f.length;g<x;g++){let m=f[g],p=o[m.materialIndex],_=Math.max(m.start,d.start),y=Math.min(c.count,Math.min(m.start+m.count,d.start+d.count));for(let v=_,w=y;v<w;v+=3){let S=v,E=v+1,R=v+2;s=Za(this,p,t,i,l,h,u,S,E,R),s&&(s.faceIndex=Math.floor(v/3),s.face.materialIndex=m.materialIndex,e.push(s))}}else{let g=Math.max(0,d.start),x=Math.min(c.count,d.start+d.count);for(let m=g,p=x;m<p;m+=3){let _=m,y=m+1,v=m+2;s=Za(this,o,t,i,l,h,u,_,y,v),s&&(s.faceIndex=Math.floor(m/3),e.push(s))}}}};function Cg(n,t,e,i,s,r,o,a){let c;if(t.side===je?c=i.intersectTriangle(o,r,s,!0,a):c=i.intersectTriangle(s,r,o,t.side===wi,a),c===null)return null;Ya.copy(a),Ya.applyMatrix4(n.matrixWorld);let l=e.ray.origin.distanceTo(Ya);return l<e.near||l>e.far?null:{distance:l,point:Ya.clone(),object:n}}function Za(n,t,e,i,s,r,o,a,c,l){n.getVertexPosition(a,Ga),n.getVertexPosition(c,Wa),n.getVertexPosition(l,Xa);let h=Cg(n,t,e,i,Ga,Wa,Xa,Rp);if(h){let u=new H;Zi.getBarycoord(Rp,Ga,Wa,Xa,u),s&&(h.uv=Zi.getInterpolatedAttribute(s,a,c,l,u,new jt)),r&&(h.uv1=Zi.getInterpolatedAttribute(r,a,c,l,u,new jt)),o&&(h.normal=Zi.getInterpolatedAttribute(o,a,c,l,u,new H),h.normal.dot(i.direction)>0&&h.normal.multiplyScalar(-1));let f={a,b:c,c:l,normal:new H,materialIndex:0};Zi.getNormal(Ga,Wa,Xa,f.normal),h.face=f,h.barycoord=u}return h}var br=class n extends Ae{constructor(t=1,e=1,i=1,s=1,r=1,o=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:e,depth:i,widthSegments:s,heightSegments:r,depthSegments:o};let a=this;s=Math.floor(s),r=Math.floor(r),o=Math.floor(o);let c=[],l=[],h=[],u=[],f=0,d=0;g("z","y","x",-1,-1,i,e,t,o,r,0),g("z","y","x",1,-1,i,e,-t,o,r,1),g("x","z","y",1,1,t,i,e,s,o,2),g("x","z","y",1,-1,t,i,-e,s,o,3),g("x","y","z",1,-1,t,e,i,s,r,4),g("x","y","z",-1,-1,t,e,-i,s,r,5),this.setIndex(c),this.setAttribute("position",new ae(l,3)),this.setAttribute("normal",new ae(h,3)),this.setAttribute("uv",new ae(u,2));function g(x,m,p,_,y,v,w,S,E,R,b){let M=v/E,A=w/R,L=v/2,D=w/2,k=S/2,U=E+1,z=R+1,V=0,N=0,X=new H;for(let it=0;it<z;it++){let xt=it*A-D;for(let bt=0;bt<U;bt++){let It=bt*M-L;X[x]=It*_,X[m]=xt*y,X[p]=k,l.push(X.x,X.y,X.z),X[x]=0,X[m]=0,X[p]=S>0?1:-1,h.push(X.x,X.y,X.z),u.push(bt/E),u.push(1-it/R),V+=1}}for(let it=0;it<R;it++)for(let xt=0;xt<E;xt++){let bt=f+xt+U*it,It=f+xt+U*(it+1),Xt=f+(xt+1)+U*(it+1),Nt=f+(xt+1)+U*it;c.push(bt,It,Nt),c.push(It,Xt,Nt),N+=6}a.addGroup(d,N,b),d+=N,f+=V}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new n(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}};function Ps(n){let t={};for(let e in n){t[e]={};for(let i in n[e]){let s=n[e][i];s&&(s.isColor||s.isMatrix3||s.isMatrix4||s.isVector2||s.isVector3||s.isVector4||s.isTexture||s.isQuaternion)?s.isRenderTargetTexture?(console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][i]=null):t[e][i]=s.clone():Array.isArray(s)?t[e][i]=s.slice():t[e][i]=s}}return t}function Ye(n){let t={};for(let e=0;e<n.length;e++){let i=Ps(n[e]);for(let s in i)t[s]=i[s]}return t}function Rg(n){let t=[];for(let e=0;e<n.length;e++)t.push(n[e].clone());return t}function Cu(n){let t=n.getRenderTarget();return t===null?n.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:re.workingColorSpace}var w0={clone:Ps,merge:Ye},Ig=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,Pg=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,ve=class extends As{constructor(t){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=Ig,this.fragmentShader=Pg,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,t!==void 0&&this.setValues(t)}copy(t){return super.copy(t),this.fragmentShader=t.fragmentShader,this.vertexShader=t.vertexShader,this.uniforms=Ps(t.uniforms),this.uniformsGroups=Rg(t.uniformsGroups),this.defines=Object.assign({},t.defines),this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.fog=t.fog,this.lights=t.lights,this.clipping=t.clipping,this.extensions=Object.assign({},t.extensions),this.glslVersion=t.glslVersion,this}toJSON(t){let e=super.toJSON(t);e.glslVersion=this.glslVersion,e.uniforms={};for(let s in this.uniforms){let o=this.uniforms[s].value;o&&o.isTexture?e.uniforms[s]={type:"t",value:o.toJSON(t).uuid}:o&&o.isColor?e.uniforms[s]={type:"c",value:o.getHex()}:o&&o.isVector2?e.uniforms[s]={type:"v2",value:o.toArray()}:o&&o.isVector3?e.uniforms[s]={type:"v3",value:o.toArray()}:o&&o.isVector4?e.uniforms[s]={type:"v4",value:o.toArray()}:o&&o.isMatrix3?e.uniforms[s]={type:"m3",value:o.toArray()}:o&&o.isMatrix4?e.uniforms[s]={type:"m4",value:o.toArray()}:e.uniforms[s]={value:o}}Object.keys(this.defines).length>0&&(e.defines=this.defines),e.vertexShader=this.vertexShader,e.fragmentShader=this.fragmentShader,e.lights=this.lights,e.clipping=this.clipping;let i={};for(let s in this.extensions)this.extensions[s]===!0&&(i[s]=!0);return Object.keys(i).length>0&&(e.extensions=i),e}},yo=class extends Ln{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new Le,this.projectionMatrix=new Le,this.projectionMatrixInverse=new Le,this.coordinateSystem=Vn,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(t,e){return super.copy(t,e),this.matrixWorldInverse.copy(t.matrixWorldInverse),this.projectionMatrix.copy(t.projectionMatrix),this.projectionMatrixInverse.copy(t.projectionMatrixInverse),this.coordinateSystem=t.coordinateSystem,this}getWorldDirection(t){return super.getWorldDirection(t).negate()}updateMatrixWorld(t){super.updateMatrixWorld(t),this.matrixWorldInverse.copy(this.matrixWorld).invert()}updateWorldMatrix(t,e){super.updateWorldMatrix(t,e),this.matrixWorldInverse.copy(this.matrixWorld).invert()}clone(){return new this.constructor().copy(this)}},Yi=new H,Ip=new jt,Pp=new jt,We=class extends yo{constructor(t=50,e=1,i=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=t,this.zoom=1,this.near=i,this.far=s,this.focus=10,this.aspect=e,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.fov=t.fov,this.zoom=t.zoom,this.near=t.near,this.far=t.far,this.focus=t.focus,this.aspect=t.aspect,this.view=t.view===null?null:Object.assign({},t.view),this.filmGauge=t.filmGauge,this.filmOffset=t.filmOffset,this}setFocalLength(t){let e=.5*this.getFilmHeight()/t;this.fov=ic*2*Math.atan(e),this.updateProjectionMatrix()}getFocalLength(){let t=Math.tan(zh*.5*this.fov);return .5*this.getFilmHeight()/t}getEffectiveFOV(){return ic*2*Math.atan(Math.tan(zh*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(t,e,i){Yi.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),e.set(Yi.x,Yi.y).multiplyScalar(-t/Yi.z),Yi.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),i.set(Yi.x,Yi.y).multiplyScalar(-t/Yi.z)}getViewSize(t,e){return this.getViewBounds(t,Ip,Pp),e.subVectors(Pp,Ip)}setViewOffset(t,e,i,s,r,o){this.aspect=t/e,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=i,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=this.near,e=t*Math.tan(zh*.5*this.fov)/this.zoom,i=2*e,s=this.aspect*i,r=-.5*s,o=this.view;if(this.view!==null&&this.view.enabled){let c=o.fullWidth,l=o.fullHeight;r+=o.offsetX*s/c,e-=o.offsetY*i/l,s*=o.width/c,i*=o.height/l}let a=this.filmOffset;a!==0&&(r+=t*a/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,e,e-i,t,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.fov=this.fov,e.object.zoom=this.zoom,e.object.near=this.near,e.object.far=this.far,e.object.focus=this.focus,e.object.aspect=this.aspect,this.view!==null&&(e.object.view=Object.assign({},this.view)),e.object.filmGauge=this.filmGauge,e.object.filmOffset=this.filmOffset,e}},mr=-90,gr=1,cc=class extends Ln{constructor(t,e,i){super(),this.type="CubeCamera",this.renderTarget=i,this.coordinateSystem=null,this.activeMipmapLevel=0;let s=new We(mr,gr,t,e);s.layers=this.layers,this.add(s);let r=new We(mr,gr,t,e);r.layers=this.layers,this.add(r);let o=new We(mr,gr,t,e);o.layers=this.layers,this.add(o);let a=new We(mr,gr,t,e);a.layers=this.layers,this.add(a);let c=new We(mr,gr,t,e);c.layers=this.layers,this.add(c);let l=new We(mr,gr,t,e);l.layers=this.layers,this.add(l)}updateCoordinateSystem(){let t=this.coordinateSystem,e=this.children.concat(),[i,s,r,o,a,c]=e;for(let l of e)this.remove(l);if(t===Vn)i.up.set(0,1,0),i.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),o.up.set(0,0,1),o.lookAt(0,-1,0),a.up.set(0,1,0),a.lookAt(0,0,1),c.up.set(0,1,0),c.lookAt(0,0,-1);else if(t===lo)i.up.set(0,-1,0),i.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),o.up.set(0,0,-1),o.lookAt(0,-1,0),a.up.set(0,-1,0),a.lookAt(0,0,1),c.up.set(0,-1,0),c.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+t);for(let l of e)this.add(l),l.updateMatrixWorld()}update(t,e){this.parent===null&&this.updateMatrixWorld();let{renderTarget:i,activeMipmapLevel:s}=this;this.coordinateSystem!==t.coordinateSystem&&(this.coordinateSystem=t.coordinateSystem,this.updateCoordinateSystem());let[r,o,a,c,l,h]=this.children,u=t.getRenderTarget(),f=t.getActiveCubeFace(),d=t.getActiveMipmapLevel(),g=t.xr.enabled;t.xr.enabled=!1;let x=i.texture.generateMipmaps;i.texture.generateMipmaps=!1,t.setRenderTarget(i,0,s),t.render(e,r),t.setRenderTarget(i,1,s),t.render(e,o),t.setRenderTarget(i,2,s),t.render(e,a),t.setRenderTarget(i,3,s),t.render(e,c),t.setRenderTarget(i,4,s),t.render(e,l),i.texture.generateMipmaps=x,t.setRenderTarget(i,5,s),t.render(e,h),t.setRenderTarget(u,f,d),t.xr.enabled=g,i.texture.needsPMREMUpdate=!0}},_o=class extends Xe{constructor(t=[],e=Rs,i,s,r,o,a,c,l,h){super(t,e,i,s,r,o,a,c,l,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(t){this.image=t}},lc=class extends ei{constructor(t=1,e={}){super(t,t,e),this.isWebGLCubeRenderTarget=!0;let i={width:t,height:t,depth:1},s=[i,i,i,i,i,i];this.texture=new _o(s),this._setTextureOptions(e),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(t,e){this.texture.type=e.type,this.texture.colorSpace=e.colorSpace,this.texture.generateMipmaps=e.generateMipmaps,this.texture.minFilter=e.minFilter,this.texture.magFilter=e.magFilter;let i={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},s=new br(5,5,5),r=new ve({name:"CubemapFromEquirect",uniforms:Ps(i.uniforms),vertexShader:i.vertexShader,fragmentShader:i.fragmentShader,side:je,blending:Ci});r.uniforms.tEquirect.value=e;let o=new me(s,r),a=e.minFilter;return e.minFilter===ii&&(e.minFilter=Ke),new cc(1,10,this).update(t,o),e.minFilter=a,o.geometry.dispose(),o.material.dispose(),this}clear(t,e=!0,i=!0,s=!0){let r=t.getRenderTarget();for(let o=0;o<6;o++)t.setRenderTarget(this,o),t.clear(e,i,s);t.setRenderTarget(r)}},Hn=class extends Ln{constructor(){super(),this.isGroup=!0,this.type="Group"}},Lg={type:"move"},wr=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Hn,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Hn,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new H,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new H),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Hn,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new H,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new H),this._grip}dispatchEvent(t){return this._targetRay!==null&&this._targetRay.dispatchEvent(t),this._grip!==null&&this._grip.dispatchEvent(t),this._hand!==null&&this._hand.dispatchEvent(t),this}connect(t){if(t&&t.hand){let e=this._hand;if(e)for(let i of t.hand.values())this._getHandJoint(e,i)}return this.dispatchEvent({type:"connected",data:t}),this}disconnect(t){return this.dispatchEvent({type:"disconnected",data:t}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(t,e,i){let s=null,r=null,o=null,a=this._targetRay,c=this._grip,l=this._hand;if(t&&e.session.visibilityState!=="visible-blurred"){if(l&&t.hand){o=!0;for(let x of t.hand.values()){let m=e.getJointPose(x,i),p=this._getHandJoint(l,x);m!==null&&(p.matrix.fromArray(m.transform.matrix),p.matrix.decompose(p.position,p.rotation,p.scale),p.matrixWorldNeedsUpdate=!0,p.jointRadius=m.radius),p.visible=m!==null}let h=l.joints["index-finger-tip"],u=l.joints["thumb-tip"],f=h.position.distanceTo(u.position),d=.02,g=.005;l.inputState.pinching&&f>d+g?(l.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:t.handedness,target:this})):!l.inputState.pinching&&f<=d-g&&(l.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:t.handedness,target:this}))}else c!==null&&t.gripSpace&&(r=e.getPose(t.gripSpace,i),r!==null&&(c.matrix.fromArray(r.transform.matrix),c.matrix.decompose(c.position,c.rotation,c.scale),c.matrixWorldNeedsUpdate=!0,r.linearVelocity?(c.hasLinearVelocity=!0,c.linearVelocity.copy(r.linearVelocity)):c.hasLinearVelocity=!1,r.angularVelocity?(c.hasAngularVelocity=!0,c.angularVelocity.copy(r.angularVelocity)):c.hasAngularVelocity=!1));a!==null&&(s=e.getPose(t.targetRaySpace,i),s===null&&r!==null&&(s=r),s!==null&&(a.matrix.fromArray(s.transform.matrix),a.matrix.decompose(a.position,a.rotation,a.scale),a.matrixWorldNeedsUpdate=!0,s.linearVelocity?(a.hasLinearVelocity=!0,a.linearVelocity.copy(s.linearVelocity)):a.hasLinearVelocity=!1,s.angularVelocity?(a.hasAngularVelocity=!0,a.angularVelocity.copy(s.angularVelocity)):a.hasAngularVelocity=!1,this.dispatchEvent(Lg)))}return a!==null&&(a.visible=s!==null),c!==null&&(c.visible=r!==null),l!==null&&(l.visible=o!==null),this}_getHandJoint(t,e){if(t.joints[e.jointName]===void 0){let i=new Hn;i.matrixAutoUpdate=!1,i.visible=!1,t.joints[e.jointName]=i,t.add(i)}return t.joints[e.jointName]}};var Mo=class extends Ln{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new Pn,this.environmentIntensity=1,this.environmentRotation=new Pn,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(t,e){return super.copy(t,e),t.background!==null&&(this.background=t.background.clone()),t.environment!==null&&(this.environment=t.environment.clone()),t.fog!==null&&(this.fog=t.fog.clone()),this.backgroundBlurriness=t.backgroundBlurriness,this.backgroundIntensity=t.backgroundIntensity,this.backgroundRotation.copy(t.backgroundRotation),this.environmentIntensity=t.environmentIntensity,this.environmentRotation.copy(t.environmentRotation),t.overrideMaterial!==null&&(this.overrideMaterial=t.overrideMaterial.clone()),this.matrixAutoUpdate=t.matrixAutoUpdate,this}toJSON(t){let e=super.toJSON(t);return this.fog!==null&&(e.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(e.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(e.object.backgroundIntensity=this.backgroundIntensity),e.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(e.object.environmentIntensity=this.environmentIntensity),e.object.environmentRotation=this.environmentRotation.toArray(),e}},Sr=class{constructor(t,e){this.isInterleavedBuffer=!0,this.array=t,this.stride=e,this.count=t!==void 0?t.length/e:0,this.usage=nc,this.updateRanges=[],this.version=0,this.uuid=$i()}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.array=new t.array.constructor(t.array),this.count=t.count,this.stride=t.stride,this.usage=t.usage,this}copyAt(t,e,i){t*=this.stride,i*=e.stride;for(let s=0,r=this.stride;s<r;s++)this.array[t+s]=e.array[i+s];return this}set(t,e=0){return this.array.set(t,e),this}clone(t){t.arrayBuffers===void 0&&(t.arrayBuffers={}),this.array.buffer._uuid===void 0&&(this.array.buffer._uuid=$i()),t.arrayBuffers[this.array.buffer._uuid]===void 0&&(t.arrayBuffers[this.array.buffer._uuid]=this.array.slice(0).buffer);let e=new this.array.constructor(t.arrayBuffers[this.array.buffer._uuid]),i=new this.constructor(e,this.stride);return i.setUsage(this.usage),i}onUpload(t){return this.onUploadCallback=t,this}toJSON(t){return t.arrayBuffers===void 0&&(t.arrayBuffers={}),this.array.buffer._uuid===void 0&&(this.array.buffer._uuid=$i()),t.arrayBuffers[this.array.buffer._uuid]===void 0&&(t.arrayBuffers[this.array.buffer._uuid]=Array.from(new Uint32Array(this.array.buffer))),{uuid:this.uuid,buffer:this.array.buffer._uuid,type:this.array.constructor.name,stride:this.stride}}},$e=new H,qe=class n{constructor(t,e,i,s=!1){this.isInterleavedBufferAttribute=!0,this.name="",this.data=t,this.itemSize=e,this.offset=i,this.normalized=s}get count(){return this.data.count}get array(){return this.data.array}set needsUpdate(t){this.data.needsUpdate=t}applyMatrix4(t){for(let e=0,i=this.data.count;e<i;e++)$e.fromBufferAttribute(this,e),$e.applyMatrix4(t),this.setXYZ(e,$e.x,$e.y,$e.z);return this}applyNormalMatrix(t){for(let e=0,i=this.count;e<i;e++)$e.fromBufferAttribute(this,e),$e.applyNormalMatrix(t),this.setXYZ(e,$e.x,$e.y,$e.z);return this}transformDirection(t){for(let e=0,i=this.count;e<i;e++)$e.fromBufferAttribute(this,e),$e.transformDirection(t),this.setXYZ(e,$e.x,$e.y,$e.z);return this}getComponent(t,e){let i=this.array[t*this.data.stride+this.offset+e];return this.normalized&&(i=rn(i,this.array)),i}setComponent(t,e,i){return this.normalized&&(i=$t(i,this.array)),this.data.array[t*this.data.stride+this.offset+e]=i,this}setX(t,e){return this.normalized&&(e=$t(e,this.array)),this.data.array[t*this.data.stride+this.offset]=e,this}setY(t,e){return this.normalized&&(e=$t(e,this.array)),this.data.array[t*this.data.stride+this.offset+1]=e,this}setZ(t,e){return this.normalized&&(e=$t(e,this.array)),this.data.array[t*this.data.stride+this.offset+2]=e,this}setW(t,e){return this.normalized&&(e=$t(e,this.array)),this.data.array[t*this.data.stride+this.offset+3]=e,this}getX(t){let e=this.data.array[t*this.data.stride+this.offset];return this.normalized&&(e=rn(e,this.array)),e}getY(t){let e=this.data.array[t*this.data.stride+this.offset+1];return this.normalized&&(e=rn(e,this.array)),e}getZ(t){let e=this.data.array[t*this.data.stride+this.offset+2];return this.normalized&&(e=rn(e,this.array)),e}getW(t){let e=this.data.array[t*this.data.stride+this.offset+3];return this.normalized&&(e=rn(e,this.array)),e}setXY(t,e,i){return t=t*this.data.stride+this.offset,this.normalized&&(e=$t(e,this.array),i=$t(i,this.array)),this.data.array[t+0]=e,this.data.array[t+1]=i,this}setXYZ(t,e,i,s){return t=t*this.data.stride+this.offset,this.normalized&&(e=$t(e,this.array),i=$t(i,this.array),s=$t(s,this.array)),this.data.array[t+0]=e,this.data.array[t+1]=i,this.data.array[t+2]=s,this}setXYZW(t,e,i,s,r){return t=t*this.data.stride+this.offset,this.normalized&&(e=$t(e,this.array),i=$t(i,this.array),s=$t(s,this.array),r=$t(r,this.array)),this.data.array[t+0]=e,this.data.array[t+1]=i,this.data.array[t+2]=s,this.data.array[t+3]=r,this}clone(t){if(t===void 0){console.log("THREE.InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.");let e=[];for(let i=0;i<this.count;i++){let s=i*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)e.push(this.data.array[s+r])}return new Te(new this.array.constructor(e),this.itemSize,this.normalized)}else return t.interleavedBuffers===void 0&&(t.interleavedBuffers={}),t.interleavedBuffers[this.data.uuid]===void 0&&(t.interleavedBuffers[this.data.uuid]=this.data.clone(t)),new n(t.interleavedBuffers[this.data.uuid],this.itemSize,this.offset,this.normalized)}toJSON(t){if(t===void 0){console.log("THREE.InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.");let e=[];for(let i=0;i<this.count;i++){let s=i*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)e.push(this.data.array[s+r])}return{itemSize:this.itemSize,type:this.array.constructor.name,array:e,normalized:this.normalized}}else return t.interleavedBuffers===void 0&&(t.interleavedBuffers={}),t.interleavedBuffers[this.data.uuid]===void 0&&(t.interleavedBuffers[this.data.uuid]=this.data.toJSON(t)),{isInterleavedBufferAttribute:!0,itemSize:this.itemSize,data:this.data.uuid,offset:this.offset,normalized:this.normalized}}};var bo=class extends Xe{constructor(t=null,e=1,i=1,s,r,o,a,c,l=on,h=on,u,f){super(null,o,a,c,l,h,s,r,u,f),this.isDataTexture=!0,this.image={data:t,width:e,height:i},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var iu=new H,Dg=new H,kg=new Jt,ti=class{constructor(t=new H(1,0,0),e=0){this.isPlane=!0,this.normal=t,this.constant=e}set(t,e){return this.normal.copy(t),this.constant=e,this}setComponents(t,e,i,s){return this.normal.set(t,e,i),this.constant=s,this}setFromNormalAndCoplanarPoint(t,e){return this.normal.copy(t),this.constant=-e.dot(this.normal),this}setFromCoplanarPoints(t,e,i){let s=iu.subVectors(i,e).cross(Dg.subVectors(t,e)).normalize();return this.setFromNormalAndCoplanarPoint(s,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){let t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,e){return e.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,e){let i=t.delta(iu),s=this.normal.dot(i);if(s===0)return this.distanceToPoint(t.start)===0?e.copy(t.start):null;let r=-(t.start.dot(this.normal)+this.constant)/s;return r<0||r>1?null:e.copy(t.start).addScaledVector(i,r)}intersectsLine(t){let e=this.distanceToPoint(t.start),i=this.distanceToPoint(t.end);return e<0&&i>0||i<0&&e>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,e){let i=e||kg.getNormalMatrix(t),s=this.coplanarPoint(iu).applyMatrix4(t),r=this.normal.applyMatrix3(i).normalize();return this.constant=-s.dot(r),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}},bs=new In,zg=new jt(.5,.5),Ja=new H,wo=class{constructor(t=new ti,e=new ti,i=new ti,s=new ti,r=new ti,o=new ti){this.planes=[t,e,i,s,r,o]}set(t,e,i,s,r,o){let a=this.planes;return a[0].copy(t),a[1].copy(e),a[2].copy(i),a[3].copy(s),a[4].copy(r),a[5].copy(o),this}copy(t){let e=this.planes;for(let i=0;i<6;i++)e[i].copy(t.planes[i]);return this}setFromProjectionMatrix(t,e=Vn,i=!1){let s=this.planes,r=t.elements,o=r[0],a=r[1],c=r[2],l=r[3],h=r[4],u=r[5],f=r[6],d=r[7],g=r[8],x=r[9],m=r[10],p=r[11],_=r[12],y=r[13],v=r[14],w=r[15];if(s[0].setComponents(l-o,d-h,p-g,w-_).normalize(),s[1].setComponents(l+o,d+h,p+g,w+_).normalize(),s[2].setComponents(l+a,d+u,p+x,w+y).normalize(),s[3].setComponents(l-a,d-u,p-x,w-y).normalize(),i)s[4].setComponents(c,f,m,v).normalize(),s[5].setComponents(l-c,d-f,p-m,w-v).normalize();else if(s[4].setComponents(l-c,d-f,p-m,w-v).normalize(),e===Vn)s[5].setComponents(l+c,d+f,p+m,w+v).normalize();else if(e===lo)s[5].setComponents(c,f,m,v).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+e);return this}intersectsObject(t){if(t.boundingSphere!==void 0)t.boundingSphere===null&&t.computeBoundingSphere(),bs.copy(t.boundingSphere).applyMatrix4(t.matrixWorld);else{let e=t.geometry;e.boundingSphere===null&&e.computeBoundingSphere(),bs.copy(e.boundingSphere).applyMatrix4(t.matrixWorld)}return this.intersectsSphere(bs)}intersectsSprite(t){bs.center.set(0,0,0);let e=zg.distanceTo(t.center);return bs.radius=.7071067811865476+e,bs.applyMatrix4(t.matrixWorld),this.intersectsSphere(bs)}intersectsSphere(t){let e=this.planes,i=t.center,s=-t.radius;for(let r=0;r<6;r++)if(e[r].distanceToPoint(i)<s)return!1;return!0}intersectsBox(t){let e=this.planes;for(let i=0;i<6;i++){let s=e[i];if(Ja.x=s.normal.x>0?t.max.x:t.min.x,Ja.y=s.normal.y>0?t.max.y:t.min.y,Ja.z=s.normal.z>0?t.max.z:t.min.z,s.distanceToPoint(Ja)<0)return!1}return!0}containsPoint(t){let e=this.planes;for(let i=0;i<6;i++)if(e[i].distanceToPoint(t)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}};var So=class extends Xe{constructor(t,e,i=es,s,r,o,a=on,c=on,l,h=yr,u=1){if(h!==yr&&h!==Cr)throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");let f={width:t,height:e,depth:u};super(f,s,r,o,a,c,h,i,l),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(t){return super.copy(t),this.source=new Mr(Object.assign({},t.image)),this.compareFunction=t.compareFunction,this}toJSON(t){let e=super.toJSON(t);return this.compareFunction!==null&&(e.compareFunction=this.compareFunction),e}},To=class extends Xe{constructor(t=null){super(),this.sourceTexture=t,this.isExternalTexture=!0}copy(t){return super.copy(t),this.sourceTexture=t.sourceTexture,this}};var hc=class n extends Ae{constructor(t=[],e=[],i=1,s=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:t,indices:e,radius:i,detail:s};let r=[],o=[];a(s),l(i),h(),this.setAttribute("position",new ae(r,3)),this.setAttribute("normal",new ae(r.slice(),3)),this.setAttribute("uv",new ae(o,2)),s===0?this.computeVertexNormals():this.normalizeNormals();function a(_){let y=new H,v=new H,w=new H;for(let S=0;S<e.length;S+=3)d(e[S+0],y),d(e[S+1],v),d(e[S+2],w),c(y,v,w,_)}function c(_,y,v,w){let S=w+1,E=[];for(let R=0;R<=S;R++){E[R]=[];let b=_.clone().lerp(v,R/S),M=y.clone().lerp(v,R/S),A=S-R;for(let L=0;L<=A;L++)L===0&&R===S?E[R][L]=b:E[R][L]=b.clone().lerp(M,L/A)}for(let R=0;R<S;R++)for(let b=0;b<2*(S-R)-1;b++){let M=Math.floor(b/2);b%2===0?(f(E[R][M+1]),f(E[R+1][M]),f(E[R][M])):(f(E[R][M+1]),f(E[R+1][M+1]),f(E[R+1][M]))}}function l(_){let y=new H;for(let v=0;v<r.length;v+=3)y.x=r[v+0],y.y=r[v+1],y.z=r[v+2],y.normalize().multiplyScalar(_),r[v+0]=y.x,r[v+1]=y.y,r[v+2]=y.z}function h(){let _=new H;for(let y=0;y<r.length;y+=3){_.x=r[y+0],_.y=r[y+1],_.z=r[y+2];let v=m(_)/2/Math.PI+.5,w=p(_)/Math.PI+.5;o.push(v,1-w)}g(),u()}function u(){for(let _=0;_<o.length;_+=6){let y=o[_+0],v=o[_+2],w=o[_+4],S=Math.max(y,v,w),E=Math.min(y,v,w);S>.9&&E<.1&&(y<.2&&(o[_+0]+=1),v<.2&&(o[_+2]+=1),w<.2&&(o[_+4]+=1))}}function f(_){r.push(_.x,_.y,_.z)}function d(_,y){let v=_*3;y.x=t[v+0],y.y=t[v+1],y.z=t[v+2]}function g(){let _=new H,y=new H,v=new H,w=new H,S=new jt,E=new jt,R=new jt;for(let b=0,M=0;b<r.length;b+=9,M+=6){_.set(r[b+0],r[b+1],r[b+2]),y.set(r[b+3],r[b+4],r[b+5]),v.set(r[b+6],r[b+7],r[b+8]),S.set(o[M+0],o[M+1]),E.set(o[M+2],o[M+3]),R.set(o[M+4],o[M+5]),w.copy(_).add(y).add(v).divideScalar(3);let A=m(w);x(S,M+0,_,A),x(E,M+2,y,A),x(R,M+4,v,A)}}function x(_,y,v,w){w<0&&_.x===1&&(o[y]=_.x-1),v.x===0&&v.z===0&&(o[y]=w/2/Math.PI+.5)}function m(_){return Math.atan2(_.z,-_.x)}function p(_){return Math.atan2(-_.y,Math.sqrt(_.x*_.x+_.z*_.z))}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new n(t.vertices,t.indices,t.radius,t.details)}},Eo=class n extends hc{constructor(t=1,e=0){let i=(1+Math.sqrt(5))/2,s=1/i,r=[-1,-1,-1,-1,-1,1,-1,1,-1,-1,1,1,1,-1,-1,1,-1,1,1,1,-1,1,1,1,0,-s,-i,0,-s,i,0,s,-i,0,s,i,-s,-i,0,-s,i,0,s,-i,0,s,i,0,-i,0,-s,i,0,-s,-i,0,s,i,0,s],o=[3,11,7,3,7,15,3,15,13,7,19,17,7,17,6,7,6,15,17,4,8,17,8,10,17,10,6,8,0,16,8,16,2,8,2,10,0,12,1,0,1,18,0,18,16,6,10,2,6,2,13,6,13,15,2,16,18,2,18,3,2,3,13,18,1,9,18,9,11,18,11,3,4,14,12,4,12,0,4,0,8,11,9,5,11,5,19,11,19,7,19,5,14,19,14,4,19,4,17,1,12,14,1,14,5,1,5,9];super(r,o,t,e),this.type="DodecahedronGeometry",this.parameters={radius:t,detail:e}}static fromJSON(t){return new n(t.radius,t.detail)}};var Ti=class n extends Ae{constructor(t=1,e=1,i=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:t,height:e,widthSegments:i,heightSegments:s};let r=t/2,o=e/2,a=Math.floor(i),c=Math.floor(s),l=a+1,h=c+1,u=t/a,f=e/c,d=[],g=[],x=[],m=[];for(let p=0;p<h;p++){let _=p*f-o;for(let y=0;y<l;y++){let v=y*u-r;g.push(v,-_,0),x.push(0,0,1),m.push(y/a),m.push(1-p/c)}}for(let p=0;p<c;p++)for(let _=0;_<a;_++){let y=_+l*p,v=_+l*(p+1),w=_+1+l*(p+1),S=_+1+l*p;d.push(y,v,S),d.push(v,w,S)}this.setIndex(d),this.setAttribute("position",new ae(g,3)),this.setAttribute("normal",new ae(x,3)),this.setAttribute("uv",new ae(m,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new n(t.width,t.height,t.widthSegments,t.heightSegments)}};var uc=class extends As{constructor(t){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=l0,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(t)}copy(t){return super.copy(t),this.depthPacking=t.depthPacking,this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this}},fc=class extends As{constructor(t){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(t)}copy(t){return super.copy(t),this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this}};function $a(n,t){return!n||n.constructor===t?n:typeof t.BYTES_PER_ELEMENT=="number"?new t(n):Array.prototype.slice.call(n)}function Ug(n){return ArrayBuffer.isView(n)&&!(n instanceof DataView)}var Cs=class{constructor(t,e,i,s){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=s!==void 0?s:new e.constructor(i),this.sampleValues=e,this.valueSize=i,this.settings=null,this.DefaultSettings_={}}evaluate(t){let e=this.parameterPositions,i=this._cachedIndex,s=e[i],r=e[i-1];n:{t:{let o;e:{i:if(!(t<s)){for(let a=i+2;;){if(s===void 0){if(t<r)break i;return i=e.length,this._cachedIndex=i,this.copySampleValue_(i-1)}if(i===a)break;if(r=s,s=e[++i],t<s)break t}o=e.length;break e}if(!(t>=r)){let a=e[1];t<a&&(i=2,r=a);for(let c=i-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===c)break;if(s=r,r=e[--i-1],t>=r)break t}o=i,i=0;break e}break n}for(;i<o;){let a=i+o>>>1;t<e[a]?o=a:i=a+1}if(s=e[i],r=e[i-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(s===void 0)return i=e.length,this._cachedIndex=i,this.copySampleValue_(i-1)}this._cachedIndex=i,this.intervalChanged_(i,r,s)}return this.interpolate_(i,r,t,s)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){let e=this.resultBuffer,i=this.sampleValues,s=this.valueSize,r=t*s;for(let o=0;o!==s;++o)e[o]=i[r+o];return e}interpolate_(){throw new Error("call to abstract method")}intervalChanged_(){}},dc=class extends Cs{constructor(t,e,i,s){super(t,e,i,s),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:su,endingEnd:su}}intervalChanged_(t,e,i){let s=this.parameterPositions,r=t-2,o=t+1,a=s[r],c=s[o];if(a===void 0)switch(this.getSettings_().endingStart){case ru:r=t,a=2*e-i;break;case ou:r=s.length-2,a=e+s[r]-s[r+1];break;default:r=t,a=i}if(c===void 0)switch(this.getSettings_().endingEnd){case ru:o=t,c=2*i-e;break;case ou:o=1,c=i+s[1]-s[0];break;default:o=t-1,c=e}let l=(i-e)*.5,h=this.valueSize;this._weightPrev=l/(e-a),this._weightNext=l/(c-i),this._offsetPrev=r*h,this._offsetNext=o*h}interpolate_(t,e,i,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,c=t*a,l=c-a,h=this._offsetPrev,u=this._offsetNext,f=this._weightPrev,d=this._weightNext,g=(i-e)/(s-e),x=g*g,m=x*g,p=-f*m+2*f*x-f*g,_=(1+f)*m+(-1.5-2*f)*x+(-.5+f)*g+1,y=(-1-d)*m+(1.5+d)*x+.5*g,v=d*m-d*x;for(let w=0;w!==a;++w)r[w]=p*o[h+w]+_*o[l+w]+y*o[c+w]+v*o[u+w];return r}},pc=class extends Cs{constructor(t,e,i,s){super(t,e,i,s)}interpolate_(t,e,i,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,c=t*a,l=c-a,h=(i-e)/(s-e),u=1-h;for(let f=0;f!==a;++f)r[f]=o[l+f]*u+o[c+f]*h;return r}},mc=class extends Cs{constructor(t,e,i,s){super(t,e,i,s)}interpolate_(t){return this.copySampleValue_(t-1)}},yn=class{constructor(t,e,i,s){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=$a(e,this.TimeBufferType),this.values=$a(i,this.ValueBufferType),this.setInterpolation(s||this.DefaultInterpolation)}static toJSON(t){let e=t.constructor,i;if(e.toJSON!==this.toJSON)i=e.toJSON(t);else{i={name:t.name,times:$a(t.times,Array),values:$a(t.values,Array)};let s=t.getInterpolation();s!==t.DefaultInterpolation&&(i.interpolation=s)}return i.type=t.ValueTypeName,i}InterpolantFactoryMethodDiscrete(t){return new mc(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new pc(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new dc(this.times,this.values,this.getValueSize(),t)}setInterpolation(t){let e;switch(t){case ao:e=this.InterpolantFactoryMethodDiscrete;break;case ec:e=this.InterpolantFactoryMethodLinear;break;case Ka:e=this.InterpolantFactoryMethodSmooth;break}if(e===void 0){let i="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(i);return console.warn("THREE.KeyframeTrack:",i),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return ao;case this.InterpolantFactoryMethodLinear:return ec;case this.InterpolantFactoryMethodSmooth:return Ka}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){let e=this.times;for(let i=0,s=e.length;i!==s;++i)e[i]+=t}return this}scale(t){if(t!==1){let e=this.times;for(let i=0,s=e.length;i!==s;++i)e[i]*=t}return this}trim(t,e){let i=this.times,s=i.length,r=0,o=s-1;for(;r!==s&&i[r]<t;)++r;for(;o!==-1&&i[o]>e;)--o;if(++o,r!==0||o!==s){r>=o&&(o=Math.max(o,1),r=o-1);let a=this.getValueSize();this.times=i.slice(r,o),this.values=this.values.slice(r*a,o*a)}return this}validate(){let t=!0,e=this.getValueSize();e-Math.floor(e)!==0&&(console.error("THREE.KeyframeTrack: Invalid value size in track.",this),t=!1);let i=this.times,s=this.values,r=i.length;r===0&&(console.error("THREE.KeyframeTrack: Track is empty.",this),t=!1);let o=null;for(let a=0;a!==r;a++){let c=i[a];if(typeof c=="number"&&isNaN(c)){console.error("THREE.KeyframeTrack: Time is not a valid number.",this,a,c),t=!1;break}if(o!==null&&o>c){console.error("THREE.KeyframeTrack: Out of order keys.",this,a,c,o),t=!1;break}o=c}if(s!==void 0&&Ug(s))for(let a=0,c=s.length;a!==c;++a){let l=s[a];if(isNaN(l)){console.error("THREE.KeyframeTrack: Value is not a valid number.",this,a,l),t=!1;break}}return t}optimize(){let t=this.times.slice(),e=this.values.slice(),i=this.getValueSize(),s=this.getInterpolation()===Ka,r=t.length-1,o=1;for(let a=1;a<r;++a){let c=!1,l=t[a],h=t[a+1];if(l!==h&&(a!==1||l!==t[0]))if(s)c=!0;else{let u=a*i,f=u-i,d=u+i;for(let g=0;g!==i;++g){let x=e[u+g];if(x!==e[f+g]||x!==e[d+g]){c=!0;break}}}if(c){if(a!==o){t[o]=t[a];let u=a*i,f=o*i;for(let d=0;d!==i;++d)e[f+d]=e[u+d]}++o}}if(r>0){t[o]=t[r];for(let a=r*i,c=o*i,l=0;l!==i;++l)e[c+l]=e[a+l];++o}return o!==t.length?(this.times=t.slice(0,o),this.values=e.slice(0,o*i)):(this.times=t,this.values=e),this}clone(){let t=this.times.slice(),e=this.values.slice(),i=this.constructor,s=new i(this.name,t,e);return s.createInterpolant=this.createInterpolant,s}};yn.prototype.ValueTypeName="";yn.prototype.TimeBufferType=Float32Array;yn.prototype.ValueBufferType=Float32Array;yn.prototype.DefaultInterpolation=ec;var Qi=class extends yn{constructor(t,e,i){super(t,e,i)}};Qi.prototype.ValueTypeName="bool";Qi.prototype.ValueBufferType=Array;Qi.prototype.DefaultInterpolation=ao;Qi.prototype.InterpolantFactoryMethodLinear=void 0;Qi.prototype.InterpolantFactoryMethodSmooth=void 0;var gc=class extends yn{constructor(t,e,i,s){super(t,e,i,s)}};gc.prototype.ValueTypeName="color";var xc=class extends yn{constructor(t,e,i,s){super(t,e,i,s)}};xc.prototype.ValueTypeName="number";var vc=class extends Cs{constructor(t,e,i,s){super(t,e,i,s)}interpolate_(t,e,i,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,c=(i-e)/(s-e),l=t*a;for(let h=l+a;l!==h;l+=4)Gn.slerpFlat(r,0,o,l-a,o,l,c);return r}},Ao=class extends yn{constructor(t,e,i,s){super(t,e,i,s)}InterpolantFactoryMethodLinear(t){return new vc(this.times,this.values,this.getValueSize(),t)}};Ao.prototype.ValueTypeName="quaternion";Ao.prototype.InterpolantFactoryMethodSmooth=void 0;var ts=class extends yn{constructor(t,e,i){super(t,e,i)}};ts.prototype.ValueTypeName="string";ts.prototype.ValueBufferType=Array;ts.prototype.DefaultInterpolation=ao;ts.prototype.InterpolantFactoryMethodLinear=void 0;ts.prototype.InterpolantFactoryMethodSmooth=void 0;var yc=class extends yn{constructor(t,e,i,s){super(t,e,i,s)}};yc.prototype.ValueTypeName="vector";var _c=class{constructor(t,e,i){let s=this,r=!1,o=0,a=0,c,l=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=i,this.abortController=new AbortController,this.itemStart=function(h){a++,r===!1&&s.onStart!==void 0&&s.onStart(h,o,a),r=!0},this.itemEnd=function(h){o++,s.onProgress!==void 0&&s.onProgress(h,o,a),o===a&&(r=!1,s.onLoad!==void 0&&s.onLoad())},this.itemError=function(h){s.onError!==void 0&&s.onError(h)},this.resolveURL=function(h){return c?c(h):h},this.setURLModifier=function(h){return c=h,this},this.addHandler=function(h,u){return l.push(h,u),this},this.removeHandler=function(h){let u=l.indexOf(h);return u!==-1&&l.splice(u,2),this},this.getHandler=function(h){for(let u=0,f=l.length;u<f;u+=2){let d=l[u],g=l[u+1];if(d.global&&(d.lastIndex=0),d.test(h))return g}return null},this.abort=function(){return this.abortController.abort(),this.abortController=new AbortController,this}}},S0=new _c,Mc=class{constructor(t){this.manager=t!==void 0?t:S0,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={}}load(){}loadAsync(t,e){let i=this;return new Promise(function(s,r){i.load(t,s,e,r)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}abort(){return this}};Mc.DEFAULT_MATERIAL_NAME="__DEFAULT";var bc=class extends yo{constructor(t=-1,e=1,i=1,s=-1,r=.1,o=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=t,this.right=e,this.top=i,this.bottom=s,this.near=r,this.far=o,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.left=t.left,this.right=t.right,this.top=t.top,this.bottom=t.bottom,this.near=t.near,this.far=t.far,this.zoom=t.zoom,this.view=t.view===null?null:Object.assign({},t.view),this}setViewOffset(t,e,i,s,r,o){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=i,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=(this.right-this.left)/(2*this.zoom),e=(this.top-this.bottom)/(2*this.zoom),i=(this.right+this.left)/2,s=(this.top+this.bottom)/2,r=i-t,o=i+t,a=s+e,c=s-e;if(this.view!==null&&this.view.enabled){let l=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=l*this.view.offsetX,o=r+l*this.view.width,a-=h*this.view.offsetY,c=a-h*this.view.height}this.projectionMatrix.makeOrthographic(r,o,a,c,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.zoom=this.zoom,e.object.left=this.left,e.object.right=this.right,e.object.top=this.top,e.object.bottom=this.bottom,e.object.near=this.near,e.object.far=this.far,this.view!==null&&(e.object.view=Object.assign({},this.view)),e}};var Ei=class extends Ae{constructor(){super(),this.isInstancedBufferGeometry=!0,this.type="InstancedBufferGeometry",this.instanceCount=1/0}copy(t){return super.copy(t),this.instanceCount=t.instanceCount,this}toJSON(){let t=super.toJSON();return t.instanceCount=this.instanceCount,t.isInstancedBufferGeometry=!0,t}};var wc=class extends We{constructor(t=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=t}};var Ru="\\[\\]\\.:\\/",Fg=new RegExp("["+Ru+"]","g"),Iu="[^"+Ru+"]",Ng="[^"+Ru.replace("\\.","")+"]",Og=/((?:WC+[\/:])*)/.source.replace("WC",Iu),Bg=/(WCOD+)?/.source.replace("WCOD",Ng),Vg=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",Iu),Hg=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",Iu),Gg=new RegExp("^"+Og+Bg+Vg+Hg+"$"),Wg=["material","materials","bones","map"],cu=class{constructor(t,e,i){let s=i||be.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,s)}getValue(t,e){this.bind();let i=this._targetGroup.nCachedObjects_,s=this._bindings[i];s!==void 0&&s.getValue(t,e)}setValue(t,e){let i=this._bindings;for(let s=this._targetGroup.nCachedObjects_,r=i.length;s!==r;++s)i[s].setValue(t,e)}bind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,i=t.length;e!==i;++e)t[e].bind()}unbind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,i=t.length;e!==i;++e)t[e].unbind()}},be=class n{constructor(t,e,i){this.path=e,this.parsedPath=i||n.parseTrackName(e),this.node=n.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,i){return t&&t.isAnimationObjectGroup?new n.Composite(t,e,i):new n(t,e,i)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(Fg,"")}static parseTrackName(t){let e=Gg.exec(t);if(e===null)throw new Error("PropertyBinding: Cannot parse trackName: "+t);let i={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},s=i.nodeName&&i.nodeName.lastIndexOf(".");if(s!==void 0&&s!==-1){let r=i.nodeName.substring(s+1);Wg.indexOf(r)!==-1&&(i.nodeName=i.nodeName.substring(0,s),i.objectName=r)}if(i.propertyName===null||i.propertyName.length===0)throw new Error("PropertyBinding: can not parse propertyName from trackName: "+t);return i}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){let i=t.skeleton.getBoneByName(e);if(i!==void 0)return i}if(t.children){let i=function(r){for(let o=0;o<r.length;o++){let a=r[o];if(a.name===e||a.uuid===e)return a;let c=i(a.children);if(c)return c}return null},s=i(t.children);if(s)return s}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){let i=this.resolvedProperty;for(let s=0,r=i.length;s!==r;++s)t[e++]=i[s]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){let i=this.resolvedProperty;for(let s=0,r=i.length;s!==r;++s)i[s]=t[e++]}_setValue_array_setNeedsUpdate(t,e){let i=this.resolvedProperty;for(let s=0,r=i.length;s!==r;++s)i[s]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){let i=this.resolvedProperty;for(let s=0,r=i.length;s!==r;++s)i[s]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node,e=this.parsedPath,i=e.objectName,s=e.propertyName,r=e.propertyIndex;if(t||(t=n.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){console.warn("THREE.PropertyBinding: No target node found for track: "+this.path+".");return}if(i){let l=e.objectIndex;switch(i){case"materials":if(!t.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){console.error("THREE.PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){console.error("THREE.PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let h=0;h<t.length;h++)if(t[h].name===l){l=h;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){console.error("THREE.PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[i]===void 0){console.error("THREE.PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[i]}if(l!==void 0){if(t[l]===void 0){console.error("THREE.PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[l]}}let o=t[s];if(o===void 0){let l=e.nodeName;console.error("THREE.PropertyBinding: Trying to update property for track: "+l+"."+s+" but it wasn't found.",t);return}let a=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?a=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(a=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(r!==void 0){if(s==="morphTargetInfluences"){if(!t.geometry){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[r]!==void 0&&(r=t.morphTargetDictionary[r])}c=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=r}else o.fromArray!==void 0&&o.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(c=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=s;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][a]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};be.Composite=cu;be.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};be.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};be.prototype.GetterByBindingType=[be.prototype._getValue_direct,be.prototype._getValue_array,be.prototype._getValue_arrayElement,be.prototype._getValue_toArray];be.prototype.SetterByBindingTypeAndVersioning=[[be.prototype._setValue_direct,be.prototype._setValue_direct_setNeedsUpdate,be.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[be.prototype._setValue_array,be.prototype._setValue_array_setNeedsUpdate,be.prototype._setValue_array_setMatrixWorldNeedsUpdate],[be.prototype._setValue_arrayElement,be.prototype._setValue_arrayElement_setNeedsUpdate,be.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[be.prototype._setValue_fromArray,be.prototype._setValue_fromArray_setNeedsUpdate,be.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var fw=new Float32Array(1);var Ai=class extends Sr{constructor(t,e,i=1){super(t,e),this.isInstancedInterleavedBuffer=!0,this.meshPerAttribute=i}copy(t){return super.copy(t),this.meshPerAttribute=t.meshPerAttribute,this}clone(t){let e=super.clone(t);return e.meshPerAttribute=this.meshPerAttribute,e}toJSON(t){let e=super.toJSON(t);return e.isInstancedInterleavedBuffer=!0,e.meshPerAttribute=this.meshPerAttribute,e}};function Pu(n,t,e,i){let s=Xg(i);switch(e){case Mu:return n*t;case wu:return n*t/s.components*s.byteLength;case Fc:return n*t/s.components*s.byteLength;case Su:return n*t*2/s.components*s.byteLength;case Nc:return n*t*2/s.components*s.byteLength;case bu:return n*t*3/s.components*s.byteLength;case cn:return n*t*4/s.components*s.byteLength;case Oc:return n*t*4/s.components*s.byteLength;case Io:case Po:return Math.floor((n+3)/4)*Math.floor((t+3)/4)*8;case Lo:case Do:return Math.floor((n+3)/4)*Math.floor((t+3)/4)*16;case Vc:case Gc:return Math.max(n,16)*Math.max(t,8)/4;case Bc:case Hc:return Math.max(n,8)*Math.max(t,8)/2;case Wc:case Xc:return Math.floor((n+3)/4)*Math.floor((t+3)/4)*8;case qc:return Math.floor((n+3)/4)*Math.floor((t+3)/4)*16;case Yc:return Math.floor((n+3)/4)*Math.floor((t+3)/4)*16;case Zc:return Math.floor((n+4)/5)*Math.floor((t+3)/4)*16;case Jc:return Math.floor((n+4)/5)*Math.floor((t+4)/5)*16;case $c:return Math.floor((n+5)/6)*Math.floor((t+4)/5)*16;case Kc:return Math.floor((n+5)/6)*Math.floor((t+5)/6)*16;case jc:return Math.floor((n+7)/8)*Math.floor((t+4)/5)*16;case Qc:return Math.floor((n+7)/8)*Math.floor((t+5)/6)*16;case tl:return Math.floor((n+7)/8)*Math.floor((t+7)/8)*16;case el:return Math.floor((n+9)/10)*Math.floor((t+4)/5)*16;case nl:return Math.floor((n+9)/10)*Math.floor((t+5)/6)*16;case il:return Math.floor((n+9)/10)*Math.floor((t+7)/8)*16;case sl:return Math.floor((n+9)/10)*Math.floor((t+9)/10)*16;case rl:return Math.floor((n+11)/12)*Math.floor((t+9)/10)*16;case ol:return Math.floor((n+11)/12)*Math.floor((t+11)/12)*16;case al:case cl:case ll:return Math.ceil(n/4)*Math.ceil(t/4)*16;case hl:case ul:return Math.ceil(n/4)*Math.ceil(t/4)*8;case fl:case dl:return Math.ceil(n/4)*Math.ceil(t/4)*16}throw new Error(`Unable to determine texture byte length for ${e} format.`)}function Xg(n){switch(n){case Dn:case xu:return{byteLength:1,components:1};case Tr:case vu:case Er:return{byteLength:2,components:1};case zc:case Uc:return{byteLength:2,components:4};case es:case kc:case si:return{byteLength:4,components:1};case yu:case _u:return{byteLength:4,components:3}}throw new Error(`Unknown texture type ${n}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"180"}}));typeof window<"u"&&(window.__THREE__?console.warn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="180");/**
 * @license
 * Copyright 2010-2025 Three.js Authors
 * SPDX-License-Identifier: MIT
 */function Z0(){let n=null,t=!1,e=null,i=null;function s(r,o){e(r,o),i=n.requestAnimationFrame(s)}return{start:function(){t!==!0&&e!==null&&(i=n.requestAnimationFrame(s),t=!0)},stop:function(){n.cancelAnimationFrame(i),t=!1},setAnimationLoop:function(r){e=r},setContext:function(r){n=r}}}function Yg(n){let t=new WeakMap;function e(a,c){let l=a.array,h=a.usage,u=l.byteLength,f=n.createBuffer();n.bindBuffer(c,f),n.bufferData(c,l,h),a.onUploadCallback();let d;if(l instanceof Float32Array)d=n.FLOAT;else if(typeof Float16Array<"u"&&l instanceof Float16Array)d=n.HALF_FLOAT;else if(l instanceof Uint16Array)a.isFloat16BufferAttribute?d=n.HALF_FLOAT:d=n.UNSIGNED_SHORT;else if(l instanceof Int16Array)d=n.SHORT;else if(l instanceof Uint32Array)d=n.UNSIGNED_INT;else if(l instanceof Int32Array)d=n.INT;else if(l instanceof Int8Array)d=n.BYTE;else if(l instanceof Uint8Array)d=n.UNSIGNED_BYTE;else if(l instanceof Uint8ClampedArray)d=n.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+l);return{buffer:f,type:d,bytesPerElement:l.BYTES_PER_ELEMENT,version:a.version,size:u}}function i(a,c,l){let h=c.array,u=c.updateRanges;if(n.bindBuffer(l,a),u.length===0)n.bufferSubData(l,0,h);else{u.sort((d,g)=>d.start-g.start);let f=0;for(let d=1;d<u.length;d++){let g=u[f],x=u[d];x.start<=g.start+g.count+1?g.count=Math.max(g.count,x.start+x.count-g.start):(++f,u[f]=x)}u.length=f+1;for(let d=0,g=u.length;d<g;d++){let x=u[d];n.bufferSubData(l,x.start*h.BYTES_PER_ELEMENT,h,x.start,x.count)}c.clearUpdateRanges()}c.onUploadCallback()}function s(a){return a.isInterleavedBufferAttribute&&(a=a.data),t.get(a)}function r(a){a.isInterleavedBufferAttribute&&(a=a.data);let c=t.get(a);c&&(n.deleteBuffer(c.buffer),t.delete(a))}function o(a,c){if(a.isInterleavedBufferAttribute&&(a=a.data),a.isGLBufferAttribute){let h=t.get(a);(!h||h.version<a.version)&&t.set(a,{buffer:a.buffer,type:a.type,bytesPerElement:a.elementSize,version:a.version});return}let l=t.get(a);if(l===void 0)t.set(a,e(a,c));else if(l.version<a.version){if(l.size!==a.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");i(l.buffer,a,c),l.version=a.version}}return{get:s,remove:r,update:o}}var Zg=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,Jg=`#ifdef USE_ALPHAHASH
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
#endif`,$g=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,Kg=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,jg=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,Qg=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,tx=`#ifdef USE_AOMAP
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
#endif`,ex=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,nx=`#ifdef USE_BATCHING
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
#endif`,ix=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,sx=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,rx=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,ox=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,ax=`#ifdef USE_IRIDESCENCE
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
#endif`,cx=`#ifdef USE_BUMPMAP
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
#endif`,lx=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,hx=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,ux=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,fx=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,dx=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,px=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,mx=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,gx=`#if defined( USE_COLOR_ALPHA )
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
#endif`,xx=`#define PI 3.141592653589793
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
} // validated`,vx=`#ifdef ENVMAP_TYPE_CUBE_UV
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
#endif`,yx=`vec3 transformedNormal = objectNormal;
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
#endif`,_x=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,Mx=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,bx=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,wx=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,Sx="gl_FragColor = linearToOutputTexel( gl_FragColor );",Tx=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,Ex=`#ifdef USE_ENVMAP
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
#endif`,Ax=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`,Cx=`#ifdef USE_ENVMAP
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
#endif`,Rx=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,Ix=`#ifdef USE_ENVMAP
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
#endif`,Px=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,Lx=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,Dx=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,kx=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,zx=`#ifdef USE_GRADIENTMAP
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
}`,Ux=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Fx=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,Nx=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,Ox=`uniform bool receiveShadow;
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
#endif`,Bx=`#ifdef USE_ENVMAP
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
#endif`,Vx=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,Hx=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,Gx=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,Wx=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,Xx=`PhysicalMaterial material;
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
#endif`,qx=`struct PhysicalMaterial {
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
}`,Yx=`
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
#endif`,Zx=`#if defined( RE_IndirectDiffuse )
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
#endif`,Jx=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,$x=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,Kx=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,jx=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Qx=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,tv=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,ev=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,nv=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,iv=`#if defined( USE_POINTS_UV )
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
#endif`,sv=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,rv=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,ov=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,av=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,cv=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,lv=`#ifdef USE_MORPHTARGETS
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
#endif`,hv=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,uv=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,fv=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,dv=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,pv=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,mv=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,gv=`#ifdef USE_NORMALMAP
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
#endif`,xv=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,vv=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,yv=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,_v=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Mv=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,bv=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,wv=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,Sv=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,Tv=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,Ev=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,Av=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,Cv=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,Rv=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,Iv=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,Pv=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,Lv=`float getShadowMask() {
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
}`,Dv=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,kv=`#ifdef USE_SKINNING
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
#endif`,zv=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,Uv=`#ifdef USE_SKINNING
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
#endif`,Fv=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Nv=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,Ov=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Bv=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,Vv=`#ifdef USE_TRANSMISSION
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
#endif`,Hv=`#ifdef USE_TRANSMISSION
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
#endif`,Gv=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Wv=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Xv=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,qv=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,Yv=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,Zv=`uniform sampler2D t2D;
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
}`,Jv=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,$v=`#ifdef ENVMAP_TYPE_CUBE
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
}`,Kv=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,jv=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Qv=`#include <common>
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
}`,ty=`#if DEPTH_PACKING == 3200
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
}`,ey=`#define DISTANCE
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
}`,ny=`#define DISTANCE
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
}`,iy=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,sy=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,ry=`uniform float scale;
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
}`,oy=`uniform vec3 diffuse;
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
}`,ay=`#include <common>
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
}`,cy=`uniform vec3 diffuse;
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
}`,ly=`#define LAMBERT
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
}`,hy=`#define LAMBERT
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
}`,uy=`#define MATCAP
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
}`,fy=`#define MATCAP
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
}`,dy=`#define NORMAL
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
}`,py=`#define NORMAL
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
}`,my=`#define PHONG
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
}`,gy=`#define PHONG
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
}`,xy=`#define STANDARD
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
}`,vy=`#define STANDARD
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
}`,yy=`#define TOON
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
}`,_y=`#define TOON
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
}`,My=`uniform float size;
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
}`,by=`uniform vec3 diffuse;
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
}`,wy=`#include <common>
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
}`,Sy=`uniform vec3 color;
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
}`,Ty=`uniform float rotation;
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
}`,Ey=`uniform vec3 diffuse;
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
}`,Kt={alphahash_fragment:Zg,alphahash_pars_fragment:Jg,alphamap_fragment:$g,alphamap_pars_fragment:Kg,alphatest_fragment:jg,alphatest_pars_fragment:Qg,aomap_fragment:tx,aomap_pars_fragment:ex,batching_pars_vertex:nx,batching_vertex:ix,begin_vertex:sx,beginnormal_vertex:rx,bsdfs:ox,iridescence_fragment:ax,bumpmap_pars_fragment:cx,clipping_planes_fragment:lx,clipping_planes_pars_fragment:hx,clipping_planes_pars_vertex:ux,clipping_planes_vertex:fx,color_fragment:dx,color_pars_fragment:px,color_pars_vertex:mx,color_vertex:gx,common:xx,cube_uv_reflection_fragment:vx,defaultnormal_vertex:yx,displacementmap_pars_vertex:_x,displacementmap_vertex:Mx,emissivemap_fragment:bx,emissivemap_pars_fragment:wx,colorspace_fragment:Sx,colorspace_pars_fragment:Tx,envmap_fragment:Ex,envmap_common_pars_fragment:Ax,envmap_pars_fragment:Cx,envmap_pars_vertex:Rx,envmap_physical_pars_fragment:Bx,envmap_vertex:Ix,fog_vertex:Px,fog_pars_vertex:Lx,fog_fragment:Dx,fog_pars_fragment:kx,gradientmap_pars_fragment:zx,lightmap_pars_fragment:Ux,lights_lambert_fragment:Fx,lights_lambert_pars_fragment:Nx,lights_pars_begin:Ox,lights_toon_fragment:Vx,lights_toon_pars_fragment:Hx,lights_phong_fragment:Gx,lights_phong_pars_fragment:Wx,lights_physical_fragment:Xx,lights_physical_pars_fragment:qx,lights_fragment_begin:Yx,lights_fragment_maps:Zx,lights_fragment_end:Jx,logdepthbuf_fragment:$x,logdepthbuf_pars_fragment:Kx,logdepthbuf_pars_vertex:jx,logdepthbuf_vertex:Qx,map_fragment:tv,map_pars_fragment:ev,map_particle_fragment:nv,map_particle_pars_fragment:iv,metalnessmap_fragment:sv,metalnessmap_pars_fragment:rv,morphinstance_vertex:ov,morphcolor_vertex:av,morphnormal_vertex:cv,morphtarget_pars_vertex:lv,morphtarget_vertex:hv,normal_fragment_begin:uv,normal_fragment_maps:fv,normal_pars_fragment:dv,normal_pars_vertex:pv,normal_vertex:mv,normalmap_pars_fragment:gv,clearcoat_normal_fragment_begin:xv,clearcoat_normal_fragment_maps:vv,clearcoat_pars_fragment:yv,iridescence_pars_fragment:_v,opaque_fragment:Mv,packing:bv,premultiplied_alpha_fragment:wv,project_vertex:Sv,dithering_fragment:Tv,dithering_pars_fragment:Ev,roughnessmap_fragment:Av,roughnessmap_pars_fragment:Cv,shadowmap_pars_fragment:Rv,shadowmap_pars_vertex:Iv,shadowmap_vertex:Pv,shadowmask_pars_fragment:Lv,skinbase_vertex:Dv,skinning_pars_vertex:kv,skinning_vertex:zv,skinnormal_vertex:Uv,specularmap_fragment:Fv,specularmap_pars_fragment:Nv,tonemapping_fragment:Ov,tonemapping_pars_fragment:Bv,transmission_fragment:Vv,transmission_pars_fragment:Hv,uv_pars_fragment:Gv,uv_pars_vertex:Wv,uv_vertex:Xv,worldpos_vertex:qv,background_vert:Yv,background_frag:Zv,backgroundCube_vert:Jv,backgroundCube_frag:$v,cube_vert:Kv,cube_frag:jv,depth_vert:Qv,depth_frag:ty,distanceRGBA_vert:ey,distanceRGBA_frag:ny,equirect_vert:iy,equirect_frag:sy,linedashed_vert:ry,linedashed_frag:oy,meshbasic_vert:ay,meshbasic_frag:cy,meshlambert_vert:ly,meshlambert_frag:hy,meshmatcap_vert:uy,meshmatcap_frag:fy,meshnormal_vert:dy,meshnormal_frag:py,meshphong_vert:my,meshphong_frag:gy,meshphysical_vert:xy,meshphysical_frag:vy,meshtoon_vert:yy,meshtoon_frag:_y,points_vert:My,points_frag:by,shadow_vert:wy,shadow_frag:Sy,sprite_vert:Ty,sprite_frag:Ey},St={common:{diffuse:{value:new Qt(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Jt},alphaMap:{value:null},alphaMapTransform:{value:new Jt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Jt}},envmap:{envMap:{value:null},envMapRotation:{value:new Jt},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Jt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Jt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Jt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Jt},normalScale:{value:new jt(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Jt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Jt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Jt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Jt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Qt(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new Qt(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Jt},alphaTest:{value:0},uvTransform:{value:new Jt}},sprite:{diffuse:{value:new Qt(16777215)},opacity:{value:1},center:{value:new jt(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Jt},alphaMap:{value:null},alphaMapTransform:{value:new Jt},alphaTest:{value:0}}},ri={basic:{uniforms:Ye([St.common,St.specularmap,St.envmap,St.aomap,St.lightmap,St.fog]),vertexShader:Kt.meshbasic_vert,fragmentShader:Kt.meshbasic_frag},lambert:{uniforms:Ye([St.common,St.specularmap,St.envmap,St.aomap,St.lightmap,St.emissivemap,St.bumpmap,St.normalmap,St.displacementmap,St.fog,St.lights,{emissive:{value:new Qt(0)}}]),vertexShader:Kt.meshlambert_vert,fragmentShader:Kt.meshlambert_frag},phong:{uniforms:Ye([St.common,St.specularmap,St.envmap,St.aomap,St.lightmap,St.emissivemap,St.bumpmap,St.normalmap,St.displacementmap,St.fog,St.lights,{emissive:{value:new Qt(0)},specular:{value:new Qt(1118481)},shininess:{value:30}}]),vertexShader:Kt.meshphong_vert,fragmentShader:Kt.meshphong_frag},standard:{uniforms:Ye([St.common,St.envmap,St.aomap,St.lightmap,St.emissivemap,St.bumpmap,St.normalmap,St.displacementmap,St.roughnessmap,St.metalnessmap,St.fog,St.lights,{emissive:{value:new Qt(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Kt.meshphysical_vert,fragmentShader:Kt.meshphysical_frag},toon:{uniforms:Ye([St.common,St.aomap,St.lightmap,St.emissivemap,St.bumpmap,St.normalmap,St.displacementmap,St.gradientmap,St.fog,St.lights,{emissive:{value:new Qt(0)}}]),vertexShader:Kt.meshtoon_vert,fragmentShader:Kt.meshtoon_frag},matcap:{uniforms:Ye([St.common,St.bumpmap,St.normalmap,St.displacementmap,St.fog,{matcap:{value:null}}]),vertexShader:Kt.meshmatcap_vert,fragmentShader:Kt.meshmatcap_frag},points:{uniforms:Ye([St.points,St.fog]),vertexShader:Kt.points_vert,fragmentShader:Kt.points_frag},dashed:{uniforms:Ye([St.common,St.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Kt.linedashed_vert,fragmentShader:Kt.linedashed_frag},depth:{uniforms:Ye([St.common,St.displacementmap]),vertexShader:Kt.depth_vert,fragmentShader:Kt.depth_frag},normal:{uniforms:Ye([St.common,St.bumpmap,St.normalmap,St.displacementmap,{opacity:{value:1}}]),vertexShader:Kt.meshnormal_vert,fragmentShader:Kt.meshnormal_frag},sprite:{uniforms:Ye([St.sprite,St.fog]),vertexShader:Kt.sprite_vert,fragmentShader:Kt.sprite_frag},background:{uniforms:{uvTransform:{value:new Jt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Kt.background_vert,fragmentShader:Kt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Jt}},vertexShader:Kt.backgroundCube_vert,fragmentShader:Kt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Kt.cube_vert,fragmentShader:Kt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Kt.equirect_vert,fragmentShader:Kt.equirect_frag},distanceRGBA:{uniforms:Ye([St.common,St.displacementmap,{referencePosition:{value:new H},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Kt.distanceRGBA_vert,fragmentShader:Kt.distanceRGBA_frag},shadow:{uniforms:Ye([St.lights,St.fog,{color:{value:new Qt(0)},opacity:{value:1}}]),vertexShader:Kt.shadow_vert,fragmentShader:Kt.shadow_frag}};ri.physical={uniforms:Ye([ri.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Jt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Jt},clearcoatNormalScale:{value:new jt(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Jt},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Jt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Jt},sheen:{value:0},sheenColor:{value:new Qt(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Jt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Jt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Jt},transmissionSamplerSize:{value:new jt},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Jt},attenuationDistance:{value:0},attenuationColor:{value:new Qt(0)},specularColor:{value:new Qt(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Jt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Jt},anisotropyVector:{value:new jt},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Jt}}]),vertexShader:Kt.meshphysical_vert,fragmentShader:Kt.meshphysical_frag};var pl={r:0,b:0,g:0},Ls=new Pn,Ay=new Le;function Cy(n,t,e,i,s,r,o){let a=new Qt(0),c=r===!0?0:1,l,h,u=null,f=0,d=null;function g(y){let v=y.isScene===!0?y.background:null;return v&&v.isTexture&&(v=(y.backgroundBlurriness>0?e:t).get(v)),v}function x(y){let v=!1,w=g(y);w===null?p(a,c):w&&w.isColor&&(p(w,1),v=!0);let S=n.xr.getEnvironmentBlendMode();S==="additive"?i.buffers.color.setClear(0,0,0,1,o):S==="alpha-blend"&&i.buffers.color.setClear(0,0,0,0,o),(n.autoClear||v)&&(i.buffers.depth.setTest(!0),i.buffers.depth.setMask(!0),i.buffers.color.setMask(!0),n.clear(n.autoClearColor,n.autoClearDepth,n.autoClearStencil))}function m(y,v){let w=g(v);w&&(w.isCubeTexture||w.mapping===Co)?(h===void 0&&(h=new me(new br(1,1,1),new ve({name:"BackgroundCubeMaterial",uniforms:Ps(ri.backgroundCube.uniforms),vertexShader:ri.backgroundCube.vertexShader,fragmentShader:ri.backgroundCube.fragmentShader,side:je,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),h.geometry.deleteAttribute("normal"),h.geometry.deleteAttribute("uv"),h.onBeforeRender=function(S,E,R){this.matrixWorld.copyPosition(R.matrixWorld)},Object.defineProperty(h.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),s.update(h)),Ls.copy(v.backgroundRotation),Ls.x*=-1,Ls.y*=-1,Ls.z*=-1,w.isCubeTexture&&w.isRenderTargetTexture===!1&&(Ls.y*=-1,Ls.z*=-1),h.material.uniforms.envMap.value=w,h.material.uniforms.flipEnvMap.value=w.isCubeTexture&&w.isRenderTargetTexture===!1?-1:1,h.material.uniforms.backgroundBlurriness.value=v.backgroundBlurriness,h.material.uniforms.backgroundIntensity.value=v.backgroundIntensity,h.material.uniforms.backgroundRotation.value.setFromMatrix4(Ay.makeRotationFromEuler(Ls)),h.material.toneMapped=re.getTransfer(w.colorSpace)!==fe,(u!==w||f!==w.version||d!==n.toneMapping)&&(h.material.needsUpdate=!0,u=w,f=w.version,d=n.toneMapping),h.layers.enableAll(),y.unshift(h,h.geometry,h.material,0,0,null)):w&&w.isTexture&&(l===void 0&&(l=new me(new Ti(2,2),new ve({name:"BackgroundMaterial",uniforms:Ps(ri.background.uniforms),vertexShader:ri.background.vertexShader,fragmentShader:ri.background.fragmentShader,side:wi,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),s.update(l)),l.material.uniforms.t2D.value=w,l.material.uniforms.backgroundIntensity.value=v.backgroundIntensity,l.material.toneMapped=re.getTransfer(w.colorSpace)!==fe,w.matrixAutoUpdate===!0&&w.updateMatrix(),l.material.uniforms.uvTransform.value.copy(w.matrix),(u!==w||f!==w.version||d!==n.toneMapping)&&(l.material.needsUpdate=!0,u=w,f=w.version,d=n.toneMapping),l.layers.enableAll(),y.unshift(l,l.geometry,l.material,0,0,null))}function p(y,v){y.getRGB(pl,Cu(n)),i.buffers.color.setClear(pl.r,pl.g,pl.b,v,o)}function _(){h!==void 0&&(h.geometry.dispose(),h.material.dispose(),h=void 0),l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0)}return{getClearColor:function(){return a},setClearColor:function(y,v=1){a.set(y),c=v,p(a,c)},getClearAlpha:function(){return c},setClearAlpha:function(y){c=y,p(a,c)},render:x,addToRenderList:m,dispose:_}}function Ry(n,t){let e=n.getParameter(n.MAX_VERTEX_ATTRIBS),i={},s=f(null),r=s,o=!1;function a(M,A,L,D,k){let U=!1,z=u(D,L,A);r!==z&&(r=z,l(r.object)),U=d(M,D,L,k),U&&g(M,D,L,k),k!==null&&t.update(k,n.ELEMENT_ARRAY_BUFFER),(U||o)&&(o=!1,v(M,A,L,D),k!==null&&n.bindBuffer(n.ELEMENT_ARRAY_BUFFER,t.get(k).buffer))}function c(){return n.createVertexArray()}function l(M){return n.bindVertexArray(M)}function h(M){return n.deleteVertexArray(M)}function u(M,A,L){let D=L.wireframe===!0,k=i[M.id];k===void 0&&(k={},i[M.id]=k);let U=k[A.id];U===void 0&&(U={},k[A.id]=U);let z=U[D];return z===void 0&&(z=f(c()),U[D]=z),z}function f(M){let A=[],L=[],D=[];for(let k=0;k<e;k++)A[k]=0,L[k]=0,D[k]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:A,enabledAttributes:L,attributeDivisors:D,object:M,attributes:{},index:null}}function d(M,A,L,D){let k=r.attributes,U=A.attributes,z=0,V=L.getAttributes();for(let N in V)if(V[N].location>=0){let it=k[N],xt=U[N];if(xt===void 0&&(N==="instanceMatrix"&&M.instanceMatrix&&(xt=M.instanceMatrix),N==="instanceColor"&&M.instanceColor&&(xt=M.instanceColor)),it===void 0||it.attribute!==xt||xt&&it.data!==xt.data)return!0;z++}return r.attributesNum!==z||r.index!==D}function g(M,A,L,D){let k={},U=A.attributes,z=0,V=L.getAttributes();for(let N in V)if(V[N].location>=0){let it=U[N];it===void 0&&(N==="instanceMatrix"&&M.instanceMatrix&&(it=M.instanceMatrix),N==="instanceColor"&&M.instanceColor&&(it=M.instanceColor));let xt={};xt.attribute=it,it&&it.data&&(xt.data=it.data),k[N]=xt,z++}r.attributes=k,r.attributesNum=z,r.index=D}function x(){let M=r.newAttributes;for(let A=0,L=M.length;A<L;A++)M[A]=0}function m(M){p(M,0)}function p(M,A){let L=r.newAttributes,D=r.enabledAttributes,k=r.attributeDivisors;L[M]=1,D[M]===0&&(n.enableVertexAttribArray(M),D[M]=1),k[M]!==A&&(n.vertexAttribDivisor(M,A),k[M]=A)}function _(){let M=r.newAttributes,A=r.enabledAttributes;for(let L=0,D=A.length;L<D;L++)A[L]!==M[L]&&(n.disableVertexAttribArray(L),A[L]=0)}function y(M,A,L,D,k,U,z){z===!0?n.vertexAttribIPointer(M,A,L,k,U):n.vertexAttribPointer(M,A,L,D,k,U)}function v(M,A,L,D){x();let k=D.attributes,U=L.getAttributes(),z=A.defaultAttributeValues;for(let V in U){let N=U[V];if(N.location>=0){let X=k[V];if(X===void 0&&(V==="instanceMatrix"&&M.instanceMatrix&&(X=M.instanceMatrix),V==="instanceColor"&&M.instanceColor&&(X=M.instanceColor)),X!==void 0){let it=X.normalized,xt=X.itemSize,bt=t.get(X);if(bt===void 0)continue;let It=bt.buffer,Xt=bt.type,Nt=bt.bytesPerElement,j=Xt===n.INT||Xt===n.UNSIGNED_INT||X.gpuType===kc;if(X.isInterleavedBufferAttribute){let rt=X.data,q=rt.stride,et=X.offset;if(rt.isInstancedInterleavedBuffer){for(let st=0;st<N.locationSize;st++)p(N.location+st,rt.meshPerAttribute);M.isInstancedMesh!==!0&&D._maxInstanceCount===void 0&&(D._maxInstanceCount=rt.meshPerAttribute*rt.count)}else for(let st=0;st<N.locationSize;st++)m(N.location+st);n.bindBuffer(n.ARRAY_BUFFER,It);for(let st=0;st<N.locationSize;st++)y(N.location+st,xt/N.locationSize,Xt,it,q*Nt,(et+xt/N.locationSize*st)*Nt,j)}else{if(X.isInstancedBufferAttribute){for(let rt=0;rt<N.locationSize;rt++)p(N.location+rt,X.meshPerAttribute);M.isInstancedMesh!==!0&&D._maxInstanceCount===void 0&&(D._maxInstanceCount=X.meshPerAttribute*X.count)}else for(let rt=0;rt<N.locationSize;rt++)m(N.location+rt);n.bindBuffer(n.ARRAY_BUFFER,It);for(let rt=0;rt<N.locationSize;rt++)y(N.location+rt,xt/N.locationSize,Xt,it,xt*Nt,xt/N.locationSize*rt*Nt,j)}}else if(z!==void 0){let it=z[V];if(it!==void 0)switch(it.length){case 2:n.vertexAttrib2fv(N.location,it);break;case 3:n.vertexAttrib3fv(N.location,it);break;case 4:n.vertexAttrib4fv(N.location,it);break;default:n.vertexAttrib1fv(N.location,it)}}}}_()}function w(){R();for(let M in i){let A=i[M];for(let L in A){let D=A[L];for(let k in D)h(D[k].object),delete D[k];delete A[L]}delete i[M]}}function S(M){if(i[M.id]===void 0)return;let A=i[M.id];for(let L in A){let D=A[L];for(let k in D)h(D[k].object),delete D[k];delete A[L]}delete i[M.id]}function E(M){for(let A in i){let L=i[A];if(L[M.id]===void 0)continue;let D=L[M.id];for(let k in D)h(D[k].object),delete D[k];delete L[M.id]}}function R(){b(),o=!0,r!==s&&(r=s,l(r.object))}function b(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:a,reset:R,resetDefaultState:b,dispose:w,releaseStatesOfGeometry:S,releaseStatesOfProgram:E,initAttributes:x,enableAttribute:m,disableUnusedAttributes:_}}function Iy(n,t,e){let i;function s(l){i=l}function r(l,h){n.drawArrays(i,l,h),e.update(h,i,1)}function o(l,h,u){u!==0&&(n.drawArraysInstanced(i,l,h,u),e.update(h,i,u))}function a(l,h,u){if(u===0)return;t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(i,l,0,h,0,u);let d=0;for(let g=0;g<u;g++)d+=h[g];e.update(d,i,1)}function c(l,h,u,f){if(u===0)return;let d=t.get("WEBGL_multi_draw");if(d===null)for(let g=0;g<l.length;g++)o(l[g],h[g],f[g]);else{d.multiDrawArraysInstancedWEBGL(i,l,0,h,0,f,0,u);let g=0;for(let x=0;x<u;x++)g+=h[x]*f[x];e.update(g,i,1)}}this.setMode=s,this.render=r,this.renderInstances=o,this.renderMultiDraw=a,this.renderMultiDrawInstances=c}function Py(n,t,e,i){let s;function r(){if(s!==void 0)return s;if(t.has("EXT_texture_filter_anisotropic")===!0){let E=t.get("EXT_texture_filter_anisotropic");s=n.getParameter(E.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function o(E){return!(E!==cn&&i.convert(E)!==n.getParameter(n.IMPLEMENTATION_COLOR_READ_FORMAT))}function a(E){let R=E===Er&&(t.has("EXT_color_buffer_half_float")||t.has("EXT_color_buffer_float"));return!(E!==Dn&&i.convert(E)!==n.getParameter(n.IMPLEMENTATION_COLOR_READ_TYPE)&&E!==si&&!R)}function c(E){if(E==="highp"){if(n.getShaderPrecisionFormat(n.VERTEX_SHADER,n.HIGH_FLOAT).precision>0&&n.getShaderPrecisionFormat(n.FRAGMENT_SHADER,n.HIGH_FLOAT).precision>0)return"highp";E="mediump"}return E==="mediump"&&n.getShaderPrecisionFormat(n.VERTEX_SHADER,n.MEDIUM_FLOAT).precision>0&&n.getShaderPrecisionFormat(n.FRAGMENT_SHADER,n.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let l=e.precision!==void 0?e.precision:"highp",h=c(l);h!==l&&(console.warn("THREE.WebGLRenderer:",l,"not supported, using",h,"instead."),l=h);let u=e.logarithmicDepthBuffer===!0,f=e.reversedDepthBuffer===!0&&t.has("EXT_clip_control"),d=n.getParameter(n.MAX_TEXTURE_IMAGE_UNITS),g=n.getParameter(n.MAX_VERTEX_TEXTURE_IMAGE_UNITS),x=n.getParameter(n.MAX_TEXTURE_SIZE),m=n.getParameter(n.MAX_CUBE_MAP_TEXTURE_SIZE),p=n.getParameter(n.MAX_VERTEX_ATTRIBS),_=n.getParameter(n.MAX_VERTEX_UNIFORM_VECTORS),y=n.getParameter(n.MAX_VARYING_VECTORS),v=n.getParameter(n.MAX_FRAGMENT_UNIFORM_VECTORS),w=g>0,S=n.getParameter(n.MAX_SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:c,textureFormatReadable:o,textureTypeReadable:a,precision:l,logarithmicDepthBuffer:u,reversedDepthBuffer:f,maxTextures:d,maxVertexTextures:g,maxTextureSize:x,maxCubemapSize:m,maxAttributes:p,maxVertexUniforms:_,maxVaryings:y,maxFragmentUniforms:v,vertexTextures:w,maxSamples:S}}function Ly(n){let t=this,e=null,i=0,s=!1,r=!1,o=new ti,a=new Jt,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(u,f){let d=u.length!==0||f||i!==0||s;return s=f,i=u.length,d},this.beginShadows=function(){r=!0,h(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(u,f){e=h(u,f,0)},this.setState=function(u,f,d){let g=u.clippingPlanes,x=u.clipIntersection,m=u.clipShadows,p=n.get(u);if(!s||g===null||g.length===0||r&&!m)r?h(null):l();else{let _=r?0:i,y=_*4,v=p.clippingState||null;c.value=v,v=h(g,f,y,d);for(let w=0;w!==y;++w)v[w]=e[w];p.clippingState=v,this.numIntersection=x?this.numPlanes:0,this.numPlanes+=_}};function l(){c.value!==e&&(c.value=e,c.needsUpdate=i>0),t.numPlanes=i,t.numIntersection=0}function h(u,f,d,g){let x=u!==null?u.length:0,m=null;if(x!==0){if(m=c.value,g!==!0||m===null){let p=d+x*4,_=f.matrixWorldInverse;a.getNormalMatrix(_),(m===null||m.length<p)&&(m=new Float32Array(p));for(let y=0,v=d;y!==x;++y,v+=4)o.copy(u[y]).applyMatrix4(_,a),o.normal.toArray(m,v),m[v+3]=o.constant}c.value=m,c.needsUpdate=!0}return t.numPlanes=x,t.numIntersection=0,m}}function Dy(n){let t=new WeakMap;function e(o,a){return a===Pc?o.mapping=Rs:a===Lc&&(o.mapping=Is),o}function i(o){if(o&&o.isTexture){let a=o.mapping;if(a===Pc||a===Lc)if(t.has(o)){let c=t.get(o).texture;return e(c,o.mapping)}else{let c=o.image;if(c&&c.height>0){let l=new lc(c.height);return l.fromEquirectangularTexture(n,o),t.set(o,l),o.addEventListener("dispose",s),e(l.texture,o.mapping)}else return null}}return o}function s(o){let a=o.target;a.removeEventListener("dispose",s);let c=t.get(a);c!==void 0&&(t.delete(a),c.dispose())}function r(){t=new WeakMap}return{get:i,dispose:r}}var Ir=4,T0=[.125,.215,.35,.446,.526,.582],zs=20,Lu=new bc,E0=new Qt,Du=null,ku=0,zu=0,Uu=!1,ks=(1+Math.sqrt(5))/2,Rr=1/ks,A0=[new H(-ks,Rr,0),new H(ks,Rr,0),new H(-Rr,0,ks),new H(Rr,0,ks),new H(0,ks,-Rr),new H(0,ks,Rr),new H(-1,1,-1),new H(1,1,-1),new H(-1,1,1),new H(1,1,1)],ky=new H,xl=class{constructor(t){this._renderer=t,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(t,e=0,i=.1,s=100,r={}){let{size:o=256,position:a=ky}=r;Du=this._renderer.getRenderTarget(),ku=this._renderer.getActiveCubeFace(),zu=this._renderer.getActiveMipmapLevel(),Uu=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(o);let c=this._allocateTargets();return c.depthBuffer=!0,this._sceneToCubeUV(t,i,s,c,a),e>0&&this._blur(c,0,0,e),this._applyPMREM(c),this._cleanup(c),c}fromEquirectangular(t,e=null){return this._fromTexture(t,e)}fromCubemap(t,e=null){return this._fromTexture(t,e)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=I0(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=R0(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(t){this._lodMax=Math.floor(Math.log2(t)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let t=0;t<this._lodPlanes.length;t++)this._lodPlanes[t].dispose()}_cleanup(t){this._renderer.setRenderTarget(Du,ku,zu),this._renderer.xr.enabled=Uu,t.scissorTest=!1,ml(t,0,0,t.width,t.height)}_fromTexture(t,e){t.mapping===Rs||t.mapping===Is?this._setSize(t.image.length===0?16:t.image[0].width||t.image[0].image.width):this._setSize(t.image.width/4),Du=this._renderer.getRenderTarget(),ku=this._renderer.getActiveCubeFace(),zu=this._renderer.getActiveMipmapLevel(),Uu=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;let i=e||this._allocateTargets();return this._textureToCubeUV(t,i),this._applyPMREM(i),this._cleanup(i),i}_allocateTargets(){let t=3*Math.max(this._cubeSize,112),e=4*this._cubeSize,i={magFilter:Ke,minFilter:Ke,generateMipmaps:!1,type:Er,format:cn,colorSpace:Es,depthBuffer:!1},s=C0(t,e,i);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==t||this._pingPongRenderTarget.height!==e){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=C0(t,e,i);let{_lodMax:r}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=zy(r)),this._blurMaterial=Uy(r,t,e)}return s}_compileMaterial(t){let e=new me(this._lodPlanes[0],t);this._renderer.compile(e,Lu)}_sceneToCubeUV(t,e,i,s,r){let c=new We(90,1,e,i),l=[1,-1,1,1,1,1],h=[1,1,1,-1,-1,-1],u=this._renderer,f=u.autoClear,d=u.toneMapping;u.getClearColor(E0),u.toneMapping=Ri,u.autoClear=!1,u.state.buffers.depth.getReversed()&&(u.setRenderTarget(s),u.clearDepth(),u.setRenderTarget(null));let x=new po({name:"PMREM.Background",side:je,depthWrite:!1,depthTest:!1}),m=new me(new br,x),p=!1,_=t.background;_?_.isColor&&(x.color.copy(_),t.background=null,p=!0):(x.color.copy(E0),p=!0);for(let y=0;y<6;y++){let v=y%3;v===0?(c.up.set(0,l[y],0),c.position.set(r.x,r.y,r.z),c.lookAt(r.x+h[y],r.y,r.z)):v===1?(c.up.set(0,0,l[y]),c.position.set(r.x,r.y,r.z),c.lookAt(r.x,r.y+h[y],r.z)):(c.up.set(0,l[y],0),c.position.set(r.x,r.y,r.z),c.lookAt(r.x,r.y,r.z+h[y]));let w=this._cubeSize;ml(s,v*w,y>2?w:0,w,w),u.setRenderTarget(s),p&&u.render(m,c),u.render(t,c)}m.geometry.dispose(),m.material.dispose(),u.toneMapping=d,u.autoClear=f,t.background=_}_textureToCubeUV(t,e){let i=this._renderer,s=t.mapping===Rs||t.mapping===Is;s?(this._cubemapMaterial===null&&(this._cubemapMaterial=I0()),this._cubemapMaterial.uniforms.flipEnvMap.value=t.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=R0());let r=s?this._cubemapMaterial:this._equirectMaterial,o=new me(this._lodPlanes[0],r),a=r.uniforms;a.envMap.value=t;let c=this._cubeSize;ml(e,0,0,3*c,2*c),i.setRenderTarget(e),i.render(o,Lu)}_applyPMREM(t){let e=this._renderer,i=e.autoClear;e.autoClear=!1;let s=this._lodPlanes.length;for(let r=1;r<s;r++){let o=Math.sqrt(this._sigmas[r]*this._sigmas[r]-this._sigmas[r-1]*this._sigmas[r-1]),a=A0[(s-r-1)%A0.length];this._blur(t,r-1,r,o,a)}e.autoClear=i}_blur(t,e,i,s,r){let o=this._pingPongRenderTarget;this._halfBlur(t,o,e,i,s,"latitudinal",r),this._halfBlur(o,t,i,i,s,"longitudinal",r)}_halfBlur(t,e,i,s,r,o,a){let c=this._renderer,l=this._blurMaterial;o!=="latitudinal"&&o!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");let h=3,u=new me(this._lodPlanes[s],l),f=l.uniforms,d=this._sizeLods[i]-1,g=isFinite(r)?Math.PI/(2*d):2*Math.PI/(2*zs-1),x=r/g,m=isFinite(r)?1+Math.floor(h*x):zs;m>zs&&console.warn(`sigmaRadians, ${r}, is too large and will clip, as it requested ${m} samples when the maximum is set to ${zs}`);let p=[],_=0;for(let E=0;E<zs;++E){let R=E/x,b=Math.exp(-R*R/2);p.push(b),E===0?_+=b:E<m&&(_+=2*b)}for(let E=0;E<p.length;E++)p[E]=p[E]/_;f.envMap.value=t.texture,f.samples.value=m,f.weights.value=p,f.latitudinal.value=o==="latitudinal",a&&(f.poleAxis.value=a);let{_lodMax:y}=this;f.dTheta.value=g,f.mipInt.value=y-i;let v=this._sizeLods[s],w=3*v*(s>y-Ir?s-y+Ir:0),S=4*(this._cubeSize-v);ml(e,w,S,3*v,2*v),c.setRenderTarget(e),c.render(u,Lu)}};function zy(n){let t=[],e=[],i=[],s=n,r=n-Ir+1+T0.length;for(let o=0;o<r;o++){let a=Math.pow(2,s);e.push(a);let c=1/a;o>n-Ir?c=T0[o-n+Ir-1]:o===0&&(c=0),i.push(c);let l=1/(a-2),h=-l,u=1+l,f=[h,h,u,h,u,u,h,h,u,u,h,u],d=6,g=6,x=3,m=2,p=1,_=new Float32Array(x*g*d),y=new Float32Array(m*g*d),v=new Float32Array(p*g*d);for(let S=0;S<d;S++){let E=S%3*2/3-1,R=S>2?0:-1,b=[E,R,0,E+2/3,R,0,E+2/3,R+1,0,E,R,0,E+2/3,R+1,0,E,R+1,0];_.set(b,x*g*S),y.set(f,m*g*S);let M=[S,S,S,S,S,S];v.set(M,p*g*S)}let w=new Ae;w.setAttribute("position",new Te(_,x)),w.setAttribute("uv",new Te(y,m)),w.setAttribute("faceIndex",new Te(v,p)),t.push(w),s>Ir&&s--}return{lodPlanes:t,sizeLods:e,sigmas:i}}function C0(n,t,e){let i=new ei(n,t,e);return i.texture.mapping=Co,i.texture.name="PMREM.cubeUv",i.scissorTest=!0,i}function ml(n,t,e,i,s){n.viewport.set(t,e,i,s),n.scissor.set(t,e,i,s)}function Uy(n,t,e){let i=new Float32Array(zs),s=new H(0,1,0);return new ve({name:"SphericalGaussianBlur",defines:{n:zs,CUBEUV_TEXEL_WIDTH:1/t,CUBEUV_TEXEL_HEIGHT:1/e,CUBEUV_MAX_MIP:`${n}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:i},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:s}},vertexShader:qu(),fragmentShader:`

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
		`,blending:Ci,depthTest:!1,depthWrite:!1})}function R0(){return new ve({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:qu(),fragmentShader:`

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
		`,blending:Ci,depthTest:!1,depthWrite:!1})}function I0(){return new ve({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:qu(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:Ci,depthTest:!1,depthWrite:!1})}function qu(){return`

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
	`}function Fy(n){let t=new WeakMap,e=null;function i(a){if(a&&a.isTexture){let c=a.mapping,l=c===Pc||c===Lc,h=c===Rs||c===Is;if(l||h){let u=t.get(a),f=u!==void 0?u.texture.pmremVersion:0;if(a.isRenderTargetTexture&&a.pmremVersion!==f)return e===null&&(e=new xl(n)),u=l?e.fromEquirectangular(a,u):e.fromCubemap(a,u),u.texture.pmremVersion=a.pmremVersion,t.set(a,u),u.texture;if(u!==void 0)return u.texture;{let d=a.image;return l&&d&&d.height>0||h&&d&&s(d)?(e===null&&(e=new xl(n)),u=l?e.fromEquirectangular(a):e.fromCubemap(a),u.texture.pmremVersion=a.pmremVersion,t.set(a,u),a.addEventListener("dispose",r),u.texture):null}}}return a}function s(a){let c=0,l=6;for(let h=0;h<l;h++)a[h]!==void 0&&c++;return c===l}function r(a){let c=a.target;c.removeEventListener("dispose",r);let l=t.get(c);l!==void 0&&(t.delete(c),l.dispose())}function o(){t=new WeakMap,e!==null&&(e.dispose(),e=null)}return{get:i,dispose:o}}function Ny(n){let t={};function e(i){if(t[i]!==void 0)return t[i];let s;switch(i){case"WEBGL_depth_texture":s=n.getExtension("WEBGL_depth_texture")||n.getExtension("MOZ_WEBGL_depth_texture")||n.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":s=n.getExtension("EXT_texture_filter_anisotropic")||n.getExtension("MOZ_EXT_texture_filter_anisotropic")||n.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":s=n.getExtension("WEBGL_compressed_texture_s3tc")||n.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||n.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":s=n.getExtension("WEBGL_compressed_texture_pvrtc")||n.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:s=n.getExtension(i)}return t[i]=s,s}return{has:function(i){return e(i)!==null},init:function(){e("EXT_color_buffer_float"),e("WEBGL_clip_cull_distance"),e("OES_texture_float_linear"),e("EXT_color_buffer_half_float"),e("WEBGL_multisampled_render_to_texture"),e("WEBGL_render_shared_exponent")},get:function(i){let s=e(i);return s===null&&_r("THREE.WebGLRenderer: "+i+" extension not supported."),s}}}function Oy(n,t,e,i){let s={},r=new WeakMap;function o(u){let f=u.target;f.index!==null&&t.remove(f.index);for(let g in f.attributes)t.remove(f.attributes[g]);f.removeEventListener("dispose",o),delete s[f.id];let d=r.get(f);d&&(t.remove(d),r.delete(f)),i.releaseStatesOfGeometry(f),f.isInstancedBufferGeometry===!0&&delete f._maxInstanceCount,e.memory.geometries--}function a(u,f){return s[f.id]===!0||(f.addEventListener("dispose",o),s[f.id]=!0,e.memory.geometries++),f}function c(u){let f=u.attributes;for(let d in f)t.update(f[d],n.ARRAY_BUFFER)}function l(u){let f=[],d=u.index,g=u.attributes.position,x=0;if(d!==null){let _=d.array;x=d.version;for(let y=0,v=_.length;y<v;y+=3){let w=_[y+0],S=_[y+1],E=_[y+2];f.push(w,S,S,E,E,w)}}else if(g!==void 0){let _=g.array;x=g.version;for(let y=0,v=_.length/3-1;y<v;y+=3){let w=y+0,S=y+1,E=y+2;f.push(w,S,S,E,E,w)}}else return;let m=new(Au(f)?xo:go)(f,1);m.version=x;let p=r.get(u);p&&t.remove(p),r.set(u,m)}function h(u){let f=r.get(u);if(f){let d=u.index;d!==null&&f.version<d.version&&l(u)}else l(u);return r.get(u)}return{get:a,update:c,getWireframeAttribute:h}}function By(n,t,e){let i;function s(f){i=f}let r,o;function a(f){r=f.type,o=f.bytesPerElement}function c(f,d){n.drawElements(i,d,r,f*o),e.update(d,i,1)}function l(f,d,g){g!==0&&(n.drawElementsInstanced(i,d,r,f*o,g),e.update(d,i,g))}function h(f,d,g){if(g===0)return;t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(i,d,0,r,f,0,g);let m=0;for(let p=0;p<g;p++)m+=d[p];e.update(m,i,1)}function u(f,d,g,x){if(g===0)return;let m=t.get("WEBGL_multi_draw");if(m===null)for(let p=0;p<f.length;p++)l(f[p]/o,d[p],x[p]);else{m.multiDrawElementsInstancedWEBGL(i,d,0,r,f,0,x,0,g);let p=0;for(let _=0;_<g;_++)p+=d[_]*x[_];e.update(p,i,1)}}this.setMode=s,this.setIndex=a,this.render=c,this.renderInstances=l,this.renderMultiDraw=h,this.renderMultiDrawInstances=u}function Vy(n){let t={geometries:0,textures:0},e={frame:0,calls:0,triangles:0,points:0,lines:0};function i(r,o,a){switch(e.calls++,o){case n.TRIANGLES:e.triangles+=a*(r/3);break;case n.LINES:e.lines+=a*(r/2);break;case n.LINE_STRIP:e.lines+=a*(r-1);break;case n.LINE_LOOP:e.lines+=a*r;break;case n.POINTS:e.points+=a*r;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",o);break}}function s(){e.calls=0,e.triangles=0,e.points=0,e.lines=0}return{memory:t,render:e,programs:null,autoReset:!0,reset:s,update:i}}function Hy(n,t,e){let i=new WeakMap,s=new ie;function r(o,a,c){let l=o.morphTargetInfluences,h=a.morphAttributes.position||a.morphAttributes.normal||a.morphAttributes.color,u=h!==void 0?h.length:0,f=i.get(a);if(f===void 0||f.count!==u){let b=function(){E.dispose(),i.delete(a),a.removeEventListener("dispose",b)};f!==void 0&&f.texture.dispose();let d=a.morphAttributes.position!==void 0,g=a.morphAttributes.normal!==void 0,x=a.morphAttributes.color!==void 0,m=a.morphAttributes.position||[],p=a.morphAttributes.normal||[],_=a.morphAttributes.color||[],y=0;d===!0&&(y=1),g===!0&&(y=2),x===!0&&(y=3);let v=a.attributes.position.count*y,w=1;v>t.maxTextureSize&&(w=Math.ceil(v/t.maxTextureSize),v=t.maxTextureSize);let S=new Float32Array(v*w*4*u),E=new uo(S,v,w,u);E.type=si,E.needsUpdate=!0;let R=y*4;for(let M=0;M<u;M++){let A=m[M],L=p[M],D=_[M],k=v*w*4*M;for(let U=0;U<A.count;U++){let z=U*R;d===!0&&(s.fromBufferAttribute(A,U),S[k+z+0]=s.x,S[k+z+1]=s.y,S[k+z+2]=s.z,S[k+z+3]=0),g===!0&&(s.fromBufferAttribute(L,U),S[k+z+4]=s.x,S[k+z+5]=s.y,S[k+z+6]=s.z,S[k+z+7]=0),x===!0&&(s.fromBufferAttribute(D,U),S[k+z+8]=s.x,S[k+z+9]=s.y,S[k+z+10]=s.z,S[k+z+11]=D.itemSize===4?s.w:1)}}f={count:u,texture:E,size:new jt(v,w)},i.set(a,f),a.addEventListener("dispose",b)}if(o.isInstancedMesh===!0&&o.morphTexture!==null)c.getUniforms().setValue(n,"morphTexture",o.morphTexture,e);else{let d=0;for(let x=0;x<l.length;x++)d+=l[x];let g=a.morphTargetsRelative?1:1-d;c.getUniforms().setValue(n,"morphTargetBaseInfluence",g),c.getUniforms().setValue(n,"morphTargetInfluences",l)}c.getUniforms().setValue(n,"morphTargetsTexture",f.texture,e),c.getUniforms().setValue(n,"morphTargetsTextureSize",f.size)}return{update:r}}function Gy(n,t,e,i){let s=new WeakMap;function r(c){let l=i.render.frame,h=c.geometry,u=t.get(c,h);if(s.get(u)!==l&&(t.update(u),s.set(u,l)),c.isInstancedMesh&&(c.hasEventListener("dispose",a)===!1&&c.addEventListener("dispose",a),s.get(c)!==l&&(e.update(c.instanceMatrix,n.ARRAY_BUFFER),c.instanceColor!==null&&e.update(c.instanceColor,n.ARRAY_BUFFER),s.set(c,l))),c.isSkinnedMesh){let f=c.skeleton;s.get(f)!==l&&(f.update(),s.set(f,l))}return u}function o(){s=new WeakMap}function a(c){let l=c.target;l.removeEventListener("dispose",a),e.remove(l.instanceMatrix),l.instanceColor!==null&&e.remove(l.instanceColor)}return{update:r,dispose:o}}var J0=new Xe,P0=new So(1,1),$0=new uo,K0=new oc,j0=new _o,L0=[],D0=[],k0=new Float32Array(16),z0=new Float32Array(9),U0=new Float32Array(4);function Lr(n,t,e){let i=n[0];if(i<=0||i>0)return n;let s=t*e,r=L0[s];if(r===void 0&&(r=new Float32Array(s),L0[s]=r),t!==0){i.toArray(r,0);for(let o=1,a=0;o!==t;++o)a+=e,n[o].toArray(r,a)}return r}function De(n,t){if(n.length!==t.length)return!1;for(let e=0,i=n.length;e<i;e++)if(n[e]!==t[e])return!1;return!0}function ke(n,t){for(let e=0,i=t.length;e<i;e++)n[e]=t[e]}function yl(n,t){let e=D0[t];e===void 0&&(e=new Int32Array(t),D0[t]=e);for(let i=0;i!==t;++i)e[i]=n.allocateTextureUnit();return e}function Wy(n,t){let e=this.cache;e[0]!==t&&(n.uniform1f(this.addr,t),e[0]=t)}function Xy(n,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(n.uniform2f(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(De(e,t))return;n.uniform2fv(this.addr,t),ke(e,t)}}function qy(n,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(n.uniform3f(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else if(t.r!==void 0)(e[0]!==t.r||e[1]!==t.g||e[2]!==t.b)&&(n.uniform3f(this.addr,t.r,t.g,t.b),e[0]=t.r,e[1]=t.g,e[2]=t.b);else{if(De(e,t))return;n.uniform3fv(this.addr,t),ke(e,t)}}function Yy(n,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(n.uniform4f(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(De(e,t))return;n.uniform4fv(this.addr,t),ke(e,t)}}function Zy(n,t){let e=this.cache,i=t.elements;if(i===void 0){if(De(e,t))return;n.uniformMatrix2fv(this.addr,!1,t),ke(e,t)}else{if(De(e,i))return;U0.set(i),n.uniformMatrix2fv(this.addr,!1,U0),ke(e,i)}}function Jy(n,t){let e=this.cache,i=t.elements;if(i===void 0){if(De(e,t))return;n.uniformMatrix3fv(this.addr,!1,t),ke(e,t)}else{if(De(e,i))return;z0.set(i),n.uniformMatrix3fv(this.addr,!1,z0),ke(e,i)}}function $y(n,t){let e=this.cache,i=t.elements;if(i===void 0){if(De(e,t))return;n.uniformMatrix4fv(this.addr,!1,t),ke(e,t)}else{if(De(e,i))return;k0.set(i),n.uniformMatrix4fv(this.addr,!1,k0),ke(e,i)}}function Ky(n,t){let e=this.cache;e[0]!==t&&(n.uniform1i(this.addr,t),e[0]=t)}function jy(n,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(n.uniform2i(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(De(e,t))return;n.uniform2iv(this.addr,t),ke(e,t)}}function Qy(n,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(n.uniform3i(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(De(e,t))return;n.uniform3iv(this.addr,t),ke(e,t)}}function t2(n,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(n.uniform4i(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(De(e,t))return;n.uniform4iv(this.addr,t),ke(e,t)}}function e2(n,t){let e=this.cache;e[0]!==t&&(n.uniform1ui(this.addr,t),e[0]=t)}function n2(n,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(n.uniform2ui(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(De(e,t))return;n.uniform2uiv(this.addr,t),ke(e,t)}}function i2(n,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(n.uniform3ui(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(De(e,t))return;n.uniform3uiv(this.addr,t),ke(e,t)}}function s2(n,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(n.uniform4ui(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(De(e,t))return;n.uniform4uiv(this.addr,t),ke(e,t)}}function r2(n,t,e){let i=this.cache,s=e.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s);let r;this.type===n.SAMPLER_2D_SHADOW?(P0.compareFunction=Tu,r=P0):r=J0,e.setTexture2D(t||r,s)}function o2(n,t,e){let i=this.cache,s=e.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s),e.setTexture3D(t||K0,s)}function a2(n,t,e){let i=this.cache,s=e.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s),e.setTextureCube(t||j0,s)}function c2(n,t,e){let i=this.cache,s=e.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s),e.setTexture2DArray(t||$0,s)}function l2(n){switch(n){case 5126:return Wy;case 35664:return Xy;case 35665:return qy;case 35666:return Yy;case 35674:return Zy;case 35675:return Jy;case 35676:return $y;case 5124:case 35670:return Ky;case 35667:case 35671:return jy;case 35668:case 35672:return Qy;case 35669:case 35673:return t2;case 5125:return e2;case 36294:return n2;case 36295:return i2;case 36296:return s2;case 35678:case 36198:case 36298:case 36306:case 35682:return r2;case 35679:case 36299:case 36307:return o2;case 35680:case 36300:case 36308:case 36293:return a2;case 36289:case 36303:case 36311:case 36292:return c2}}function h2(n,t){n.uniform1fv(this.addr,t)}function u2(n,t){let e=Lr(t,this.size,2);n.uniform2fv(this.addr,e)}function f2(n,t){let e=Lr(t,this.size,3);n.uniform3fv(this.addr,e)}function d2(n,t){let e=Lr(t,this.size,4);n.uniform4fv(this.addr,e)}function p2(n,t){let e=Lr(t,this.size,4);n.uniformMatrix2fv(this.addr,!1,e)}function m2(n,t){let e=Lr(t,this.size,9);n.uniformMatrix3fv(this.addr,!1,e)}function g2(n,t){let e=Lr(t,this.size,16);n.uniformMatrix4fv(this.addr,!1,e)}function x2(n,t){n.uniform1iv(this.addr,t)}function v2(n,t){n.uniform2iv(this.addr,t)}function y2(n,t){n.uniform3iv(this.addr,t)}function _2(n,t){n.uniform4iv(this.addr,t)}function M2(n,t){n.uniform1uiv(this.addr,t)}function b2(n,t){n.uniform2uiv(this.addr,t)}function w2(n,t){n.uniform3uiv(this.addr,t)}function S2(n,t){n.uniform4uiv(this.addr,t)}function T2(n,t,e){let i=this.cache,s=t.length,r=yl(e,s);De(i,r)||(n.uniform1iv(this.addr,r),ke(i,r));for(let o=0;o!==s;++o)e.setTexture2D(t[o]||J0,r[o])}function E2(n,t,e){let i=this.cache,s=t.length,r=yl(e,s);De(i,r)||(n.uniform1iv(this.addr,r),ke(i,r));for(let o=0;o!==s;++o)e.setTexture3D(t[o]||K0,r[o])}function A2(n,t,e){let i=this.cache,s=t.length,r=yl(e,s);De(i,r)||(n.uniform1iv(this.addr,r),ke(i,r));for(let o=0;o!==s;++o)e.setTextureCube(t[o]||j0,r[o])}function C2(n,t,e){let i=this.cache,s=t.length,r=yl(e,s);De(i,r)||(n.uniform1iv(this.addr,r),ke(i,r));for(let o=0;o!==s;++o)e.setTexture2DArray(t[o]||$0,r[o])}function R2(n){switch(n){case 5126:return h2;case 35664:return u2;case 35665:return f2;case 35666:return d2;case 35674:return p2;case 35675:return m2;case 35676:return g2;case 5124:case 35670:return x2;case 35667:case 35671:return v2;case 35668:case 35672:return y2;case 35669:case 35673:return _2;case 5125:return M2;case 36294:return b2;case 36295:return w2;case 36296:return S2;case 35678:case 36198:case 36298:case 36306:case 35682:return T2;case 35679:case 36299:case 36307:return E2;case 35680:case 36300:case 36308:case 36293:return A2;case 36289:case 36303:case 36311:case 36292:return C2}}var Nu=class{constructor(t,e,i){this.id=t,this.addr=i,this.cache=[],this.type=e.type,this.setValue=l2(e.type)}},Ou=class{constructor(t,e,i){this.id=t,this.addr=i,this.cache=[],this.type=e.type,this.size=e.size,this.setValue=R2(e.type)}},Bu=class{constructor(t){this.id=t,this.seq=[],this.map={}}setValue(t,e,i){let s=this.seq;for(let r=0,o=s.length;r!==o;++r){let a=s[r];a.setValue(t,e[a.id],i)}}},Fu=/(\w+)(\])?(\[|\.)?/g;function F0(n,t){n.seq.push(t),n.map[t.id]=t}function I2(n,t,e){let i=n.name,s=i.length;for(Fu.lastIndex=0;;){let r=Fu.exec(i),o=Fu.lastIndex,a=r[1],c=r[2]==="]",l=r[3];if(c&&(a=a|0),l===void 0||l==="["&&o+2===s){F0(e,l===void 0?new Nu(a,n,t):new Ou(a,n,t));break}else{let u=e.map[a];u===void 0&&(u=new Bu(a),F0(e,u)),e=u}}}var Pr=class{constructor(t,e){this.seq=[],this.map={};let i=t.getProgramParameter(e,t.ACTIVE_UNIFORMS);for(let s=0;s<i;++s){let r=t.getActiveUniform(e,s),o=t.getUniformLocation(e,r.name);I2(r,o,this)}}setValue(t,e,i,s){let r=this.map[e];r!==void 0&&r.setValue(t,i,s)}setOptional(t,e,i){let s=e[i];s!==void 0&&this.setValue(t,i,s)}static upload(t,e,i,s){for(let r=0,o=e.length;r!==o;++r){let a=e[r],c=i[a.id];c.needsUpdate!==!1&&a.setValue(t,c.value,s)}}static seqWithValue(t,e){let i=[];for(let s=0,r=t.length;s!==r;++s){let o=t[s];o.id in e&&i.push(o)}return i}};function N0(n,t,e){let i=n.createShader(t);return n.shaderSource(i,e),n.compileShader(i),i}var P2=37297,L2=0;function D2(n,t){let e=n.split(`
`),i=[],s=Math.max(t-6,0),r=Math.min(t+6,e.length);for(let o=s;o<r;o++){let a=o+1;i.push(`${a===t?">":" "} ${a}: ${e[o]}`)}return i.join(`
`)}var O0=new Jt;function k2(n){re._getMatrix(O0,re.workingColorSpace,n);let t=`mat3( ${O0.elements.map(e=>e.toFixed(4))} )`;switch(re.getTransfer(n)){case co:return[t,"LinearTransferOETF"];case fe:return[t,"sRGBTransferOETF"];default:return console.warn("THREE.WebGLProgram: Unsupported color space: ",n),[t,"LinearTransferOETF"]}}function B0(n,t,e){let i=n.getShaderParameter(t,n.COMPILE_STATUS),r=(n.getShaderInfoLog(t)||"").trim();if(i&&r==="")return"";let o=/ERROR: 0:(\d+)/.exec(r);if(o){let a=parseInt(o[1]);return e.toUpperCase()+`

`+r+`

`+D2(n.getShaderSource(t),a)}else return r}function z2(n,t){let e=k2(t);return[`vec4 ${n}( vec4 value ) {`,`	return ${e[1]}( vec4( value.rgb * ${e[0]}, value.a ) );`,"}"].join(`
`)}function U2(n,t){let e;switch(t){case e0:e="Linear";break;case n0:e="Reinhard";break;case i0:e="Cineon";break;case s0:e="ACESFilmic";break;case o0:e="AgX";break;case a0:e="Neutral";break;case r0:e="Custom";break;default:console.warn("THREE.WebGLProgram: Unsupported toneMapping:",t),e="Linear"}return"vec3 "+n+"( vec3 color ) { return "+e+"ToneMapping( color ); }"}var gl=new H;function F2(){re.getLuminanceCoefficients(gl);let n=gl.x.toFixed(4),t=gl.y.toFixed(4),e=gl.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${n}, ${t}, ${e} );`,"	return dot( weights, rgb );","}"].join(`
`)}function N2(n){return[n.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",n.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(ko).join(`
`)}function O2(n){let t=[];for(let e in n){let i=n[e];i!==!1&&t.push("#define "+e+" "+i)}return t.join(`
`)}function B2(n,t){let e={},i=n.getProgramParameter(t,n.ACTIVE_ATTRIBUTES);for(let s=0;s<i;s++){let r=n.getActiveAttrib(t,s),o=r.name,a=1;r.type===n.FLOAT_MAT2&&(a=2),r.type===n.FLOAT_MAT3&&(a=3),r.type===n.FLOAT_MAT4&&(a=4),e[o]={type:r.type,location:n.getAttribLocation(t,o),locationSize:a}}return e}function ko(n){return n!==""}function V0(n,t){let e=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return n.replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,e).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows)}function H0(n,t){return n.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var V2=/^[ \t]*#include +<([\w\d./]+)>/gm;function Vu(n){return n.replace(V2,G2)}var H2=new Map;function G2(n,t){let e=Kt[t];if(e===void 0){let i=H2.get(t);if(i!==void 0)e=Kt[i],console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',t,i);else throw new Error("Can not resolve #include <"+t+">")}return Vu(e)}var W2=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function G0(n){return n.replace(W2,X2)}function X2(n,t,e,i){let s="";for(let r=parseInt(t);r<parseInt(e);r++)s+=i.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return s}function W0(n){let t=`precision ${n.precision} float;
	precision ${n.precision} int;
	precision ${n.precision} sampler2D;
	precision ${n.precision} samplerCube;
	precision ${n.precision} sampler3D;
	precision ${n.precision} sampler2DArray;
	precision ${n.precision} sampler2DShadow;
	precision ${n.precision} samplerCubeShadow;
	precision ${n.precision} sampler2DArrayShadow;
	precision ${n.precision} isampler2D;
	precision ${n.precision} isampler3D;
	precision ${n.precision} isamplerCube;
	precision ${n.precision} isampler2DArray;
	precision ${n.precision} usampler2D;
	precision ${n.precision} usampler3D;
	precision ${n.precision} usamplerCube;
	precision ${n.precision} usampler2DArray;
	`;return n.precision==="highp"?t+=`
#define HIGH_PRECISION`:n.precision==="mediump"?t+=`
#define MEDIUM_PRECISION`:n.precision==="lowp"&&(t+=`
#define LOW_PRECISION`),t}function q2(n){let t="SHADOWMAP_TYPE_BASIC";return n.shadowMapType===hu?t="SHADOWMAP_TYPE_PCF":n.shadowMapType===kp?t="SHADOWMAP_TYPE_PCF_SOFT":n.shadowMapType===ni&&(t="SHADOWMAP_TYPE_VSM"),t}function Y2(n){let t="ENVMAP_TYPE_CUBE";if(n.envMap)switch(n.envMapMode){case Rs:case Is:t="ENVMAP_TYPE_CUBE";break;case Co:t="ENVMAP_TYPE_CUBE_UV";break}return t}function Z2(n){let t="ENVMAP_MODE_REFLECTION";if(n.envMap)switch(n.envMapMode){case Is:t="ENVMAP_MODE_REFRACTION";break}return t}function J2(n){let t="ENVMAP_BLENDING_NONE";if(n.envMap)switch(n.combine){case pu:t="ENVMAP_BLENDING_MULTIPLY";break;case Qp:t="ENVMAP_BLENDING_MIX";break;case t0:t="ENVMAP_BLENDING_ADD";break}return t}function $2(n){let t=n.envMapCubeUVHeight;if(t===null)return null;let e=Math.log2(t)-2,i=1/t;return{texelWidth:1/(3*Math.max(Math.pow(2,e),112)),texelHeight:i,maxMip:e}}function K2(n,t,e,i){let s=n.getContext(),r=e.defines,o=e.vertexShader,a=e.fragmentShader,c=q2(e),l=Y2(e),h=Z2(e),u=J2(e),f=$2(e),d=N2(e),g=O2(r),x=s.createProgram(),m,p,_=e.glslVersion?"#version "+e.glslVersion+`
`:"";e.isRawShaderMaterial?(m=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g].filter(ko).join(`
`),m.length>0&&(m+=`
`),p=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g].filter(ko).join(`
`),p.length>0&&(p+=`
`)):(m=[W0(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g,e.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",e.batching?"#define USE_BATCHING":"",e.batchingColor?"#define USE_BATCHING_COLOR":"",e.instancing?"#define USE_INSTANCING":"",e.instancingColor?"#define USE_INSTANCING_COLOR":"",e.instancingMorph?"#define USE_INSTANCING_MORPH":"",e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.map?"#define USE_MAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+h:"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.displacementMap?"#define USE_DISPLACEMENTMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.mapUv?"#define MAP_UV "+e.mapUv:"",e.alphaMapUv?"#define ALPHAMAP_UV "+e.alphaMapUv:"",e.lightMapUv?"#define LIGHTMAP_UV "+e.lightMapUv:"",e.aoMapUv?"#define AOMAP_UV "+e.aoMapUv:"",e.emissiveMapUv?"#define EMISSIVEMAP_UV "+e.emissiveMapUv:"",e.bumpMapUv?"#define BUMPMAP_UV "+e.bumpMapUv:"",e.normalMapUv?"#define NORMALMAP_UV "+e.normalMapUv:"",e.displacementMapUv?"#define DISPLACEMENTMAP_UV "+e.displacementMapUv:"",e.metalnessMapUv?"#define METALNESSMAP_UV "+e.metalnessMapUv:"",e.roughnessMapUv?"#define ROUGHNESSMAP_UV "+e.roughnessMapUv:"",e.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+e.anisotropyMapUv:"",e.clearcoatMapUv?"#define CLEARCOATMAP_UV "+e.clearcoatMapUv:"",e.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+e.clearcoatNormalMapUv:"",e.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+e.clearcoatRoughnessMapUv:"",e.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+e.iridescenceMapUv:"",e.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+e.iridescenceThicknessMapUv:"",e.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+e.sheenColorMapUv:"",e.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+e.sheenRoughnessMapUv:"",e.specularMapUv?"#define SPECULARMAP_UV "+e.specularMapUv:"",e.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+e.specularColorMapUv:"",e.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+e.specularIntensityMapUv:"",e.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+e.transmissionMapUv:"",e.thicknessMapUv?"#define THICKNESSMAP_UV "+e.thicknessMapUv:"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.flatShading?"#define FLAT_SHADED":"",e.skinning?"#define USE_SKINNING":"",e.morphTargets?"#define USE_MORPHTARGETS":"",e.morphNormals&&e.flatShading===!1?"#define USE_MORPHNORMALS":"",e.morphColors?"#define USE_MORPHCOLORS":"",e.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+e.morphTextureStride:"",e.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+e.morphTargetsCount:"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+c:"",e.sizeAttenuation?"#define USE_SIZEATTENUATION":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",e.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(ko).join(`
`),p=[W0(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g,e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",e.map?"#define USE_MAP":"",e.matcap?"#define USE_MATCAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+l:"",e.envMap?"#define "+h:"",e.envMap?"#define "+u:"",f?"#define CUBEUV_TEXEL_WIDTH "+f.texelWidth:"",f?"#define CUBEUV_TEXEL_HEIGHT "+f.texelHeight:"",f?"#define CUBEUV_MAX_MIP "+f.maxMip+".0":"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoat?"#define USE_CLEARCOAT":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.dispersion?"#define USE_DISPERSION":"",e.iridescence?"#define USE_IRIDESCENCE":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaTest?"#define USE_ALPHATEST":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.sheen?"#define USE_SHEEN":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors||e.instancingColor||e.batchingColor?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.gradientMap?"#define USE_GRADIENTMAP":"",e.flatShading?"#define FLAT_SHADED":"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+c:"",e.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",e.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",e.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",e.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",e.toneMapping!==Ri?"#define TONE_MAPPING":"",e.toneMapping!==Ri?Kt.tonemapping_pars_fragment:"",e.toneMapping!==Ri?U2("toneMapping",e.toneMapping):"",e.dithering?"#define DITHERING":"",e.opaque?"#define OPAQUE":"",Kt.colorspace_pars_fragment,z2("linearToOutputTexel",e.outputColorSpace),F2(),e.useDepthPacking?"#define DEPTH_PACKING "+e.depthPacking:"",`
`].filter(ko).join(`
`)),o=Vu(o),o=V0(o,e),o=H0(o,e),a=Vu(a),a=V0(a,e),a=H0(a,e),o=G0(o),a=G0(a),e.isRawShaderMaterial!==!0&&(_=`#version 300 es
`,m=[d,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+m,p=["#define varying in",e.glslVersion===Eu?"":"layout(location = 0) out highp vec4 pc_fragColor;",e.glslVersion===Eu?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+p);let y=_+m+o,v=_+p+a,w=N0(s,s.VERTEX_SHADER,y),S=N0(s,s.FRAGMENT_SHADER,v);s.attachShader(x,w),s.attachShader(x,S),e.index0AttributeName!==void 0?s.bindAttribLocation(x,0,e.index0AttributeName):e.morphTargets===!0&&s.bindAttribLocation(x,0,"position"),s.linkProgram(x);function E(A){if(n.debug.checkShaderErrors){let L=s.getProgramInfoLog(x)||"",D=s.getShaderInfoLog(w)||"",k=s.getShaderInfoLog(S)||"",U=L.trim(),z=D.trim(),V=k.trim(),N=!0,X=!0;if(s.getProgramParameter(x,s.LINK_STATUS)===!1)if(N=!1,typeof n.debug.onShaderError=="function")n.debug.onShaderError(s,x,w,S);else{let it=B0(s,w,"vertex"),xt=B0(s,S,"fragment");console.error("THREE.WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(x,s.VALIDATE_STATUS)+`

Material Name: `+A.name+`
Material Type: `+A.type+`

Program Info Log: `+U+`
`+it+`
`+xt)}else U!==""?console.warn("THREE.WebGLProgram: Program Info Log:",U):(z===""||V==="")&&(X=!1);X&&(A.diagnostics={runnable:N,programLog:U,vertexShader:{log:z,prefix:m},fragmentShader:{log:V,prefix:p}})}s.deleteShader(w),s.deleteShader(S),R=new Pr(s,x),b=B2(s,x)}let R;this.getUniforms=function(){return R===void 0&&E(this),R};let b;this.getAttributes=function(){return b===void 0&&E(this),b};let M=e.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return M===!1&&(M=s.getProgramParameter(x,P2)),M},this.destroy=function(){i.releaseStatesOfProgram(this),s.deleteProgram(x),this.program=void 0},this.type=e.shaderType,this.name=e.shaderName,this.id=L2++,this.cacheKey=t,this.usedTimes=1,this.program=x,this.vertexShader=w,this.fragmentShader=S,this}var j2=0,Hu=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(t){let e=t.vertexShader,i=t.fragmentShader,s=this._getShaderStage(e),r=this._getShaderStage(i),o=this._getShaderCacheForMaterial(t);return o.has(s)===!1&&(o.add(s),s.usedTimes++),o.has(r)===!1&&(o.add(r),r.usedTimes++),this}remove(t){let e=this.materialCache.get(t);for(let i of e)i.usedTimes--,i.usedTimes===0&&this.shaderCache.delete(i.code);return this.materialCache.delete(t),this}getVertexShaderID(t){return this._getShaderStage(t.vertexShader).id}getFragmentShaderID(t){return this._getShaderStage(t.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(t){let e=this.materialCache,i=e.get(t);return i===void 0&&(i=new Set,e.set(t,i)),i}_getShaderStage(t){let e=this.shaderCache,i=e.get(t);return i===void 0&&(i=new Gu(t),e.set(t,i)),i}},Gu=class{constructor(t){this.id=j2++,this.code=t,this.usedTimes=0}};function Q2(n,t,e,i,s,r,o){let a=new fo,c=new Hu,l=new Set,h=[],u=s.logarithmicDepthBuffer,f=s.vertexTextures,d=s.precision,g={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distanceRGBA",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function x(b){return l.add(b),b===0?"uv":`uv${b}`}function m(b,M,A,L,D){let k=L.fog,U=D.geometry,z=b.isMeshStandardMaterial?L.environment:null,V=(b.isMeshStandardMaterial?e:t).get(b.envMap||z),N=V&&V.mapping===Co?V.image.height:null,X=g[b.type];b.precision!==null&&(d=s.getMaxPrecision(b.precision),d!==b.precision&&console.warn("THREE.WebGLProgram.getParameters:",b.precision,"not supported, using",d,"instead."));let it=U.morphAttributes.position||U.morphAttributes.normal||U.morphAttributes.color,xt=it!==void 0?it.length:0,bt=0;U.morphAttributes.position!==void 0&&(bt=1),U.morphAttributes.normal!==void 0&&(bt=2),U.morphAttributes.color!==void 0&&(bt=3);let It,Xt,Nt,j;if(X){let he=ri[X];It=he.vertexShader,Xt=he.fragmentShader}else It=b.vertexShader,Xt=b.fragmentShader,c.update(b),Nt=c.getVertexShaderID(b),j=c.getFragmentShaderID(b);let rt=n.getRenderTarget(),q=n.state.buffers.depth.getReversed(),et=D.isInstancedMesh===!0,st=D.isBatchedMesh===!0,dt=!!b.map,vt=!!b.matcap,I=!!V,ot=!!b.aoMap,nt=!!b.lightMap,lt=!!b.bumpMap,Q=!!b.normalMap,_t=!!b.displacementMap,ht=!!b.emissiveMap,Et=!!b.metalnessMap,Zt=!!b.roughnessMap,te=b.anisotropy>0,P=b.clearcoat>0,T=b.dispersion>0,W=b.iridescence>0,tt=b.sheen>0,at=b.transmission>0,Z=te&&!!b.anisotropyMap,Tt=P&&!!b.clearcoatMap,ut=P&&!!b.clearcoatNormalMap,Pt=P&&!!b.clearcoatRoughnessMap,Dt=W&&!!b.iridescenceMap,ft=W&&!!b.iridescenceThicknessMap,Mt=tt&&!!b.sheenColorMap,Ot=tt&&!!b.sheenRoughnessMap,kt=!!b.specularMap,wt=!!b.specularColorMap,qt=!!b.specularIntensityMap,F=at&&!!b.transmissionMap,pt=at&&!!b.thicknessMap,yt=!!b.gradientMap,zt=!!b.alphaMap,mt=b.alphaTest>0,ct=!!b.alphaHash,Ft=!!b.extensions,Yt=Ri;b.toneMapped&&(rt===null||rt.isXRRenderTarget===!0)&&(Yt=n.toneMapping);let _e={shaderID:X,shaderType:b.type,shaderName:b.name,vertexShader:It,fragmentShader:Xt,defines:b.defines,customVertexShaderID:Nt,customFragmentShaderID:j,isRawShaderMaterial:b.isRawShaderMaterial===!0,glslVersion:b.glslVersion,precision:d,batching:st,batchingColor:st&&D._colorsTexture!==null,instancing:et,instancingColor:et&&D.instanceColor!==null,instancingMorph:et&&D.morphTexture!==null,supportsVertexTextures:f,outputColorSpace:rt===null?n.outputColorSpace:rt.isXRRenderTarget===!0?rt.texture.colorSpace:Es,alphaToCoverage:!!b.alphaToCoverage,map:dt,matcap:vt,envMap:I,envMapMode:I&&V.mapping,envMapCubeUVHeight:N,aoMap:ot,lightMap:nt,bumpMap:lt,normalMap:Q,displacementMap:f&&_t,emissiveMap:ht,normalMapObjectSpace:Q&&b.normalMapType===f0,normalMapTangentSpace:Q&&b.normalMapType===u0,metalnessMap:Et,roughnessMap:Zt,anisotropy:te,anisotropyMap:Z,clearcoat:P,clearcoatMap:Tt,clearcoatNormalMap:ut,clearcoatRoughnessMap:Pt,dispersion:T,iridescence:W,iridescenceMap:Dt,iridescenceThicknessMap:ft,sheen:tt,sheenColorMap:Mt,sheenRoughnessMap:Ot,specularMap:kt,specularColorMap:wt,specularIntensityMap:qt,transmission:at,transmissionMap:F,thicknessMap:pt,gradientMap:yt,opaque:b.transparent===!1&&b.blending===Ss&&b.alphaToCoverage===!1,alphaMap:zt,alphaTest:mt,alphaHash:ct,combine:b.combine,mapUv:dt&&x(b.map.channel),aoMapUv:ot&&x(b.aoMap.channel),lightMapUv:nt&&x(b.lightMap.channel),bumpMapUv:lt&&x(b.bumpMap.channel),normalMapUv:Q&&x(b.normalMap.channel),displacementMapUv:_t&&x(b.displacementMap.channel),emissiveMapUv:ht&&x(b.emissiveMap.channel),metalnessMapUv:Et&&x(b.metalnessMap.channel),roughnessMapUv:Zt&&x(b.roughnessMap.channel),anisotropyMapUv:Z&&x(b.anisotropyMap.channel),clearcoatMapUv:Tt&&x(b.clearcoatMap.channel),clearcoatNormalMapUv:ut&&x(b.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:Pt&&x(b.clearcoatRoughnessMap.channel),iridescenceMapUv:Dt&&x(b.iridescenceMap.channel),iridescenceThicknessMapUv:ft&&x(b.iridescenceThicknessMap.channel),sheenColorMapUv:Mt&&x(b.sheenColorMap.channel),sheenRoughnessMapUv:Ot&&x(b.sheenRoughnessMap.channel),specularMapUv:kt&&x(b.specularMap.channel),specularColorMapUv:wt&&x(b.specularColorMap.channel),specularIntensityMapUv:qt&&x(b.specularIntensityMap.channel),transmissionMapUv:F&&x(b.transmissionMap.channel),thicknessMapUv:pt&&x(b.thicknessMap.channel),alphaMapUv:zt&&x(b.alphaMap.channel),vertexTangents:!!U.attributes.tangent&&(Q||te),vertexColors:b.vertexColors,vertexAlphas:b.vertexColors===!0&&!!U.attributes.color&&U.attributes.color.itemSize===4,pointsUvs:D.isPoints===!0&&!!U.attributes.uv&&(dt||zt),fog:!!k,useFog:b.fog===!0,fogExp2:!!k&&k.isFogExp2,flatShading:b.flatShading===!0&&b.wireframe===!1,sizeAttenuation:b.sizeAttenuation===!0,logarithmicDepthBuffer:u,reversedDepthBuffer:q,skinning:D.isSkinnedMesh===!0,morphTargets:U.morphAttributes.position!==void 0,morphNormals:U.morphAttributes.normal!==void 0,morphColors:U.morphAttributes.color!==void 0,morphTargetsCount:xt,morphTextureStride:bt,numDirLights:M.directional.length,numPointLights:M.point.length,numSpotLights:M.spot.length,numSpotLightMaps:M.spotLightMap.length,numRectAreaLights:M.rectArea.length,numHemiLights:M.hemi.length,numDirLightShadows:M.directionalShadowMap.length,numPointLightShadows:M.pointShadowMap.length,numSpotLightShadows:M.spotShadowMap.length,numSpotLightShadowsWithMaps:M.numSpotLightShadowsWithMaps,numLightProbes:M.numLightProbes,numClippingPlanes:o.numPlanes,numClipIntersection:o.numIntersection,dithering:b.dithering,shadowMapEnabled:n.shadowMap.enabled&&A.length>0,shadowMapType:n.shadowMap.type,toneMapping:Yt,decodeVideoTexture:dt&&b.map.isVideoTexture===!0&&re.getTransfer(b.map.colorSpace)===fe,decodeVideoTextureEmissive:ht&&b.emissiveMap.isVideoTexture===!0&&re.getTransfer(b.emissiveMap.colorSpace)===fe,premultipliedAlpha:b.premultipliedAlpha,doubleSided:b.side===an,flipSided:b.side===je,useDepthPacking:b.depthPacking>=0,depthPacking:b.depthPacking||0,index0AttributeName:b.index0AttributeName,extensionClipCullDistance:Ft&&b.extensions.clipCullDistance===!0&&i.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(Ft&&b.extensions.multiDraw===!0||st)&&i.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:i.has("KHR_parallel_shader_compile"),customProgramCacheKey:b.customProgramCacheKey()};return _e.vertexUv1s=l.has(1),_e.vertexUv2s=l.has(2),_e.vertexUv3s=l.has(3),l.clear(),_e}function p(b){let M=[];if(b.shaderID?M.push(b.shaderID):(M.push(b.customVertexShaderID),M.push(b.customFragmentShaderID)),b.defines!==void 0)for(let A in b.defines)M.push(A),M.push(b.defines[A]);return b.isRawShaderMaterial===!1&&(_(M,b),y(M,b),M.push(n.outputColorSpace)),M.push(b.customProgramCacheKey),M.join()}function _(b,M){b.push(M.precision),b.push(M.outputColorSpace),b.push(M.envMapMode),b.push(M.envMapCubeUVHeight),b.push(M.mapUv),b.push(M.alphaMapUv),b.push(M.lightMapUv),b.push(M.aoMapUv),b.push(M.bumpMapUv),b.push(M.normalMapUv),b.push(M.displacementMapUv),b.push(M.emissiveMapUv),b.push(M.metalnessMapUv),b.push(M.roughnessMapUv),b.push(M.anisotropyMapUv),b.push(M.clearcoatMapUv),b.push(M.clearcoatNormalMapUv),b.push(M.clearcoatRoughnessMapUv),b.push(M.iridescenceMapUv),b.push(M.iridescenceThicknessMapUv),b.push(M.sheenColorMapUv),b.push(M.sheenRoughnessMapUv),b.push(M.specularMapUv),b.push(M.specularColorMapUv),b.push(M.specularIntensityMapUv),b.push(M.transmissionMapUv),b.push(M.thicknessMapUv),b.push(M.combine),b.push(M.fogExp2),b.push(M.sizeAttenuation),b.push(M.morphTargetsCount),b.push(M.morphAttributeCount),b.push(M.numDirLights),b.push(M.numPointLights),b.push(M.numSpotLights),b.push(M.numSpotLightMaps),b.push(M.numHemiLights),b.push(M.numRectAreaLights),b.push(M.numDirLightShadows),b.push(M.numPointLightShadows),b.push(M.numSpotLightShadows),b.push(M.numSpotLightShadowsWithMaps),b.push(M.numLightProbes),b.push(M.shadowMapType),b.push(M.toneMapping),b.push(M.numClippingPlanes),b.push(M.numClipIntersection),b.push(M.depthPacking)}function y(b,M){a.disableAll(),M.supportsVertexTextures&&a.enable(0),M.instancing&&a.enable(1),M.instancingColor&&a.enable(2),M.instancingMorph&&a.enable(3),M.matcap&&a.enable(4),M.envMap&&a.enable(5),M.normalMapObjectSpace&&a.enable(6),M.normalMapTangentSpace&&a.enable(7),M.clearcoat&&a.enable(8),M.iridescence&&a.enable(9),M.alphaTest&&a.enable(10),M.vertexColors&&a.enable(11),M.vertexAlphas&&a.enable(12),M.vertexUv1s&&a.enable(13),M.vertexUv2s&&a.enable(14),M.vertexUv3s&&a.enable(15),M.vertexTangents&&a.enable(16),M.anisotropy&&a.enable(17),M.alphaHash&&a.enable(18),M.batching&&a.enable(19),M.dispersion&&a.enable(20),M.batchingColor&&a.enable(21),M.gradientMap&&a.enable(22),b.push(a.mask),a.disableAll(),M.fog&&a.enable(0),M.useFog&&a.enable(1),M.flatShading&&a.enable(2),M.logarithmicDepthBuffer&&a.enable(3),M.reversedDepthBuffer&&a.enable(4),M.skinning&&a.enable(5),M.morphTargets&&a.enable(6),M.morphNormals&&a.enable(7),M.morphColors&&a.enable(8),M.premultipliedAlpha&&a.enable(9),M.shadowMapEnabled&&a.enable(10),M.doubleSided&&a.enable(11),M.flipSided&&a.enable(12),M.useDepthPacking&&a.enable(13),M.dithering&&a.enable(14),M.transmission&&a.enable(15),M.sheen&&a.enable(16),M.opaque&&a.enable(17),M.pointsUvs&&a.enable(18),M.decodeVideoTexture&&a.enable(19),M.decodeVideoTextureEmissive&&a.enable(20),M.alphaToCoverage&&a.enable(21),b.push(a.mask)}function v(b){let M=g[b.type],A;if(M){let L=ri[M];A=w0.clone(L.uniforms)}else A=b.uniforms;return A}function w(b,M){let A;for(let L=0,D=h.length;L<D;L++){let k=h[L];if(k.cacheKey===M){A=k,++A.usedTimes;break}}return A===void 0&&(A=new K2(n,M,b,r),h.push(A)),A}function S(b){if(--b.usedTimes===0){let M=h.indexOf(b);h[M]=h[h.length-1],h.pop(),b.destroy()}}function E(b){c.remove(b)}function R(){c.dispose()}return{getParameters:m,getProgramCacheKey:p,getUniforms:v,acquireProgram:w,releaseProgram:S,releaseShaderCache:E,programs:h,dispose:R}}function t_(){let n=new WeakMap;function t(o){return n.has(o)}function e(o){let a=n.get(o);return a===void 0&&(a={},n.set(o,a)),a}function i(o){n.delete(o)}function s(o,a,c){n.get(o)[a]=c}function r(){n=new WeakMap}return{has:t,get:e,remove:i,update:s,dispose:r}}function e_(n,t){return n.groupOrder!==t.groupOrder?n.groupOrder-t.groupOrder:n.renderOrder!==t.renderOrder?n.renderOrder-t.renderOrder:n.material.id!==t.material.id?n.material.id-t.material.id:n.z!==t.z?n.z-t.z:n.id-t.id}function X0(n,t){return n.groupOrder!==t.groupOrder?n.groupOrder-t.groupOrder:n.renderOrder!==t.renderOrder?n.renderOrder-t.renderOrder:n.z!==t.z?t.z-n.z:n.id-t.id}function q0(){let n=[],t=0,e=[],i=[],s=[];function r(){t=0,e.length=0,i.length=0,s.length=0}function o(u,f,d,g,x,m){let p=n[t];return p===void 0?(p={id:u.id,object:u,geometry:f,material:d,groupOrder:g,renderOrder:u.renderOrder,z:x,group:m},n[t]=p):(p.id=u.id,p.object=u,p.geometry=f,p.material=d,p.groupOrder=g,p.renderOrder=u.renderOrder,p.z=x,p.group=m),t++,p}function a(u,f,d,g,x,m){let p=o(u,f,d,g,x,m);d.transmission>0?i.push(p):d.transparent===!0?s.push(p):e.push(p)}function c(u,f,d,g,x,m){let p=o(u,f,d,g,x,m);d.transmission>0?i.unshift(p):d.transparent===!0?s.unshift(p):e.unshift(p)}function l(u,f){e.length>1&&e.sort(u||e_),i.length>1&&i.sort(f||X0),s.length>1&&s.sort(f||X0)}function h(){for(let u=t,f=n.length;u<f;u++){let d=n[u];if(d.id===null)break;d.id=null,d.object=null,d.geometry=null,d.material=null,d.group=null}}return{opaque:e,transmissive:i,transparent:s,init:r,push:a,unshift:c,finish:h,sort:l}}function n_(){let n=new WeakMap;function t(i,s){let r=n.get(i),o;return r===void 0?(o=new q0,n.set(i,[o])):s>=r.length?(o=new q0,r.push(o)):o=r[s],o}function e(){n=new WeakMap}return{get:t,dispose:e}}function i_(){let n={};return{get:function(t){if(n[t.id]!==void 0)return n[t.id];let e;switch(t.type){case"DirectionalLight":e={direction:new H,color:new Qt};break;case"SpotLight":e={position:new H,direction:new H,color:new Qt,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":e={position:new H,color:new Qt,distance:0,decay:0};break;case"HemisphereLight":e={direction:new H,skyColor:new Qt,groundColor:new Qt};break;case"RectAreaLight":e={color:new Qt,position:new H,halfWidth:new H,halfHeight:new H};break}return n[t.id]=e,e}}}function s_(){let n={};return{get:function(t){if(n[t.id]!==void 0)return n[t.id];let e;switch(t.type){case"DirectionalLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new jt};break;case"SpotLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new jt};break;case"PointLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new jt,shadowCameraNear:1,shadowCameraFar:1e3};break}return n[t.id]=e,e}}}var r_=0;function o_(n,t){return(t.castShadow?2:0)-(n.castShadow?2:0)+(t.map?1:0)-(n.map?1:0)}function a_(n){let t=new i_,e=s_(),i={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let l=0;l<9;l++)i.probe.push(new H);let s=new H,r=new Le,o=new Le;function a(l){let h=0,u=0,f=0;for(let b=0;b<9;b++)i.probe[b].set(0,0,0);let d=0,g=0,x=0,m=0,p=0,_=0,y=0,v=0,w=0,S=0,E=0;l.sort(o_);for(let b=0,M=l.length;b<M;b++){let A=l[b],L=A.color,D=A.intensity,k=A.distance,U=A.shadow&&A.shadow.map?A.shadow.map.texture:null;if(A.isAmbientLight)h+=L.r*D,u+=L.g*D,f+=L.b*D;else if(A.isLightProbe){for(let z=0;z<9;z++)i.probe[z].addScaledVector(A.sh.coefficients[z],D);E++}else if(A.isDirectionalLight){let z=t.get(A);if(z.color.copy(A.color).multiplyScalar(A.intensity),A.castShadow){let V=A.shadow,N=e.get(A);N.shadowIntensity=V.intensity,N.shadowBias=V.bias,N.shadowNormalBias=V.normalBias,N.shadowRadius=V.radius,N.shadowMapSize=V.mapSize,i.directionalShadow[d]=N,i.directionalShadowMap[d]=U,i.directionalShadowMatrix[d]=A.shadow.matrix,_++}i.directional[d]=z,d++}else if(A.isSpotLight){let z=t.get(A);z.position.setFromMatrixPosition(A.matrixWorld),z.color.copy(L).multiplyScalar(D),z.distance=k,z.coneCos=Math.cos(A.angle),z.penumbraCos=Math.cos(A.angle*(1-A.penumbra)),z.decay=A.decay,i.spot[x]=z;let V=A.shadow;if(A.map&&(i.spotLightMap[w]=A.map,w++,V.updateMatrices(A),A.castShadow&&S++),i.spotLightMatrix[x]=V.matrix,A.castShadow){let N=e.get(A);N.shadowIntensity=V.intensity,N.shadowBias=V.bias,N.shadowNormalBias=V.normalBias,N.shadowRadius=V.radius,N.shadowMapSize=V.mapSize,i.spotShadow[x]=N,i.spotShadowMap[x]=U,v++}x++}else if(A.isRectAreaLight){let z=t.get(A);z.color.copy(L).multiplyScalar(D),z.halfWidth.set(A.width*.5,0,0),z.halfHeight.set(0,A.height*.5,0),i.rectArea[m]=z,m++}else if(A.isPointLight){let z=t.get(A);if(z.color.copy(A.color).multiplyScalar(A.intensity),z.distance=A.distance,z.decay=A.decay,A.castShadow){let V=A.shadow,N=e.get(A);N.shadowIntensity=V.intensity,N.shadowBias=V.bias,N.shadowNormalBias=V.normalBias,N.shadowRadius=V.radius,N.shadowMapSize=V.mapSize,N.shadowCameraNear=V.camera.near,N.shadowCameraFar=V.camera.far,i.pointShadow[g]=N,i.pointShadowMap[g]=U,i.pointShadowMatrix[g]=A.shadow.matrix,y++}i.point[g]=z,g++}else if(A.isHemisphereLight){let z=t.get(A);z.skyColor.copy(A.color).multiplyScalar(D),z.groundColor.copy(A.groundColor).multiplyScalar(D),i.hemi[p]=z,p++}}m>0&&(n.has("OES_texture_float_linear")===!0?(i.rectAreaLTC1=St.LTC_FLOAT_1,i.rectAreaLTC2=St.LTC_FLOAT_2):(i.rectAreaLTC1=St.LTC_HALF_1,i.rectAreaLTC2=St.LTC_HALF_2)),i.ambient[0]=h,i.ambient[1]=u,i.ambient[2]=f;let R=i.hash;(R.directionalLength!==d||R.pointLength!==g||R.spotLength!==x||R.rectAreaLength!==m||R.hemiLength!==p||R.numDirectionalShadows!==_||R.numPointShadows!==y||R.numSpotShadows!==v||R.numSpotMaps!==w||R.numLightProbes!==E)&&(i.directional.length=d,i.spot.length=x,i.rectArea.length=m,i.point.length=g,i.hemi.length=p,i.directionalShadow.length=_,i.directionalShadowMap.length=_,i.pointShadow.length=y,i.pointShadowMap.length=y,i.spotShadow.length=v,i.spotShadowMap.length=v,i.directionalShadowMatrix.length=_,i.pointShadowMatrix.length=y,i.spotLightMatrix.length=v+w-S,i.spotLightMap.length=w,i.numSpotLightShadowsWithMaps=S,i.numLightProbes=E,R.directionalLength=d,R.pointLength=g,R.spotLength=x,R.rectAreaLength=m,R.hemiLength=p,R.numDirectionalShadows=_,R.numPointShadows=y,R.numSpotShadows=v,R.numSpotMaps=w,R.numLightProbes=E,i.version=r_++)}function c(l,h){let u=0,f=0,d=0,g=0,x=0,m=h.matrixWorldInverse;for(let p=0,_=l.length;p<_;p++){let y=l[p];if(y.isDirectionalLight){let v=i.directional[u];v.direction.setFromMatrixPosition(y.matrixWorld),s.setFromMatrixPosition(y.target.matrixWorld),v.direction.sub(s),v.direction.transformDirection(m),u++}else if(y.isSpotLight){let v=i.spot[d];v.position.setFromMatrixPosition(y.matrixWorld),v.position.applyMatrix4(m),v.direction.setFromMatrixPosition(y.matrixWorld),s.setFromMatrixPosition(y.target.matrixWorld),v.direction.sub(s),v.direction.transformDirection(m),d++}else if(y.isRectAreaLight){let v=i.rectArea[g];v.position.setFromMatrixPosition(y.matrixWorld),v.position.applyMatrix4(m),o.identity(),r.copy(y.matrixWorld),r.premultiply(m),o.extractRotation(r),v.halfWidth.set(y.width*.5,0,0),v.halfHeight.set(0,y.height*.5,0),v.halfWidth.applyMatrix4(o),v.halfHeight.applyMatrix4(o),g++}else if(y.isPointLight){let v=i.point[f];v.position.setFromMatrixPosition(y.matrixWorld),v.position.applyMatrix4(m),f++}else if(y.isHemisphereLight){let v=i.hemi[x];v.direction.setFromMatrixPosition(y.matrixWorld),v.direction.transformDirection(m),x++}}}return{setup:a,setupView:c,state:i}}function Y0(n){let t=new a_(n),e=[],i=[];function s(h){l.camera=h,e.length=0,i.length=0}function r(h){e.push(h)}function o(h){i.push(h)}function a(){t.setup(e)}function c(h){t.setupView(e,h)}let l={lightsArray:e,shadowsArray:i,camera:null,lights:t,transmissionRenderTarget:{}};return{init:s,state:l,setupLights:a,setupLightsView:c,pushLight:r,pushShadow:o}}function c_(n){let t=new WeakMap;function e(s,r=0){let o=t.get(s),a;return o===void 0?(a=new Y0(n),t.set(s,[a])):r>=o.length?(a=new Y0(n),o.push(a)):a=o[r],a}function i(){t=new WeakMap}return{get:e,dispose:i}}var l_=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,h_=`uniform sampler2D shadow_pass;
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
}`;function u_(n,t,e){let i=new wo,s=new jt,r=new jt,o=new ie,a=new uc({depthPacking:h0}),c=new fc,l={},h=e.maxTextureSize,u={[wi]:je,[je]:wi,[an]:an},f=new ve({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new jt},radius:{value:4}},vertexShader:l_,fragmentShader:h_}),d=f.clone();d.defines.HORIZONTAL_PASS=1;let g=new Ae;g.setAttribute("position",new Te(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let x=new me(g,f),m=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=hu;let p=this.type;this.render=function(S,E,R){if(m.enabled===!1||m.autoUpdate===!1&&m.needsUpdate===!1||S.length===0)return;let b=n.getRenderTarget(),M=n.getActiveCubeFace(),A=n.getActiveMipmapLevel(),L=n.state;L.setBlending(Ci),L.buffers.depth.getReversed()===!0?L.buffers.color.setClear(0,0,0,0):L.buffers.color.setClear(1,1,1,1),L.buffers.depth.setTest(!0),L.setScissorTest(!1);let D=p!==ni&&this.type===ni,k=p===ni&&this.type!==ni;for(let U=0,z=S.length;U<z;U++){let V=S[U],N=V.shadow;if(N===void 0){console.warn("THREE.WebGLShadowMap:",V,"has no shadow.");continue}if(N.autoUpdate===!1&&N.needsUpdate===!1)continue;s.copy(N.mapSize);let X=N.getFrameExtents();if(s.multiply(X),r.copy(N.mapSize),(s.x>h||s.y>h)&&(s.x>h&&(r.x=Math.floor(h/X.x),s.x=r.x*X.x,N.mapSize.x=r.x),s.y>h&&(r.y=Math.floor(h/X.y),s.y=r.y*X.y,N.mapSize.y=r.y)),N.map===null||D===!0||k===!0){let xt=this.type!==ni?{minFilter:on,magFilter:on}:{};N.map!==null&&N.map.dispose(),N.map=new ei(s.x,s.y,xt),N.map.texture.name=V.name+".shadowMap",N.camera.updateProjectionMatrix()}n.setRenderTarget(N.map),n.clear();let it=N.getViewportCount();for(let xt=0;xt<it;xt++){let bt=N.getViewport(xt);o.set(r.x*bt.x,r.y*bt.y,r.x*bt.z,r.y*bt.w),L.viewport(o),N.updateMatrices(V,xt),i=N.getFrustum(),v(E,R,N.camera,V,this.type)}N.isPointLightShadow!==!0&&this.type===ni&&_(N,R),N.needsUpdate=!1}p=this.type,m.needsUpdate=!1,n.setRenderTarget(b,M,A)};function _(S,E){let R=t.update(x);f.defines.VSM_SAMPLES!==S.blurSamples&&(f.defines.VSM_SAMPLES=S.blurSamples,d.defines.VSM_SAMPLES=S.blurSamples,f.needsUpdate=!0,d.needsUpdate=!0),S.mapPass===null&&(S.mapPass=new ei(s.x,s.y)),f.uniforms.shadow_pass.value=S.map.texture,f.uniforms.resolution.value=S.mapSize,f.uniforms.radius.value=S.radius,n.setRenderTarget(S.mapPass),n.clear(),n.renderBufferDirect(E,null,R,f,x,null),d.uniforms.shadow_pass.value=S.mapPass.texture,d.uniforms.resolution.value=S.mapSize,d.uniforms.radius.value=S.radius,n.setRenderTarget(S.map),n.clear(),n.renderBufferDirect(E,null,R,d,x,null)}function y(S,E,R,b){let M=null,A=R.isPointLight===!0?S.customDistanceMaterial:S.customDepthMaterial;if(A!==void 0)M=A;else if(M=R.isPointLight===!0?c:a,n.localClippingEnabled&&E.clipShadows===!0&&Array.isArray(E.clippingPlanes)&&E.clippingPlanes.length!==0||E.displacementMap&&E.displacementScale!==0||E.alphaMap&&E.alphaTest>0||E.map&&E.alphaTest>0||E.alphaToCoverage===!0){let L=M.uuid,D=E.uuid,k=l[L];k===void 0&&(k={},l[L]=k);let U=k[D];U===void 0&&(U=M.clone(),k[D]=U,E.addEventListener("dispose",w)),M=U}if(M.visible=E.visible,M.wireframe=E.wireframe,b===ni?M.side=E.shadowSide!==null?E.shadowSide:E.side:M.side=E.shadowSide!==null?E.shadowSide:u[E.side],M.alphaMap=E.alphaMap,M.alphaTest=E.alphaToCoverage===!0?.5:E.alphaTest,M.map=E.map,M.clipShadows=E.clipShadows,M.clippingPlanes=E.clippingPlanes,M.clipIntersection=E.clipIntersection,M.displacementMap=E.displacementMap,M.displacementScale=E.displacementScale,M.displacementBias=E.displacementBias,M.wireframeLinewidth=E.wireframeLinewidth,M.linewidth=E.linewidth,R.isPointLight===!0&&M.isMeshDistanceMaterial===!0){let L=n.properties.get(M);L.light=R}return M}function v(S,E,R,b,M){if(S.visible===!1)return;if(S.layers.test(E.layers)&&(S.isMesh||S.isLine||S.isPoints)&&(S.castShadow||S.receiveShadow&&M===ni)&&(!S.frustumCulled||i.intersectsObject(S))){S.modelViewMatrix.multiplyMatrices(R.matrixWorldInverse,S.matrixWorld);let D=t.update(S),k=S.material;if(Array.isArray(k)){let U=D.groups;for(let z=0,V=U.length;z<V;z++){let N=U[z],X=k[N.materialIndex];if(X&&X.visible){let it=y(S,X,b,M);S.onBeforeShadow(n,S,E,R,D,it,N),n.renderBufferDirect(R,null,D,it,S,N),S.onAfterShadow(n,S,E,R,D,it,N)}}}else if(k.visible){let U=y(S,k,b,M);S.onBeforeShadow(n,S,E,R,D,U,null),n.renderBufferDirect(R,null,D,U,S,null),S.onAfterShadow(n,S,E,R,D,U,null)}}let L=S.children;for(let D=0,k=L.length;D<k;D++)v(L[D],E,R,b,M)}function w(S){S.target.removeEventListener("dispose",w);for(let R in l){let b=l[R],M=S.target.uuid;M in b&&(b[M].dispose(),delete b[M])}}}var f_={[Sc]:Tc,[Ec]:Rc,[Ac]:Ic,[Ts]:Cc,[Tc]:Sc,[Rc]:Ec,[Ic]:Ac,[Cc]:Ts};function d_(n,t){function e(){let F=!1,pt=new ie,yt=null,zt=new ie(0,0,0,0);return{setMask:function(mt){yt!==mt&&!F&&(n.colorMask(mt,mt,mt,mt),yt=mt)},setLocked:function(mt){F=mt},setClear:function(mt,ct,Ft,Yt,_e){_e===!0&&(mt*=Yt,ct*=Yt,Ft*=Yt),pt.set(mt,ct,Ft,Yt),zt.equals(pt)===!1&&(n.clearColor(mt,ct,Ft,Yt),zt.copy(pt))},reset:function(){F=!1,yt=null,zt.set(-1,0,0,0)}}}function i(){let F=!1,pt=!1,yt=null,zt=null,mt=null;return{setReversed:function(ct){if(pt!==ct){let Ft=t.get("EXT_clip_control");ct?Ft.clipControlEXT(Ft.LOWER_LEFT_EXT,Ft.ZERO_TO_ONE_EXT):Ft.clipControlEXT(Ft.LOWER_LEFT_EXT,Ft.NEGATIVE_ONE_TO_ONE_EXT),pt=ct;let Yt=mt;mt=null,this.setClear(Yt)}},getReversed:function(){return pt},setTest:function(ct){ct?rt(n.DEPTH_TEST):q(n.DEPTH_TEST)},setMask:function(ct){yt!==ct&&!F&&(n.depthMask(ct),yt=ct)},setFunc:function(ct){if(pt&&(ct=f_[ct]),zt!==ct){switch(ct){case Sc:n.depthFunc(n.NEVER);break;case Tc:n.depthFunc(n.ALWAYS);break;case Ec:n.depthFunc(n.LESS);break;case Ts:n.depthFunc(n.LEQUAL);break;case Ac:n.depthFunc(n.EQUAL);break;case Cc:n.depthFunc(n.GEQUAL);break;case Rc:n.depthFunc(n.GREATER);break;case Ic:n.depthFunc(n.NOTEQUAL);break;default:n.depthFunc(n.LEQUAL)}zt=ct}},setLocked:function(ct){F=ct},setClear:function(ct){mt!==ct&&(pt&&(ct=1-ct),n.clearDepth(ct),mt=ct)},reset:function(){F=!1,yt=null,zt=null,mt=null,pt=!1}}}function s(){let F=!1,pt=null,yt=null,zt=null,mt=null,ct=null,Ft=null,Yt=null,_e=null;return{setTest:function(he){F||(he?rt(n.STENCIL_TEST):q(n.STENCIL_TEST))},setMask:function(he){pt!==he&&!F&&(n.stencilMask(he),pt=he)},setFunc:function(he,li,Jn){(yt!==he||zt!==li||mt!==Jn)&&(n.stencilFunc(he,li,Jn),yt=he,zt=li,mt=Jn)},setOp:function(he,li,Jn){(ct!==he||Ft!==li||Yt!==Jn)&&(n.stencilOp(he,li,Jn),ct=he,Ft=li,Yt=Jn)},setLocked:function(he){F=he},setClear:function(he){_e!==he&&(n.clearStencil(he),_e=he)},reset:function(){F=!1,pt=null,yt=null,zt=null,mt=null,ct=null,Ft=null,Yt=null,_e=null}}}let r=new e,o=new i,a=new s,c=new WeakMap,l=new WeakMap,h={},u={},f=new WeakMap,d=[],g=null,x=!1,m=null,p=null,_=null,y=null,v=null,w=null,S=null,E=new Qt(0,0,0),R=0,b=!1,M=null,A=null,L=null,D=null,k=null,U=n.getParameter(n.MAX_COMBINED_TEXTURE_IMAGE_UNITS),z=!1,V=0,N=n.getParameter(n.VERSION);N.indexOf("WebGL")!==-1?(V=parseFloat(/^WebGL (\d)/.exec(N)[1]),z=V>=1):N.indexOf("OpenGL ES")!==-1&&(V=parseFloat(/^OpenGL ES (\d)/.exec(N)[1]),z=V>=2);let X=null,it={},xt=n.getParameter(n.SCISSOR_BOX),bt=n.getParameter(n.VIEWPORT),It=new ie().fromArray(xt),Xt=new ie().fromArray(bt);function Nt(F,pt,yt,zt){let mt=new Uint8Array(4),ct=n.createTexture();n.bindTexture(F,ct),n.texParameteri(F,n.TEXTURE_MIN_FILTER,n.NEAREST),n.texParameteri(F,n.TEXTURE_MAG_FILTER,n.NEAREST);for(let Ft=0;Ft<yt;Ft++)F===n.TEXTURE_3D||F===n.TEXTURE_2D_ARRAY?n.texImage3D(pt,0,n.RGBA,1,1,zt,0,n.RGBA,n.UNSIGNED_BYTE,mt):n.texImage2D(pt+Ft,0,n.RGBA,1,1,0,n.RGBA,n.UNSIGNED_BYTE,mt);return ct}let j={};j[n.TEXTURE_2D]=Nt(n.TEXTURE_2D,n.TEXTURE_2D,1),j[n.TEXTURE_CUBE_MAP]=Nt(n.TEXTURE_CUBE_MAP,n.TEXTURE_CUBE_MAP_POSITIVE_X,6),j[n.TEXTURE_2D_ARRAY]=Nt(n.TEXTURE_2D_ARRAY,n.TEXTURE_2D_ARRAY,1,1),j[n.TEXTURE_3D]=Nt(n.TEXTURE_3D,n.TEXTURE_3D,1,1),r.setClear(0,0,0,1),o.setClear(1),a.setClear(0),rt(n.DEPTH_TEST),o.setFunc(Ts),lt(!1),Q(lu),rt(n.CULL_FACE),ot(Ci);function rt(F){h[F]!==!0&&(n.enable(F),h[F]=!0)}function q(F){h[F]!==!1&&(n.disable(F),h[F]=!1)}function et(F,pt){return u[F]!==pt?(n.bindFramebuffer(F,pt),u[F]=pt,F===n.DRAW_FRAMEBUFFER&&(u[n.FRAMEBUFFER]=pt),F===n.FRAMEBUFFER&&(u[n.DRAW_FRAMEBUFFER]=pt),!0):!1}function st(F,pt){let yt=d,zt=!1;if(F){yt=f.get(pt),yt===void 0&&(yt=[],f.set(pt,yt));let mt=F.textures;if(yt.length!==mt.length||yt[0]!==n.COLOR_ATTACHMENT0){for(let ct=0,Ft=mt.length;ct<Ft;ct++)yt[ct]=n.COLOR_ATTACHMENT0+ct;yt.length=mt.length,zt=!0}}else yt[0]!==n.BACK&&(yt[0]=n.BACK,zt=!0);zt&&n.drawBuffers(yt)}function dt(F){return g!==F?(n.useProgram(F),g=F,!0):!1}let vt={[Ki]:n.FUNC_ADD,[Up]:n.FUNC_SUBTRACT,[Fp]:n.FUNC_REVERSE_SUBTRACT};vt[Np]=n.MIN,vt[Op]=n.MAX;let I={[Bp]:n.ZERO,[Vp]:n.ONE,[Hp]:n.SRC_COLOR,[ja]:n.SRC_ALPHA,[Zp]:n.SRC_ALPHA_SATURATE,[qp]:n.DST_COLOR,[Wp]:n.DST_ALPHA,[Gp]:n.ONE_MINUS_SRC_COLOR,[Qa]:n.ONE_MINUS_SRC_ALPHA,[Yp]:n.ONE_MINUS_DST_COLOR,[Xp]:n.ONE_MINUS_DST_ALPHA,[Jp]:n.CONSTANT_COLOR,[$p]:n.ONE_MINUS_CONSTANT_COLOR,[Kp]:n.CONSTANT_ALPHA,[jp]:n.ONE_MINUS_CONSTANT_ALPHA};function ot(F,pt,yt,zt,mt,ct,Ft,Yt,_e,he){if(F===Ci){x===!0&&(q(n.BLEND),x=!1);return}if(x===!1&&(rt(n.BLEND),x=!0),F!==zp){if(F!==m||he!==b){if((p!==Ki||v!==Ki)&&(n.blendEquation(n.FUNC_ADD),p=Ki,v=Ki),he)switch(F){case Ss:n.blendFuncSeparate(n.ONE,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA);break;case uu:n.blendFunc(n.ONE,n.ONE);break;case fu:n.blendFuncSeparate(n.ZERO,n.ONE_MINUS_SRC_COLOR,n.ZERO,n.ONE);break;case du:n.blendFuncSeparate(n.DST_COLOR,n.ONE_MINUS_SRC_ALPHA,n.ZERO,n.ONE);break;default:console.error("THREE.WebGLState: Invalid blending: ",F);break}else switch(F){case Ss:n.blendFuncSeparate(n.SRC_ALPHA,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA);break;case uu:n.blendFuncSeparate(n.SRC_ALPHA,n.ONE,n.ONE,n.ONE);break;case fu:console.error("THREE.WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case du:console.error("THREE.WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:console.error("THREE.WebGLState: Invalid blending: ",F);break}_=null,y=null,w=null,S=null,E.set(0,0,0),R=0,m=F,b=he}return}mt=mt||pt,ct=ct||yt,Ft=Ft||zt,(pt!==p||mt!==v)&&(n.blendEquationSeparate(vt[pt],vt[mt]),p=pt,v=mt),(yt!==_||zt!==y||ct!==w||Ft!==S)&&(n.blendFuncSeparate(I[yt],I[zt],I[ct],I[Ft]),_=yt,y=zt,w=ct,S=Ft),(Yt.equals(E)===!1||_e!==R)&&(n.blendColor(Yt.r,Yt.g,Yt.b,_e),E.copy(Yt),R=_e),m=F,b=!1}function nt(F,pt){F.side===an?q(n.CULL_FACE):rt(n.CULL_FACE);let yt=F.side===je;pt&&(yt=!yt),lt(yt),F.blending===Ss&&F.transparent===!1?ot(Ci):ot(F.blending,F.blendEquation,F.blendSrc,F.blendDst,F.blendEquationAlpha,F.blendSrcAlpha,F.blendDstAlpha,F.blendColor,F.blendAlpha,F.premultipliedAlpha),o.setFunc(F.depthFunc),o.setTest(F.depthTest),o.setMask(F.depthWrite),r.setMask(F.colorWrite);let zt=F.stencilWrite;a.setTest(zt),zt&&(a.setMask(F.stencilWriteMask),a.setFunc(F.stencilFunc,F.stencilRef,F.stencilFuncMask),a.setOp(F.stencilFail,F.stencilZFail,F.stencilZPass)),ht(F.polygonOffset,F.polygonOffsetFactor,F.polygonOffsetUnits),F.alphaToCoverage===!0?rt(n.SAMPLE_ALPHA_TO_COVERAGE):q(n.SAMPLE_ALPHA_TO_COVERAGE)}function lt(F){M!==F&&(F?n.frontFace(n.CW):n.frontFace(n.CCW),M=F)}function Q(F){F!==Lp?(rt(n.CULL_FACE),F!==A&&(F===lu?n.cullFace(n.BACK):F===Dp?n.cullFace(n.FRONT):n.cullFace(n.FRONT_AND_BACK))):q(n.CULL_FACE),A=F}function _t(F){F!==L&&(z&&n.lineWidth(F),L=F)}function ht(F,pt,yt){F?(rt(n.POLYGON_OFFSET_FILL),(D!==pt||k!==yt)&&(n.polygonOffset(pt,yt),D=pt,k=yt)):q(n.POLYGON_OFFSET_FILL)}function Et(F){F?rt(n.SCISSOR_TEST):q(n.SCISSOR_TEST)}function Zt(F){F===void 0&&(F=n.TEXTURE0+U-1),X!==F&&(n.activeTexture(F),X=F)}function te(F,pt,yt){yt===void 0&&(X===null?yt=n.TEXTURE0+U-1:yt=X);let zt=it[yt];zt===void 0&&(zt={type:void 0,texture:void 0},it[yt]=zt),(zt.type!==F||zt.texture!==pt)&&(X!==yt&&(n.activeTexture(yt),X=yt),n.bindTexture(F,pt||j[F]),zt.type=F,zt.texture=pt)}function P(){let F=it[X];F!==void 0&&F.type!==void 0&&(n.bindTexture(F.type,null),F.type=void 0,F.texture=void 0)}function T(){try{n.compressedTexImage2D(...arguments)}catch(F){console.error("THREE.WebGLState:",F)}}function W(){try{n.compressedTexImage3D(...arguments)}catch(F){console.error("THREE.WebGLState:",F)}}function tt(){try{n.texSubImage2D(...arguments)}catch(F){console.error("THREE.WebGLState:",F)}}function at(){try{n.texSubImage3D(...arguments)}catch(F){console.error("THREE.WebGLState:",F)}}function Z(){try{n.compressedTexSubImage2D(...arguments)}catch(F){console.error("THREE.WebGLState:",F)}}function Tt(){try{n.compressedTexSubImage3D(...arguments)}catch(F){console.error("THREE.WebGLState:",F)}}function ut(){try{n.texStorage2D(...arguments)}catch(F){console.error("THREE.WebGLState:",F)}}function Pt(){try{n.texStorage3D(...arguments)}catch(F){console.error("THREE.WebGLState:",F)}}function Dt(){try{n.texImage2D(...arguments)}catch(F){console.error("THREE.WebGLState:",F)}}function ft(){try{n.texImage3D(...arguments)}catch(F){console.error("THREE.WebGLState:",F)}}function Mt(F){It.equals(F)===!1&&(n.scissor(F.x,F.y,F.z,F.w),It.copy(F))}function Ot(F){Xt.equals(F)===!1&&(n.viewport(F.x,F.y,F.z,F.w),Xt.copy(F))}function kt(F,pt){let yt=l.get(pt);yt===void 0&&(yt=new WeakMap,l.set(pt,yt));let zt=yt.get(F);zt===void 0&&(zt=n.getUniformBlockIndex(pt,F.name),yt.set(F,zt))}function wt(F,pt){let zt=l.get(pt).get(F);c.get(pt)!==zt&&(n.uniformBlockBinding(pt,zt,F.__bindingPointIndex),c.set(pt,zt))}function qt(){n.disable(n.BLEND),n.disable(n.CULL_FACE),n.disable(n.DEPTH_TEST),n.disable(n.POLYGON_OFFSET_FILL),n.disable(n.SCISSOR_TEST),n.disable(n.STENCIL_TEST),n.disable(n.SAMPLE_ALPHA_TO_COVERAGE),n.blendEquation(n.FUNC_ADD),n.blendFunc(n.ONE,n.ZERO),n.blendFuncSeparate(n.ONE,n.ZERO,n.ONE,n.ZERO),n.blendColor(0,0,0,0),n.colorMask(!0,!0,!0,!0),n.clearColor(0,0,0,0),n.depthMask(!0),n.depthFunc(n.LESS),o.setReversed(!1),n.clearDepth(1),n.stencilMask(4294967295),n.stencilFunc(n.ALWAYS,0,4294967295),n.stencilOp(n.KEEP,n.KEEP,n.KEEP),n.clearStencil(0),n.cullFace(n.BACK),n.frontFace(n.CCW),n.polygonOffset(0,0),n.activeTexture(n.TEXTURE0),n.bindFramebuffer(n.FRAMEBUFFER,null),n.bindFramebuffer(n.DRAW_FRAMEBUFFER,null),n.bindFramebuffer(n.READ_FRAMEBUFFER,null),n.useProgram(null),n.lineWidth(1),n.scissor(0,0,n.canvas.width,n.canvas.height),n.viewport(0,0,n.canvas.width,n.canvas.height),h={},X=null,it={},u={},f=new WeakMap,d=[],g=null,x=!1,m=null,p=null,_=null,y=null,v=null,w=null,S=null,E=new Qt(0,0,0),R=0,b=!1,M=null,A=null,L=null,D=null,k=null,It.set(0,0,n.canvas.width,n.canvas.height),Xt.set(0,0,n.canvas.width,n.canvas.height),r.reset(),o.reset(),a.reset()}return{buffers:{color:r,depth:o,stencil:a},enable:rt,disable:q,bindFramebuffer:et,drawBuffers:st,useProgram:dt,setBlending:ot,setMaterial:nt,setFlipSided:lt,setCullFace:Q,setLineWidth:_t,setPolygonOffset:ht,setScissorTest:Et,activeTexture:Zt,bindTexture:te,unbindTexture:P,compressedTexImage2D:T,compressedTexImage3D:W,texImage2D:Dt,texImage3D:ft,updateUBOMapping:kt,uniformBlockBinding:wt,texStorage2D:ut,texStorage3D:Pt,texSubImage2D:tt,texSubImage3D:at,compressedTexSubImage2D:Z,compressedTexSubImage3D:Tt,scissor:Mt,viewport:Ot,reset:qt}}function p_(n,t,e,i,s,r,o){let a=t.has("WEBGL_multisampled_render_to_texture")?t.get("WEBGL_multisampled_render_to_texture"):null,c=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),l=new jt,h=new WeakMap,u,f=new WeakMap,d=!1;try{d=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function g(P,T){return d?new OffscreenCanvas(P,T):ho("canvas")}function x(P,T,W){let tt=1,at=te(P);if((at.width>W||at.height>W)&&(tt=W/Math.max(at.width,at.height)),tt<1)if(typeof HTMLImageElement<"u"&&P instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&P instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&P instanceof ImageBitmap||typeof VideoFrame<"u"&&P instanceof VideoFrame){let Z=Math.floor(tt*at.width),Tt=Math.floor(tt*at.height);u===void 0&&(u=g(Z,Tt));let ut=T?g(Z,Tt):u;return ut.width=Z,ut.height=Tt,ut.getContext("2d").drawImage(P,0,0,Z,Tt),console.warn("THREE.WebGLRenderer: Texture has been resized from ("+at.width+"x"+at.height+") to ("+Z+"x"+Tt+")."),ut}else return"data"in P&&console.warn("THREE.WebGLRenderer: Image in DataTexture is too big ("+at.width+"x"+at.height+")."),P;return P}function m(P){return P.generateMipmaps}function p(P){n.generateMipmap(P)}function _(P){return P.isWebGLCubeRenderTarget?n.TEXTURE_CUBE_MAP:P.isWebGL3DRenderTarget?n.TEXTURE_3D:P.isWebGLArrayRenderTarget||P.isCompressedArrayTexture?n.TEXTURE_2D_ARRAY:n.TEXTURE_2D}function y(P,T,W,tt,at=!1){if(P!==null){if(n[P]!==void 0)return n[P];console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '"+P+"'")}let Z=T;if(T===n.RED&&(W===n.FLOAT&&(Z=n.R32F),W===n.HALF_FLOAT&&(Z=n.R16F),W===n.UNSIGNED_BYTE&&(Z=n.R8)),T===n.RED_INTEGER&&(W===n.UNSIGNED_BYTE&&(Z=n.R8UI),W===n.UNSIGNED_SHORT&&(Z=n.R16UI),W===n.UNSIGNED_INT&&(Z=n.R32UI),W===n.BYTE&&(Z=n.R8I),W===n.SHORT&&(Z=n.R16I),W===n.INT&&(Z=n.R32I)),T===n.RG&&(W===n.FLOAT&&(Z=n.RG32F),W===n.HALF_FLOAT&&(Z=n.RG16F),W===n.UNSIGNED_BYTE&&(Z=n.RG8)),T===n.RG_INTEGER&&(W===n.UNSIGNED_BYTE&&(Z=n.RG8UI),W===n.UNSIGNED_SHORT&&(Z=n.RG16UI),W===n.UNSIGNED_INT&&(Z=n.RG32UI),W===n.BYTE&&(Z=n.RG8I),W===n.SHORT&&(Z=n.RG16I),W===n.INT&&(Z=n.RG32I)),T===n.RGB_INTEGER&&(W===n.UNSIGNED_BYTE&&(Z=n.RGB8UI),W===n.UNSIGNED_SHORT&&(Z=n.RGB16UI),W===n.UNSIGNED_INT&&(Z=n.RGB32UI),W===n.BYTE&&(Z=n.RGB8I),W===n.SHORT&&(Z=n.RGB16I),W===n.INT&&(Z=n.RGB32I)),T===n.RGBA_INTEGER&&(W===n.UNSIGNED_BYTE&&(Z=n.RGBA8UI),W===n.UNSIGNED_SHORT&&(Z=n.RGBA16UI),W===n.UNSIGNED_INT&&(Z=n.RGBA32UI),W===n.BYTE&&(Z=n.RGBA8I),W===n.SHORT&&(Z=n.RGBA16I),W===n.INT&&(Z=n.RGBA32I)),T===n.RGB&&(W===n.UNSIGNED_INT_5_9_9_9_REV&&(Z=n.RGB9_E5),W===n.UNSIGNED_INT_10F_11F_11F_REV&&(Z=n.R11F_G11F_B10F)),T===n.RGBA){let Tt=at?co:re.getTransfer(tt);W===n.FLOAT&&(Z=n.RGBA32F),W===n.HALF_FLOAT&&(Z=n.RGBA16F),W===n.UNSIGNED_BYTE&&(Z=Tt===fe?n.SRGB8_ALPHA8:n.RGBA8),W===n.UNSIGNED_SHORT_4_4_4_4&&(Z=n.RGBA4),W===n.UNSIGNED_SHORT_5_5_5_1&&(Z=n.RGB5_A1)}return(Z===n.R16F||Z===n.R32F||Z===n.RG16F||Z===n.RG32F||Z===n.RGBA16F||Z===n.RGBA32F)&&t.get("EXT_color_buffer_float"),Z}function v(P,T){let W;return P?T===null||T===es||T===Ar?W=n.DEPTH24_STENCIL8:T===si?W=n.DEPTH32F_STENCIL8:T===Tr&&(W=n.DEPTH24_STENCIL8,console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):T===null||T===es||T===Ar?W=n.DEPTH_COMPONENT24:T===si?W=n.DEPTH_COMPONENT32F:T===Tr&&(W=n.DEPTH_COMPONENT16),W}function w(P,T){return m(P)===!0||P.isFramebufferTexture&&P.minFilter!==on&&P.minFilter!==Ke?Math.log2(Math.max(T.width,T.height))+1:P.mipmaps!==void 0&&P.mipmaps.length>0?P.mipmaps.length:P.isCompressedTexture&&Array.isArray(P.image)?T.mipmaps.length:1}function S(P){let T=P.target;T.removeEventListener("dispose",S),R(T),T.isVideoTexture&&h.delete(T)}function E(P){let T=P.target;T.removeEventListener("dispose",E),M(T)}function R(P){let T=i.get(P);if(T.__webglInit===void 0)return;let W=P.source,tt=f.get(W);if(tt){let at=tt[T.__cacheKey];at.usedTimes--,at.usedTimes===0&&b(P),Object.keys(tt).length===0&&f.delete(W)}i.remove(P)}function b(P){let T=i.get(P);n.deleteTexture(T.__webglTexture);let W=P.source,tt=f.get(W);delete tt[T.__cacheKey],o.memory.textures--}function M(P){let T=i.get(P);if(P.depthTexture&&(P.depthTexture.dispose(),i.remove(P.depthTexture)),P.isWebGLCubeRenderTarget)for(let tt=0;tt<6;tt++){if(Array.isArray(T.__webglFramebuffer[tt]))for(let at=0;at<T.__webglFramebuffer[tt].length;at++)n.deleteFramebuffer(T.__webglFramebuffer[tt][at]);else n.deleteFramebuffer(T.__webglFramebuffer[tt]);T.__webglDepthbuffer&&n.deleteRenderbuffer(T.__webglDepthbuffer[tt])}else{if(Array.isArray(T.__webglFramebuffer))for(let tt=0;tt<T.__webglFramebuffer.length;tt++)n.deleteFramebuffer(T.__webglFramebuffer[tt]);else n.deleteFramebuffer(T.__webglFramebuffer);if(T.__webglDepthbuffer&&n.deleteRenderbuffer(T.__webglDepthbuffer),T.__webglMultisampledFramebuffer&&n.deleteFramebuffer(T.__webglMultisampledFramebuffer),T.__webglColorRenderbuffer)for(let tt=0;tt<T.__webglColorRenderbuffer.length;tt++)T.__webglColorRenderbuffer[tt]&&n.deleteRenderbuffer(T.__webglColorRenderbuffer[tt]);T.__webglDepthRenderbuffer&&n.deleteRenderbuffer(T.__webglDepthRenderbuffer)}let W=P.textures;for(let tt=0,at=W.length;tt<at;tt++){let Z=i.get(W[tt]);Z.__webglTexture&&(n.deleteTexture(Z.__webglTexture),o.memory.textures--),i.remove(W[tt])}i.remove(P)}let A=0;function L(){A=0}function D(){let P=A;return P>=s.maxTextures&&console.warn("THREE.WebGLTextures: Trying to use "+P+" texture units while this GPU supports only "+s.maxTextures),A+=1,P}function k(P){let T=[];return T.push(P.wrapS),T.push(P.wrapT),T.push(P.wrapR||0),T.push(P.magFilter),T.push(P.minFilter),T.push(P.anisotropy),T.push(P.internalFormat),T.push(P.format),T.push(P.type),T.push(P.generateMipmaps),T.push(P.premultiplyAlpha),T.push(P.flipY),T.push(P.unpackAlignment),T.push(P.colorSpace),T.join()}function U(P,T){let W=i.get(P);if(P.isVideoTexture&&Et(P),P.isRenderTargetTexture===!1&&P.isExternalTexture!==!0&&P.version>0&&W.__version!==P.version){let tt=P.image;if(tt===null)console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");else if(tt.complete===!1)console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");else{j(W,P,T);return}}else P.isExternalTexture&&(W.__webglTexture=P.sourceTexture?P.sourceTexture:null);e.bindTexture(n.TEXTURE_2D,W.__webglTexture,n.TEXTURE0+T)}function z(P,T){let W=i.get(P);if(P.isRenderTargetTexture===!1&&P.version>0&&W.__version!==P.version){j(W,P,T);return}e.bindTexture(n.TEXTURE_2D_ARRAY,W.__webglTexture,n.TEXTURE0+T)}function V(P,T){let W=i.get(P);if(P.isRenderTargetTexture===!1&&P.version>0&&W.__version!==P.version){j(W,P,T);return}e.bindTexture(n.TEXTURE_3D,W.__webglTexture,n.TEXTURE0+T)}function N(P,T){let W=i.get(P);if(P.version>0&&W.__version!==P.version){rt(W,P,T);return}e.bindTexture(n.TEXTURE_CUBE_MAP,W.__webglTexture,n.TEXTURE0+T)}let X={[vr]:n.REPEAT,[Ji]:n.CLAMP_TO_EDGE,[tc]:n.MIRRORED_REPEAT},it={[on]:n.NEAREST,[c0]:n.NEAREST_MIPMAP_NEAREST,[Ro]:n.NEAREST_MIPMAP_LINEAR,[Ke]:n.LINEAR,[Dc]:n.LINEAR_MIPMAP_NEAREST,[ii]:n.LINEAR_MIPMAP_LINEAR},xt={[d0]:n.NEVER,[y0]:n.ALWAYS,[p0]:n.LESS,[Tu]:n.LEQUAL,[m0]:n.EQUAL,[v0]:n.GEQUAL,[g0]:n.GREATER,[x0]:n.NOTEQUAL};function bt(P,T){if(T.type===si&&t.has("OES_texture_float_linear")===!1&&(T.magFilter===Ke||T.magFilter===Dc||T.magFilter===Ro||T.magFilter===ii||T.minFilter===Ke||T.minFilter===Dc||T.minFilter===Ro||T.minFilter===ii)&&console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),n.texParameteri(P,n.TEXTURE_WRAP_S,X[T.wrapS]),n.texParameteri(P,n.TEXTURE_WRAP_T,X[T.wrapT]),(P===n.TEXTURE_3D||P===n.TEXTURE_2D_ARRAY)&&n.texParameteri(P,n.TEXTURE_WRAP_R,X[T.wrapR]),n.texParameteri(P,n.TEXTURE_MAG_FILTER,it[T.magFilter]),n.texParameteri(P,n.TEXTURE_MIN_FILTER,it[T.minFilter]),T.compareFunction&&(n.texParameteri(P,n.TEXTURE_COMPARE_MODE,n.COMPARE_REF_TO_TEXTURE),n.texParameteri(P,n.TEXTURE_COMPARE_FUNC,xt[T.compareFunction])),t.has("EXT_texture_filter_anisotropic")===!0){if(T.magFilter===on||T.minFilter!==Ro&&T.minFilter!==ii||T.type===si&&t.has("OES_texture_float_linear")===!1)return;if(T.anisotropy>1||i.get(T).__currentAnisotropy){let W=t.get("EXT_texture_filter_anisotropic");n.texParameterf(P,W.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(T.anisotropy,s.getMaxAnisotropy())),i.get(T).__currentAnisotropy=T.anisotropy}}}function It(P,T){let W=!1;P.__webglInit===void 0&&(P.__webglInit=!0,T.addEventListener("dispose",S));let tt=T.source,at=f.get(tt);at===void 0&&(at={},f.set(tt,at));let Z=k(T);if(Z!==P.__cacheKey){at[Z]===void 0&&(at[Z]={texture:n.createTexture(),usedTimes:0},o.memory.textures++,W=!0),at[Z].usedTimes++;let Tt=at[P.__cacheKey];Tt!==void 0&&(at[P.__cacheKey].usedTimes--,Tt.usedTimes===0&&b(T)),P.__cacheKey=Z,P.__webglTexture=at[Z].texture}return W}function Xt(P,T,W){return Math.floor(Math.floor(P/W)/T)}function Nt(P,T,W,tt){let Z=P.updateRanges;if(Z.length===0)e.texSubImage2D(n.TEXTURE_2D,0,0,0,T.width,T.height,W,tt,T.data);else{Z.sort((ft,Mt)=>ft.start-Mt.start);let Tt=0;for(let ft=1;ft<Z.length;ft++){let Mt=Z[Tt],Ot=Z[ft],kt=Mt.start+Mt.count,wt=Xt(Ot.start,T.width,4),qt=Xt(Mt.start,T.width,4);Ot.start<=kt+1&&wt===qt&&Xt(Ot.start+Ot.count-1,T.width,4)===wt?Mt.count=Math.max(Mt.count,Ot.start+Ot.count-Mt.start):(++Tt,Z[Tt]=Ot)}Z.length=Tt+1;let ut=n.getParameter(n.UNPACK_ROW_LENGTH),Pt=n.getParameter(n.UNPACK_SKIP_PIXELS),Dt=n.getParameter(n.UNPACK_SKIP_ROWS);n.pixelStorei(n.UNPACK_ROW_LENGTH,T.width);for(let ft=0,Mt=Z.length;ft<Mt;ft++){let Ot=Z[ft],kt=Math.floor(Ot.start/4),wt=Math.ceil(Ot.count/4),qt=kt%T.width,F=Math.floor(kt/T.width),pt=wt,yt=1;n.pixelStorei(n.UNPACK_SKIP_PIXELS,qt),n.pixelStorei(n.UNPACK_SKIP_ROWS,F),e.texSubImage2D(n.TEXTURE_2D,0,qt,F,pt,yt,W,tt,T.data)}P.clearUpdateRanges(),n.pixelStorei(n.UNPACK_ROW_LENGTH,ut),n.pixelStorei(n.UNPACK_SKIP_PIXELS,Pt),n.pixelStorei(n.UNPACK_SKIP_ROWS,Dt)}}function j(P,T,W){let tt=n.TEXTURE_2D;(T.isDataArrayTexture||T.isCompressedArrayTexture)&&(tt=n.TEXTURE_2D_ARRAY),T.isData3DTexture&&(tt=n.TEXTURE_3D);let at=It(P,T),Z=T.source;e.bindTexture(tt,P.__webglTexture,n.TEXTURE0+W);let Tt=i.get(Z);if(Z.version!==Tt.__version||at===!0){e.activeTexture(n.TEXTURE0+W);let ut=re.getPrimaries(re.workingColorSpace),Pt=T.colorSpace===Ii?null:re.getPrimaries(T.colorSpace),Dt=T.colorSpace===Ii||ut===Pt?n.NONE:n.BROWSER_DEFAULT_WEBGL;n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,T.flipY),n.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,T.premultiplyAlpha),n.pixelStorei(n.UNPACK_ALIGNMENT,T.unpackAlignment),n.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,Dt);let ft=x(T.image,!1,s.maxTextureSize);ft=Zt(T,ft);let Mt=r.convert(T.format,T.colorSpace),Ot=r.convert(T.type),kt=y(T.internalFormat,Mt,Ot,T.colorSpace,T.isVideoTexture);bt(tt,T);let wt,qt=T.mipmaps,F=T.isVideoTexture!==!0,pt=Tt.__version===void 0||at===!0,yt=Z.dataReady,zt=w(T,ft);if(T.isDepthTexture)kt=v(T.format===Cr,T.type),pt&&(F?e.texStorage2D(n.TEXTURE_2D,1,kt,ft.width,ft.height):e.texImage2D(n.TEXTURE_2D,0,kt,ft.width,ft.height,0,Mt,Ot,null));else if(T.isDataTexture)if(qt.length>0){F&&pt&&e.texStorage2D(n.TEXTURE_2D,zt,kt,qt[0].width,qt[0].height);for(let mt=0,ct=qt.length;mt<ct;mt++)wt=qt[mt],F?yt&&e.texSubImage2D(n.TEXTURE_2D,mt,0,0,wt.width,wt.height,Mt,Ot,wt.data):e.texImage2D(n.TEXTURE_2D,mt,kt,wt.width,wt.height,0,Mt,Ot,wt.data);T.generateMipmaps=!1}else F?(pt&&e.texStorage2D(n.TEXTURE_2D,zt,kt,ft.width,ft.height),yt&&Nt(T,ft,Mt,Ot)):e.texImage2D(n.TEXTURE_2D,0,kt,ft.width,ft.height,0,Mt,Ot,ft.data);else if(T.isCompressedTexture)if(T.isCompressedArrayTexture){F&&pt&&e.texStorage3D(n.TEXTURE_2D_ARRAY,zt,kt,qt[0].width,qt[0].height,ft.depth);for(let mt=0,ct=qt.length;mt<ct;mt++)if(wt=qt[mt],T.format!==cn)if(Mt!==null)if(F){if(yt)if(T.layerUpdates.size>0){let Ft=Pu(wt.width,wt.height,T.format,T.type);for(let Yt of T.layerUpdates){let _e=wt.data.subarray(Yt*Ft/wt.data.BYTES_PER_ELEMENT,(Yt+1)*Ft/wt.data.BYTES_PER_ELEMENT);e.compressedTexSubImage3D(n.TEXTURE_2D_ARRAY,mt,0,0,Yt,wt.width,wt.height,1,Mt,_e)}T.clearLayerUpdates()}else e.compressedTexSubImage3D(n.TEXTURE_2D_ARRAY,mt,0,0,0,wt.width,wt.height,ft.depth,Mt,wt.data)}else e.compressedTexImage3D(n.TEXTURE_2D_ARRAY,mt,kt,wt.width,wt.height,ft.depth,0,wt.data,0,0);else console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else F?yt&&e.texSubImage3D(n.TEXTURE_2D_ARRAY,mt,0,0,0,wt.width,wt.height,ft.depth,Mt,Ot,wt.data):e.texImage3D(n.TEXTURE_2D_ARRAY,mt,kt,wt.width,wt.height,ft.depth,0,Mt,Ot,wt.data)}else{F&&pt&&e.texStorage2D(n.TEXTURE_2D,zt,kt,qt[0].width,qt[0].height);for(let mt=0,ct=qt.length;mt<ct;mt++)wt=qt[mt],T.format!==cn?Mt!==null?F?yt&&e.compressedTexSubImage2D(n.TEXTURE_2D,mt,0,0,wt.width,wt.height,Mt,wt.data):e.compressedTexImage2D(n.TEXTURE_2D,mt,kt,wt.width,wt.height,0,wt.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):F?yt&&e.texSubImage2D(n.TEXTURE_2D,mt,0,0,wt.width,wt.height,Mt,Ot,wt.data):e.texImage2D(n.TEXTURE_2D,mt,kt,wt.width,wt.height,0,Mt,Ot,wt.data)}else if(T.isDataArrayTexture)if(F){if(pt&&e.texStorage3D(n.TEXTURE_2D_ARRAY,zt,kt,ft.width,ft.height,ft.depth),yt)if(T.layerUpdates.size>0){let mt=Pu(ft.width,ft.height,T.format,T.type);for(let ct of T.layerUpdates){let Ft=ft.data.subarray(ct*mt/ft.data.BYTES_PER_ELEMENT,(ct+1)*mt/ft.data.BYTES_PER_ELEMENT);e.texSubImage3D(n.TEXTURE_2D_ARRAY,0,0,0,ct,ft.width,ft.height,1,Mt,Ot,Ft)}T.clearLayerUpdates()}else e.texSubImage3D(n.TEXTURE_2D_ARRAY,0,0,0,0,ft.width,ft.height,ft.depth,Mt,Ot,ft.data)}else e.texImage3D(n.TEXTURE_2D_ARRAY,0,kt,ft.width,ft.height,ft.depth,0,Mt,Ot,ft.data);else if(T.isData3DTexture)F?(pt&&e.texStorage3D(n.TEXTURE_3D,zt,kt,ft.width,ft.height,ft.depth),yt&&e.texSubImage3D(n.TEXTURE_3D,0,0,0,0,ft.width,ft.height,ft.depth,Mt,Ot,ft.data)):e.texImage3D(n.TEXTURE_3D,0,kt,ft.width,ft.height,ft.depth,0,Mt,Ot,ft.data);else if(T.isFramebufferTexture){if(pt)if(F)e.texStorage2D(n.TEXTURE_2D,zt,kt,ft.width,ft.height);else{let mt=ft.width,ct=ft.height;for(let Ft=0;Ft<zt;Ft++)e.texImage2D(n.TEXTURE_2D,Ft,kt,mt,ct,0,Mt,Ot,null),mt>>=1,ct>>=1}}else if(qt.length>0){if(F&&pt){let mt=te(qt[0]);e.texStorage2D(n.TEXTURE_2D,zt,kt,mt.width,mt.height)}for(let mt=0,ct=qt.length;mt<ct;mt++)wt=qt[mt],F?yt&&e.texSubImage2D(n.TEXTURE_2D,mt,0,0,Mt,Ot,wt):e.texImage2D(n.TEXTURE_2D,mt,kt,Mt,Ot,wt);T.generateMipmaps=!1}else if(F){if(pt){let mt=te(ft);e.texStorage2D(n.TEXTURE_2D,zt,kt,mt.width,mt.height)}yt&&e.texSubImage2D(n.TEXTURE_2D,0,0,0,Mt,Ot,ft)}else e.texImage2D(n.TEXTURE_2D,0,kt,Mt,Ot,ft);m(T)&&p(tt),Tt.__version=Z.version,T.onUpdate&&T.onUpdate(T)}P.__version=T.version}function rt(P,T,W){if(T.image.length!==6)return;let tt=It(P,T),at=T.source;e.bindTexture(n.TEXTURE_CUBE_MAP,P.__webglTexture,n.TEXTURE0+W);let Z=i.get(at);if(at.version!==Z.__version||tt===!0){e.activeTexture(n.TEXTURE0+W);let Tt=re.getPrimaries(re.workingColorSpace),ut=T.colorSpace===Ii?null:re.getPrimaries(T.colorSpace),Pt=T.colorSpace===Ii||Tt===ut?n.NONE:n.BROWSER_DEFAULT_WEBGL;n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,T.flipY),n.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,T.premultiplyAlpha),n.pixelStorei(n.UNPACK_ALIGNMENT,T.unpackAlignment),n.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,Pt);let Dt=T.isCompressedTexture||T.image[0].isCompressedTexture,ft=T.image[0]&&T.image[0].isDataTexture,Mt=[];for(let ct=0;ct<6;ct++)!Dt&&!ft?Mt[ct]=x(T.image[ct],!0,s.maxCubemapSize):Mt[ct]=ft?T.image[ct].image:T.image[ct],Mt[ct]=Zt(T,Mt[ct]);let Ot=Mt[0],kt=r.convert(T.format,T.colorSpace),wt=r.convert(T.type),qt=y(T.internalFormat,kt,wt,T.colorSpace),F=T.isVideoTexture!==!0,pt=Z.__version===void 0||tt===!0,yt=at.dataReady,zt=w(T,Ot);bt(n.TEXTURE_CUBE_MAP,T);let mt;if(Dt){F&&pt&&e.texStorage2D(n.TEXTURE_CUBE_MAP,zt,qt,Ot.width,Ot.height);for(let ct=0;ct<6;ct++){mt=Mt[ct].mipmaps;for(let Ft=0;Ft<mt.length;Ft++){let Yt=mt[Ft];T.format!==cn?kt!==null?F?yt&&e.compressedTexSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+ct,Ft,0,0,Yt.width,Yt.height,kt,Yt.data):e.compressedTexImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+ct,Ft,qt,Yt.width,Yt.height,0,Yt.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):F?yt&&e.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+ct,Ft,0,0,Yt.width,Yt.height,kt,wt,Yt.data):e.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+ct,Ft,qt,Yt.width,Yt.height,0,kt,wt,Yt.data)}}}else{if(mt=T.mipmaps,F&&pt){mt.length>0&&zt++;let ct=te(Mt[0]);e.texStorage2D(n.TEXTURE_CUBE_MAP,zt,qt,ct.width,ct.height)}for(let ct=0;ct<6;ct++)if(ft){F?yt&&e.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+ct,0,0,0,Mt[ct].width,Mt[ct].height,kt,wt,Mt[ct].data):e.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+ct,0,qt,Mt[ct].width,Mt[ct].height,0,kt,wt,Mt[ct].data);for(let Ft=0;Ft<mt.length;Ft++){let _e=mt[Ft].image[ct].image;F?yt&&e.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+ct,Ft+1,0,0,_e.width,_e.height,kt,wt,_e.data):e.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+ct,Ft+1,qt,_e.width,_e.height,0,kt,wt,_e.data)}}else{F?yt&&e.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+ct,0,0,0,kt,wt,Mt[ct]):e.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+ct,0,qt,kt,wt,Mt[ct]);for(let Ft=0;Ft<mt.length;Ft++){let Yt=mt[Ft];F?yt&&e.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+ct,Ft+1,0,0,kt,wt,Yt.image[ct]):e.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+ct,Ft+1,qt,kt,wt,Yt.image[ct])}}}m(T)&&p(n.TEXTURE_CUBE_MAP),Z.__version=at.version,T.onUpdate&&T.onUpdate(T)}P.__version=T.version}function q(P,T,W,tt,at,Z){let Tt=r.convert(W.format,W.colorSpace),ut=r.convert(W.type),Pt=y(W.internalFormat,Tt,ut,W.colorSpace),Dt=i.get(T),ft=i.get(W);if(ft.__renderTarget=T,!Dt.__hasExternalTextures){let Mt=Math.max(1,T.width>>Z),Ot=Math.max(1,T.height>>Z);at===n.TEXTURE_3D||at===n.TEXTURE_2D_ARRAY?e.texImage3D(at,Z,Pt,Mt,Ot,T.depth,0,Tt,ut,null):e.texImage2D(at,Z,Pt,Mt,Ot,0,Tt,ut,null)}e.bindFramebuffer(n.FRAMEBUFFER,P),ht(T)?a.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,tt,at,ft.__webglTexture,0,_t(T)):(at===n.TEXTURE_2D||at>=n.TEXTURE_CUBE_MAP_POSITIVE_X&&at<=n.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&n.framebufferTexture2D(n.FRAMEBUFFER,tt,at,ft.__webglTexture,Z),e.bindFramebuffer(n.FRAMEBUFFER,null)}function et(P,T,W){if(n.bindRenderbuffer(n.RENDERBUFFER,P),T.depthBuffer){let tt=T.depthTexture,at=tt&&tt.isDepthTexture?tt.type:null,Z=v(T.stencilBuffer,at),Tt=T.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,ut=_t(T);ht(T)?a.renderbufferStorageMultisampleEXT(n.RENDERBUFFER,ut,Z,T.width,T.height):W?n.renderbufferStorageMultisample(n.RENDERBUFFER,ut,Z,T.width,T.height):n.renderbufferStorage(n.RENDERBUFFER,Z,T.width,T.height),n.framebufferRenderbuffer(n.FRAMEBUFFER,Tt,n.RENDERBUFFER,P)}else{let tt=T.textures;for(let at=0;at<tt.length;at++){let Z=tt[at],Tt=r.convert(Z.format,Z.colorSpace),ut=r.convert(Z.type),Pt=y(Z.internalFormat,Tt,ut,Z.colorSpace),Dt=_t(T);W&&ht(T)===!1?n.renderbufferStorageMultisample(n.RENDERBUFFER,Dt,Pt,T.width,T.height):ht(T)?a.renderbufferStorageMultisampleEXT(n.RENDERBUFFER,Dt,Pt,T.width,T.height):n.renderbufferStorage(n.RENDERBUFFER,Pt,T.width,T.height)}}n.bindRenderbuffer(n.RENDERBUFFER,null)}function st(P,T){if(T&&T.isWebGLCubeRenderTarget)throw new Error("Depth Texture with cube render targets is not supported");if(e.bindFramebuffer(n.FRAMEBUFFER,P),!(T.depthTexture&&T.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");let tt=i.get(T.depthTexture);tt.__renderTarget=T,(!tt.__webglTexture||T.depthTexture.image.width!==T.width||T.depthTexture.image.height!==T.height)&&(T.depthTexture.image.width=T.width,T.depthTexture.image.height=T.height,T.depthTexture.needsUpdate=!0),U(T.depthTexture,0);let at=tt.__webglTexture,Z=_t(T);if(T.depthTexture.format===yr)ht(T)?a.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.TEXTURE_2D,at,0,Z):n.framebufferTexture2D(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.TEXTURE_2D,at,0);else if(T.depthTexture.format===Cr)ht(T)?a.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,n.DEPTH_STENCIL_ATTACHMENT,n.TEXTURE_2D,at,0,Z):n.framebufferTexture2D(n.FRAMEBUFFER,n.DEPTH_STENCIL_ATTACHMENT,n.TEXTURE_2D,at,0);else throw new Error("Unknown depthTexture format")}function dt(P){let T=i.get(P),W=P.isWebGLCubeRenderTarget===!0;if(T.__boundDepthTexture!==P.depthTexture){let tt=P.depthTexture;if(T.__depthDisposeCallback&&T.__depthDisposeCallback(),tt){let at=()=>{delete T.__boundDepthTexture,delete T.__depthDisposeCallback,tt.removeEventListener("dispose",at)};tt.addEventListener("dispose",at),T.__depthDisposeCallback=at}T.__boundDepthTexture=tt}if(P.depthTexture&&!T.__autoAllocateDepthBuffer){if(W)throw new Error("target.depthTexture not supported in Cube render targets");let tt=P.texture.mipmaps;tt&&tt.length>0?st(T.__webglFramebuffer[0],P):st(T.__webglFramebuffer,P)}else if(W){T.__webglDepthbuffer=[];for(let tt=0;tt<6;tt++)if(e.bindFramebuffer(n.FRAMEBUFFER,T.__webglFramebuffer[tt]),T.__webglDepthbuffer[tt]===void 0)T.__webglDepthbuffer[tt]=n.createRenderbuffer(),et(T.__webglDepthbuffer[tt],P,!1);else{let at=P.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,Z=T.__webglDepthbuffer[tt];n.bindRenderbuffer(n.RENDERBUFFER,Z),n.framebufferRenderbuffer(n.FRAMEBUFFER,at,n.RENDERBUFFER,Z)}}else{let tt=P.texture.mipmaps;if(tt&&tt.length>0?e.bindFramebuffer(n.FRAMEBUFFER,T.__webglFramebuffer[0]):e.bindFramebuffer(n.FRAMEBUFFER,T.__webglFramebuffer),T.__webglDepthbuffer===void 0)T.__webglDepthbuffer=n.createRenderbuffer(),et(T.__webglDepthbuffer,P,!1);else{let at=P.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,Z=T.__webglDepthbuffer;n.bindRenderbuffer(n.RENDERBUFFER,Z),n.framebufferRenderbuffer(n.FRAMEBUFFER,at,n.RENDERBUFFER,Z)}}e.bindFramebuffer(n.FRAMEBUFFER,null)}function vt(P,T,W){let tt=i.get(P);T!==void 0&&q(tt.__webglFramebuffer,P,P.texture,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,0),W!==void 0&&dt(P)}function I(P){let T=P.texture,W=i.get(P),tt=i.get(T);P.addEventListener("dispose",E);let at=P.textures,Z=P.isWebGLCubeRenderTarget===!0,Tt=at.length>1;if(Tt||(tt.__webglTexture===void 0&&(tt.__webglTexture=n.createTexture()),tt.__version=T.version,o.memory.textures++),Z){W.__webglFramebuffer=[];for(let ut=0;ut<6;ut++)if(T.mipmaps&&T.mipmaps.length>0){W.__webglFramebuffer[ut]=[];for(let Pt=0;Pt<T.mipmaps.length;Pt++)W.__webglFramebuffer[ut][Pt]=n.createFramebuffer()}else W.__webglFramebuffer[ut]=n.createFramebuffer()}else{if(T.mipmaps&&T.mipmaps.length>0){W.__webglFramebuffer=[];for(let ut=0;ut<T.mipmaps.length;ut++)W.__webglFramebuffer[ut]=n.createFramebuffer()}else W.__webglFramebuffer=n.createFramebuffer();if(Tt)for(let ut=0,Pt=at.length;ut<Pt;ut++){let Dt=i.get(at[ut]);Dt.__webglTexture===void 0&&(Dt.__webglTexture=n.createTexture(),o.memory.textures++)}if(P.samples>0&&ht(P)===!1){W.__webglMultisampledFramebuffer=n.createFramebuffer(),W.__webglColorRenderbuffer=[],e.bindFramebuffer(n.FRAMEBUFFER,W.__webglMultisampledFramebuffer);for(let ut=0;ut<at.length;ut++){let Pt=at[ut];W.__webglColorRenderbuffer[ut]=n.createRenderbuffer(),n.bindRenderbuffer(n.RENDERBUFFER,W.__webglColorRenderbuffer[ut]);let Dt=r.convert(Pt.format,Pt.colorSpace),ft=r.convert(Pt.type),Mt=y(Pt.internalFormat,Dt,ft,Pt.colorSpace,P.isXRRenderTarget===!0),Ot=_t(P);n.renderbufferStorageMultisample(n.RENDERBUFFER,Ot,Mt,P.width,P.height),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+ut,n.RENDERBUFFER,W.__webglColorRenderbuffer[ut])}n.bindRenderbuffer(n.RENDERBUFFER,null),P.depthBuffer&&(W.__webglDepthRenderbuffer=n.createRenderbuffer(),et(W.__webglDepthRenderbuffer,P,!0)),e.bindFramebuffer(n.FRAMEBUFFER,null)}}if(Z){e.bindTexture(n.TEXTURE_CUBE_MAP,tt.__webglTexture),bt(n.TEXTURE_CUBE_MAP,T);for(let ut=0;ut<6;ut++)if(T.mipmaps&&T.mipmaps.length>0)for(let Pt=0;Pt<T.mipmaps.length;Pt++)q(W.__webglFramebuffer[ut][Pt],P,T,n.COLOR_ATTACHMENT0,n.TEXTURE_CUBE_MAP_POSITIVE_X+ut,Pt);else q(W.__webglFramebuffer[ut],P,T,n.COLOR_ATTACHMENT0,n.TEXTURE_CUBE_MAP_POSITIVE_X+ut,0);m(T)&&p(n.TEXTURE_CUBE_MAP),e.unbindTexture()}else if(Tt){for(let ut=0,Pt=at.length;ut<Pt;ut++){let Dt=at[ut],ft=i.get(Dt),Mt=n.TEXTURE_2D;(P.isWebGL3DRenderTarget||P.isWebGLArrayRenderTarget)&&(Mt=P.isWebGL3DRenderTarget?n.TEXTURE_3D:n.TEXTURE_2D_ARRAY),e.bindTexture(Mt,ft.__webglTexture),bt(Mt,Dt),q(W.__webglFramebuffer,P,Dt,n.COLOR_ATTACHMENT0+ut,Mt,0),m(Dt)&&p(Mt)}e.unbindTexture()}else{let ut=n.TEXTURE_2D;if((P.isWebGL3DRenderTarget||P.isWebGLArrayRenderTarget)&&(ut=P.isWebGL3DRenderTarget?n.TEXTURE_3D:n.TEXTURE_2D_ARRAY),e.bindTexture(ut,tt.__webglTexture),bt(ut,T),T.mipmaps&&T.mipmaps.length>0)for(let Pt=0;Pt<T.mipmaps.length;Pt++)q(W.__webglFramebuffer[Pt],P,T,n.COLOR_ATTACHMENT0,ut,Pt);else q(W.__webglFramebuffer,P,T,n.COLOR_ATTACHMENT0,ut,0);m(T)&&p(ut),e.unbindTexture()}P.depthBuffer&&dt(P)}function ot(P){let T=P.textures;for(let W=0,tt=T.length;W<tt;W++){let at=T[W];if(m(at)){let Z=_(P),Tt=i.get(at).__webglTexture;e.bindTexture(Z,Tt),p(Z),e.unbindTexture()}}}let nt=[],lt=[];function Q(P){if(P.samples>0){if(ht(P)===!1){let T=P.textures,W=P.width,tt=P.height,at=n.COLOR_BUFFER_BIT,Z=P.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,Tt=i.get(P),ut=T.length>1;if(ut)for(let Dt=0;Dt<T.length;Dt++)e.bindFramebuffer(n.FRAMEBUFFER,Tt.__webglMultisampledFramebuffer),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+Dt,n.RENDERBUFFER,null),e.bindFramebuffer(n.FRAMEBUFFER,Tt.__webglFramebuffer),n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0+Dt,n.TEXTURE_2D,null,0);e.bindFramebuffer(n.READ_FRAMEBUFFER,Tt.__webglMultisampledFramebuffer);let Pt=P.texture.mipmaps;Pt&&Pt.length>0?e.bindFramebuffer(n.DRAW_FRAMEBUFFER,Tt.__webglFramebuffer[0]):e.bindFramebuffer(n.DRAW_FRAMEBUFFER,Tt.__webglFramebuffer);for(let Dt=0;Dt<T.length;Dt++){if(P.resolveDepthBuffer&&(P.depthBuffer&&(at|=n.DEPTH_BUFFER_BIT),P.stencilBuffer&&P.resolveStencilBuffer&&(at|=n.STENCIL_BUFFER_BIT)),ut){n.framebufferRenderbuffer(n.READ_FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.RENDERBUFFER,Tt.__webglColorRenderbuffer[Dt]);let ft=i.get(T[Dt]).__webglTexture;n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,ft,0)}n.blitFramebuffer(0,0,W,tt,0,0,W,tt,at,n.NEAREST),c===!0&&(nt.length=0,lt.length=0,nt.push(n.COLOR_ATTACHMENT0+Dt),P.depthBuffer&&P.resolveDepthBuffer===!1&&(nt.push(Z),lt.push(Z),n.invalidateFramebuffer(n.DRAW_FRAMEBUFFER,lt)),n.invalidateFramebuffer(n.READ_FRAMEBUFFER,nt))}if(e.bindFramebuffer(n.READ_FRAMEBUFFER,null),e.bindFramebuffer(n.DRAW_FRAMEBUFFER,null),ut)for(let Dt=0;Dt<T.length;Dt++){e.bindFramebuffer(n.FRAMEBUFFER,Tt.__webglMultisampledFramebuffer),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+Dt,n.RENDERBUFFER,Tt.__webglColorRenderbuffer[Dt]);let ft=i.get(T[Dt]).__webglTexture;e.bindFramebuffer(n.FRAMEBUFFER,Tt.__webglFramebuffer),n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0+Dt,n.TEXTURE_2D,ft,0)}e.bindFramebuffer(n.DRAW_FRAMEBUFFER,Tt.__webglMultisampledFramebuffer)}else if(P.depthBuffer&&P.resolveDepthBuffer===!1&&c){let T=P.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT;n.invalidateFramebuffer(n.DRAW_FRAMEBUFFER,[T])}}}function _t(P){return Math.min(s.maxSamples,P.samples)}function ht(P){let T=i.get(P);return P.samples>0&&t.has("WEBGL_multisampled_render_to_texture")===!0&&T.__useRenderToTexture!==!1}function Et(P){let T=o.render.frame;h.get(P)!==T&&(h.set(P,T),P.update())}function Zt(P,T){let W=P.colorSpace,tt=P.format,at=P.type;return P.isCompressedTexture===!0||P.isVideoTexture===!0||W!==Es&&W!==Ii&&(re.getTransfer(W)===fe?(tt!==cn||at!==Dn)&&console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):console.error("THREE.WebGLTextures: Unsupported texture color space:",W)),T}function te(P){return typeof HTMLImageElement<"u"&&P instanceof HTMLImageElement?(l.width=P.naturalWidth||P.width,l.height=P.naturalHeight||P.height):typeof VideoFrame<"u"&&P instanceof VideoFrame?(l.width=P.displayWidth,l.height=P.displayHeight):(l.width=P.width,l.height=P.height),l}this.allocateTextureUnit=D,this.resetTextureUnits=L,this.setTexture2D=U,this.setTexture2DArray=z,this.setTexture3D=V,this.setTextureCube=N,this.rebindTextures=vt,this.setupRenderTarget=I,this.updateRenderTargetMipmap=ot,this.updateMultisampleRenderTarget=Q,this.setupDepthRenderbuffer=dt,this.setupFrameBufferTexture=q,this.useMultisampledRTT=ht}function m_(n,t){function e(i,s=Ii){let r,o=re.getTransfer(s);if(i===Dn)return n.UNSIGNED_BYTE;if(i===zc)return n.UNSIGNED_SHORT_4_4_4_4;if(i===Uc)return n.UNSIGNED_SHORT_5_5_5_1;if(i===yu)return n.UNSIGNED_INT_5_9_9_9_REV;if(i===_u)return n.UNSIGNED_INT_10F_11F_11F_REV;if(i===xu)return n.BYTE;if(i===vu)return n.SHORT;if(i===Tr)return n.UNSIGNED_SHORT;if(i===kc)return n.INT;if(i===es)return n.UNSIGNED_INT;if(i===si)return n.FLOAT;if(i===Er)return n.HALF_FLOAT;if(i===Mu)return n.ALPHA;if(i===bu)return n.RGB;if(i===cn)return n.RGBA;if(i===yr)return n.DEPTH_COMPONENT;if(i===Cr)return n.DEPTH_STENCIL;if(i===wu)return n.RED;if(i===Fc)return n.RED_INTEGER;if(i===Su)return n.RG;if(i===Nc)return n.RG_INTEGER;if(i===Oc)return n.RGBA_INTEGER;if(i===Io||i===Po||i===Lo||i===Do)if(o===fe)if(r=t.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(i===Io)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(i===Po)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(i===Lo)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(i===Do)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=t.get("WEBGL_compressed_texture_s3tc"),r!==null){if(i===Io)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(i===Po)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(i===Lo)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(i===Do)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(i===Bc||i===Vc||i===Hc||i===Gc)if(r=t.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(i===Bc)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(i===Vc)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(i===Hc)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(i===Gc)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(i===Wc||i===Xc||i===qc)if(r=t.get("WEBGL_compressed_texture_etc"),r!==null){if(i===Wc||i===Xc)return o===fe?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(i===qc)return o===fe?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC}else return null;if(i===Yc||i===Zc||i===Jc||i===$c||i===Kc||i===jc||i===Qc||i===tl||i===el||i===nl||i===il||i===sl||i===rl||i===ol)if(r=t.get("WEBGL_compressed_texture_astc"),r!==null){if(i===Yc)return o===fe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(i===Zc)return o===fe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(i===Jc)return o===fe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(i===$c)return o===fe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(i===Kc)return o===fe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(i===jc)return o===fe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(i===Qc)return o===fe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(i===tl)return o===fe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(i===el)return o===fe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(i===nl)return o===fe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(i===il)return o===fe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(i===sl)return o===fe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(i===rl)return o===fe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(i===ol)return o===fe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(i===al||i===cl||i===ll)if(r=t.get("EXT_texture_compression_bptc"),r!==null){if(i===al)return o===fe?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(i===cl)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(i===ll)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(i===hl||i===ul||i===fl||i===dl)if(r=t.get("EXT_texture_compression_rgtc"),r!==null){if(i===hl)return r.COMPRESSED_RED_RGTC1_EXT;if(i===ul)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(i===fl)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(i===dl)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return i===Ar?n.UNSIGNED_INT_24_8:n[i]!==void 0?n[i]:null}return{convert:e}}var g_=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,x_=`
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

}`,Wu=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(t,e){if(this.texture===null){let i=new To(t.texture);(t.depthNear!==e.depthNear||t.depthFar!==e.depthFar)&&(this.depthNear=t.depthNear,this.depthFar=t.depthFar),this.texture=i}}getMesh(t){if(this.texture!==null&&this.mesh===null){let e=t.cameras[0].viewport,i=new ve({vertexShader:g_,fragmentShader:x_,uniforms:{depthColor:{value:this.texture},depthWidth:{value:e.z},depthHeight:{value:e.w}}});this.mesh=new me(new Ti(20,20),i)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},Xu=class extends Si{constructor(t,e){super();let i=this,s=null,r=1,o=null,a="local-floor",c=1,l=null,h=null,u=null,f=null,d=null,g=null,x=typeof XRWebGLBinding<"u",m=new Wu,p={},_=e.getContextAttributes(),y=null,v=null,w=[],S=[],E=new jt,R=null,b=new We;b.viewport=new ie;let M=new We;M.viewport=new ie;let A=[b,M],L=new wc,D=null,k=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(j){let rt=w[j];return rt===void 0&&(rt=new wr,w[j]=rt),rt.getTargetRaySpace()},this.getControllerGrip=function(j){let rt=w[j];return rt===void 0&&(rt=new wr,w[j]=rt),rt.getGripSpace()},this.getHand=function(j){let rt=w[j];return rt===void 0&&(rt=new wr,w[j]=rt),rt.getHandSpace()};function U(j){let rt=S.indexOf(j.inputSource);if(rt===-1)return;let q=w[rt];q!==void 0&&(q.update(j.inputSource,j.frame,l||o),q.dispatchEvent({type:j.type,data:j.inputSource}))}function z(){s.removeEventListener("select",U),s.removeEventListener("selectstart",U),s.removeEventListener("selectend",U),s.removeEventListener("squeeze",U),s.removeEventListener("squeezestart",U),s.removeEventListener("squeezeend",U),s.removeEventListener("end",z),s.removeEventListener("inputsourceschange",V);for(let j=0;j<w.length;j++){let rt=S[j];rt!==null&&(S[j]=null,w[j].disconnect(rt))}D=null,k=null,m.reset();for(let j in p)delete p[j];t.setRenderTarget(y),d=null,f=null,u=null,s=null,v=null,Nt.stop(),i.isPresenting=!1,t.setPixelRatio(R),t.setSize(E.width,E.height,!1),i.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(j){r=j,i.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(j){a=j,i.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return l||o},this.setReferenceSpace=function(j){l=j},this.getBaseLayer=function(){return f!==null?f:d},this.getBinding=function(){return u===null&&x&&(u=new XRWebGLBinding(s,e)),u},this.getFrame=function(){return g},this.getSession=function(){return s},this.setSession=async function(j){if(s=j,s!==null){if(y=t.getRenderTarget(),s.addEventListener("select",U),s.addEventListener("selectstart",U),s.addEventListener("selectend",U),s.addEventListener("squeeze",U),s.addEventListener("squeezestart",U),s.addEventListener("squeezeend",U),s.addEventListener("end",z),s.addEventListener("inputsourceschange",V),_.xrCompatible!==!0&&await e.makeXRCompatible(),R=t.getPixelRatio(),t.getSize(E),x&&"createProjectionLayer"in XRWebGLBinding.prototype){let q=null,et=null,st=null;_.depth&&(st=_.stencil?e.DEPTH24_STENCIL8:e.DEPTH_COMPONENT24,q=_.stencil?Cr:yr,et=_.stencil?Ar:es);let dt={colorFormat:e.RGBA8,depthFormat:st,scaleFactor:r};u=this.getBinding(),f=u.createProjectionLayer(dt),s.updateRenderState({layers:[f]}),t.setPixelRatio(1),t.setSize(f.textureWidth,f.textureHeight,!1),v=new ei(f.textureWidth,f.textureHeight,{format:cn,type:Dn,depthTexture:new So(f.textureWidth,f.textureHeight,et,void 0,void 0,void 0,void 0,void 0,void 0,q),stencilBuffer:_.stencil,colorSpace:t.outputColorSpace,samples:_.antialias?4:0,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1})}else{let q={antialias:_.antialias,alpha:!0,depth:_.depth,stencil:_.stencil,framebufferScaleFactor:r};d=new XRWebGLLayer(s,e,q),s.updateRenderState({baseLayer:d}),t.setPixelRatio(1),t.setSize(d.framebufferWidth,d.framebufferHeight,!1),v=new ei(d.framebufferWidth,d.framebufferHeight,{format:cn,type:Dn,colorSpace:t.outputColorSpace,stencilBuffer:_.stencil,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1})}v.isXRRenderTarget=!0,this.setFoveation(c),l=null,o=await s.requestReferenceSpace(a),Nt.setContext(s),Nt.start(),i.isPresenting=!0,i.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return m.getDepthTexture()};function V(j){for(let rt=0;rt<j.removed.length;rt++){let q=j.removed[rt],et=S.indexOf(q);et>=0&&(S[et]=null,w[et].disconnect(q))}for(let rt=0;rt<j.added.length;rt++){let q=j.added[rt],et=S.indexOf(q);if(et===-1){for(let dt=0;dt<w.length;dt++)if(dt>=S.length){S.push(q),et=dt;break}else if(S[dt]===null){S[dt]=q,et=dt;break}if(et===-1)break}let st=w[et];st&&st.connect(q)}}let N=new H,X=new H;function it(j,rt,q){N.setFromMatrixPosition(rt.matrixWorld),X.setFromMatrixPosition(q.matrixWorld);let et=N.distanceTo(X),st=rt.projectionMatrix.elements,dt=q.projectionMatrix.elements,vt=st[14]/(st[10]-1),I=st[14]/(st[10]+1),ot=(st[9]+1)/st[5],nt=(st[9]-1)/st[5],lt=(st[8]-1)/st[0],Q=(dt[8]+1)/dt[0],_t=vt*lt,ht=vt*Q,Et=et/(-lt+Q),Zt=Et*-lt;if(rt.matrixWorld.decompose(j.position,j.quaternion,j.scale),j.translateX(Zt),j.translateZ(Et),j.matrixWorld.compose(j.position,j.quaternion,j.scale),j.matrixWorldInverse.copy(j.matrixWorld).invert(),st[10]===-1)j.projectionMatrix.copy(rt.projectionMatrix),j.projectionMatrixInverse.copy(rt.projectionMatrixInverse);else{let te=vt+Et,P=I+Et,T=_t-Zt,W=ht+(et-Zt),tt=ot*I/P*te,at=nt*I/P*te;j.projectionMatrix.makePerspective(T,W,tt,at,te,P),j.projectionMatrixInverse.copy(j.projectionMatrix).invert()}}function xt(j,rt){rt===null?j.matrixWorld.copy(j.matrix):j.matrixWorld.multiplyMatrices(rt.matrixWorld,j.matrix),j.matrixWorldInverse.copy(j.matrixWorld).invert()}this.updateCamera=function(j){if(s===null)return;let rt=j.near,q=j.far;m.texture!==null&&(m.depthNear>0&&(rt=m.depthNear),m.depthFar>0&&(q=m.depthFar)),L.near=M.near=b.near=rt,L.far=M.far=b.far=q,(D!==L.near||k!==L.far)&&(s.updateRenderState({depthNear:L.near,depthFar:L.far}),D=L.near,k=L.far),L.layers.mask=j.layers.mask|6,b.layers.mask=L.layers.mask&3,M.layers.mask=L.layers.mask&5;let et=j.parent,st=L.cameras;xt(L,et);for(let dt=0;dt<st.length;dt++)xt(st[dt],et);st.length===2?it(L,b,M):L.projectionMatrix.copy(b.projectionMatrix),bt(j,L,et)};function bt(j,rt,q){q===null?j.matrix.copy(rt.matrixWorld):(j.matrix.copy(q.matrixWorld),j.matrix.invert(),j.matrix.multiply(rt.matrixWorld)),j.matrix.decompose(j.position,j.quaternion,j.scale),j.updateMatrixWorld(!0),j.projectionMatrix.copy(rt.projectionMatrix),j.projectionMatrixInverse.copy(rt.projectionMatrixInverse),j.isPerspectiveCamera&&(j.fov=ic*2*Math.atan(1/j.projectionMatrix.elements[5]),j.zoom=1)}this.getCamera=function(){return L},this.getFoveation=function(){if(!(f===null&&d===null))return c},this.setFoveation=function(j){c=j,f!==null&&(f.fixedFoveation=j),d!==null&&d.fixedFoveation!==void 0&&(d.fixedFoveation=j)},this.hasDepthSensing=function(){return m.texture!==null},this.getDepthSensingMesh=function(){return m.getMesh(L)},this.getCameraTexture=function(j){return p[j]};let It=null;function Xt(j,rt){if(h=rt.getViewerPose(l||o),g=rt,h!==null){let q=h.views;d!==null&&(t.setRenderTargetFramebuffer(v,d.framebuffer),t.setRenderTarget(v));let et=!1;q.length!==L.cameras.length&&(L.cameras.length=0,et=!0);for(let I=0;I<q.length;I++){let ot=q[I],nt=null;if(d!==null)nt=d.getViewport(ot);else{let Q=u.getViewSubImage(f,ot);nt=Q.viewport,I===0&&(t.setRenderTargetTextures(v,Q.colorTexture,Q.depthStencilTexture),t.setRenderTarget(v))}let lt=A[I];lt===void 0&&(lt=new We,lt.layers.enable(I),lt.viewport=new ie,A[I]=lt),lt.matrix.fromArray(ot.transform.matrix),lt.matrix.decompose(lt.position,lt.quaternion,lt.scale),lt.projectionMatrix.fromArray(ot.projectionMatrix),lt.projectionMatrixInverse.copy(lt.projectionMatrix).invert(),lt.viewport.set(nt.x,nt.y,nt.width,nt.height),I===0&&(L.matrix.copy(lt.matrix),L.matrix.decompose(L.position,L.quaternion,L.scale)),et===!0&&L.cameras.push(lt)}let st=s.enabledFeatures;if(st&&st.includes("depth-sensing")&&s.depthUsage=="gpu-optimized"&&x){u=i.getBinding();let I=u.getDepthInformation(q[0]);I&&I.isValid&&I.texture&&m.init(I,s.renderState)}if(st&&st.includes("camera-access")&&x){t.state.unbindTexture(),u=i.getBinding();for(let I=0;I<q.length;I++){let ot=q[I].camera;if(ot){let nt=p[ot];nt||(nt=new To,p[ot]=nt);let lt=u.getCameraImage(ot);nt.sourceTexture=lt}}}}for(let q=0;q<w.length;q++){let et=S[q],st=w[q];et!==null&&st!==void 0&&st.update(et,rt,l||o)}It&&It(j,rt),rt.detectedPlanes&&i.dispatchEvent({type:"planesdetected",data:rt}),g=null}let Nt=new Z0;Nt.setAnimationLoop(Xt),this.setAnimationLoop=function(j){It=j},this.dispose=function(){}}},Ds=new Pn,v_=new Le;function y_(n,t){function e(m,p){m.matrixAutoUpdate===!0&&m.updateMatrix(),p.value.copy(m.matrix)}function i(m,p){p.color.getRGB(m.fogColor.value,Cu(n)),p.isFog?(m.fogNear.value=p.near,m.fogFar.value=p.far):p.isFogExp2&&(m.fogDensity.value=p.density)}function s(m,p,_,y,v){p.isMeshBasicMaterial||p.isMeshLambertMaterial?r(m,p):p.isMeshToonMaterial?(r(m,p),u(m,p)):p.isMeshPhongMaterial?(r(m,p),h(m,p)):p.isMeshStandardMaterial?(r(m,p),f(m,p),p.isMeshPhysicalMaterial&&d(m,p,v)):p.isMeshMatcapMaterial?(r(m,p),g(m,p)):p.isMeshDepthMaterial?r(m,p):p.isMeshDistanceMaterial?(r(m,p),x(m,p)):p.isMeshNormalMaterial?r(m,p):p.isLineBasicMaterial?(o(m,p),p.isLineDashedMaterial&&a(m,p)):p.isPointsMaterial?c(m,p,_,y):p.isSpriteMaterial?l(m,p):p.isShadowMaterial?(m.color.value.copy(p.color),m.opacity.value=p.opacity):p.isShaderMaterial&&(p.uniformsNeedUpdate=!1)}function r(m,p){m.opacity.value=p.opacity,p.color&&m.diffuse.value.copy(p.color),p.emissive&&m.emissive.value.copy(p.emissive).multiplyScalar(p.emissiveIntensity),p.map&&(m.map.value=p.map,e(p.map,m.mapTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,e(p.alphaMap,m.alphaMapTransform)),p.bumpMap&&(m.bumpMap.value=p.bumpMap,e(p.bumpMap,m.bumpMapTransform),m.bumpScale.value=p.bumpScale,p.side===je&&(m.bumpScale.value*=-1)),p.normalMap&&(m.normalMap.value=p.normalMap,e(p.normalMap,m.normalMapTransform),m.normalScale.value.copy(p.normalScale),p.side===je&&m.normalScale.value.negate()),p.displacementMap&&(m.displacementMap.value=p.displacementMap,e(p.displacementMap,m.displacementMapTransform),m.displacementScale.value=p.displacementScale,m.displacementBias.value=p.displacementBias),p.emissiveMap&&(m.emissiveMap.value=p.emissiveMap,e(p.emissiveMap,m.emissiveMapTransform)),p.specularMap&&(m.specularMap.value=p.specularMap,e(p.specularMap,m.specularMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest);let _=t.get(p),y=_.envMap,v=_.envMapRotation;y&&(m.envMap.value=y,Ds.copy(v),Ds.x*=-1,Ds.y*=-1,Ds.z*=-1,y.isCubeTexture&&y.isRenderTargetTexture===!1&&(Ds.y*=-1,Ds.z*=-1),m.envMapRotation.value.setFromMatrix4(v_.makeRotationFromEuler(Ds)),m.flipEnvMap.value=y.isCubeTexture&&y.isRenderTargetTexture===!1?-1:1,m.reflectivity.value=p.reflectivity,m.ior.value=p.ior,m.refractionRatio.value=p.refractionRatio),p.lightMap&&(m.lightMap.value=p.lightMap,m.lightMapIntensity.value=p.lightMapIntensity,e(p.lightMap,m.lightMapTransform)),p.aoMap&&(m.aoMap.value=p.aoMap,m.aoMapIntensity.value=p.aoMapIntensity,e(p.aoMap,m.aoMapTransform))}function o(m,p){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,p.map&&(m.map.value=p.map,e(p.map,m.mapTransform))}function a(m,p){m.dashSize.value=p.dashSize,m.totalSize.value=p.dashSize+p.gapSize,m.scale.value=p.scale}function c(m,p,_,y){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,m.size.value=p.size*_,m.scale.value=y*.5,p.map&&(m.map.value=p.map,e(p.map,m.uvTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,e(p.alphaMap,m.alphaMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest)}function l(m,p){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,m.rotation.value=p.rotation,p.map&&(m.map.value=p.map,e(p.map,m.mapTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,e(p.alphaMap,m.alphaMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest)}function h(m,p){m.specular.value.copy(p.specular),m.shininess.value=Math.max(p.shininess,1e-4)}function u(m,p){p.gradientMap&&(m.gradientMap.value=p.gradientMap)}function f(m,p){m.metalness.value=p.metalness,p.metalnessMap&&(m.metalnessMap.value=p.metalnessMap,e(p.metalnessMap,m.metalnessMapTransform)),m.roughness.value=p.roughness,p.roughnessMap&&(m.roughnessMap.value=p.roughnessMap,e(p.roughnessMap,m.roughnessMapTransform)),p.envMap&&(m.envMapIntensity.value=p.envMapIntensity)}function d(m,p,_){m.ior.value=p.ior,p.sheen>0&&(m.sheenColor.value.copy(p.sheenColor).multiplyScalar(p.sheen),m.sheenRoughness.value=p.sheenRoughness,p.sheenColorMap&&(m.sheenColorMap.value=p.sheenColorMap,e(p.sheenColorMap,m.sheenColorMapTransform)),p.sheenRoughnessMap&&(m.sheenRoughnessMap.value=p.sheenRoughnessMap,e(p.sheenRoughnessMap,m.sheenRoughnessMapTransform))),p.clearcoat>0&&(m.clearcoat.value=p.clearcoat,m.clearcoatRoughness.value=p.clearcoatRoughness,p.clearcoatMap&&(m.clearcoatMap.value=p.clearcoatMap,e(p.clearcoatMap,m.clearcoatMapTransform)),p.clearcoatRoughnessMap&&(m.clearcoatRoughnessMap.value=p.clearcoatRoughnessMap,e(p.clearcoatRoughnessMap,m.clearcoatRoughnessMapTransform)),p.clearcoatNormalMap&&(m.clearcoatNormalMap.value=p.clearcoatNormalMap,e(p.clearcoatNormalMap,m.clearcoatNormalMapTransform),m.clearcoatNormalScale.value.copy(p.clearcoatNormalScale),p.side===je&&m.clearcoatNormalScale.value.negate())),p.dispersion>0&&(m.dispersion.value=p.dispersion),p.iridescence>0&&(m.iridescence.value=p.iridescence,m.iridescenceIOR.value=p.iridescenceIOR,m.iridescenceThicknessMinimum.value=p.iridescenceThicknessRange[0],m.iridescenceThicknessMaximum.value=p.iridescenceThicknessRange[1],p.iridescenceMap&&(m.iridescenceMap.value=p.iridescenceMap,e(p.iridescenceMap,m.iridescenceMapTransform)),p.iridescenceThicknessMap&&(m.iridescenceThicknessMap.value=p.iridescenceThicknessMap,e(p.iridescenceThicknessMap,m.iridescenceThicknessMapTransform))),p.transmission>0&&(m.transmission.value=p.transmission,m.transmissionSamplerMap.value=_.texture,m.transmissionSamplerSize.value.set(_.width,_.height),p.transmissionMap&&(m.transmissionMap.value=p.transmissionMap,e(p.transmissionMap,m.transmissionMapTransform)),m.thickness.value=p.thickness,p.thicknessMap&&(m.thicknessMap.value=p.thicknessMap,e(p.thicknessMap,m.thicknessMapTransform)),m.attenuationDistance.value=p.attenuationDistance,m.attenuationColor.value.copy(p.attenuationColor)),p.anisotropy>0&&(m.anisotropyVector.value.set(p.anisotropy*Math.cos(p.anisotropyRotation),p.anisotropy*Math.sin(p.anisotropyRotation)),p.anisotropyMap&&(m.anisotropyMap.value=p.anisotropyMap,e(p.anisotropyMap,m.anisotropyMapTransform))),m.specularIntensity.value=p.specularIntensity,m.specularColor.value.copy(p.specularColor),p.specularColorMap&&(m.specularColorMap.value=p.specularColorMap,e(p.specularColorMap,m.specularColorMapTransform)),p.specularIntensityMap&&(m.specularIntensityMap.value=p.specularIntensityMap,e(p.specularIntensityMap,m.specularIntensityMapTransform))}function g(m,p){p.matcap&&(m.matcap.value=p.matcap)}function x(m,p){let _=t.get(p).light;m.referencePosition.value.setFromMatrixPosition(_.matrixWorld),m.nearDistance.value=_.shadow.camera.near,m.farDistance.value=_.shadow.camera.far}return{refreshFogUniforms:i,refreshMaterialUniforms:s}}function __(n,t,e,i){let s={},r={},o=[],a=n.getParameter(n.MAX_UNIFORM_BUFFER_BINDINGS);function c(_,y){let v=y.program;i.uniformBlockBinding(_,v)}function l(_,y){let v=s[_.id];v===void 0&&(g(_),v=h(_),s[_.id]=v,_.addEventListener("dispose",m));let w=y.program;i.updateUBOMapping(_,w);let S=t.render.frame;r[_.id]!==S&&(f(_),r[_.id]=S)}function h(_){let y=u();_.__bindingPointIndex=y;let v=n.createBuffer(),w=_.__size,S=_.usage;return n.bindBuffer(n.UNIFORM_BUFFER,v),n.bufferData(n.UNIFORM_BUFFER,w,S),n.bindBuffer(n.UNIFORM_BUFFER,null),n.bindBufferBase(n.UNIFORM_BUFFER,y,v),v}function u(){for(let _=0;_<a;_++)if(o.indexOf(_)===-1)return o.push(_),_;return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function f(_){let y=s[_.id],v=_.uniforms,w=_.__cache;n.bindBuffer(n.UNIFORM_BUFFER,y);for(let S=0,E=v.length;S<E;S++){let R=Array.isArray(v[S])?v[S]:[v[S]];for(let b=0,M=R.length;b<M;b++){let A=R[b];if(d(A,S,b,w)===!0){let L=A.__offset,D=Array.isArray(A.value)?A.value:[A.value],k=0;for(let U=0;U<D.length;U++){let z=D[U],V=x(z);typeof z=="number"||typeof z=="boolean"?(A.__data[0]=z,n.bufferSubData(n.UNIFORM_BUFFER,L+k,A.__data)):z.isMatrix3?(A.__data[0]=z.elements[0],A.__data[1]=z.elements[1],A.__data[2]=z.elements[2],A.__data[3]=0,A.__data[4]=z.elements[3],A.__data[5]=z.elements[4],A.__data[6]=z.elements[5],A.__data[7]=0,A.__data[8]=z.elements[6],A.__data[9]=z.elements[7],A.__data[10]=z.elements[8],A.__data[11]=0):(z.toArray(A.__data,k),k+=V.storage/Float32Array.BYTES_PER_ELEMENT)}n.bufferSubData(n.UNIFORM_BUFFER,L,A.__data)}}}n.bindBuffer(n.UNIFORM_BUFFER,null)}function d(_,y,v,w){let S=_.value,E=y+"_"+v;if(w[E]===void 0)return typeof S=="number"||typeof S=="boolean"?w[E]=S:w[E]=S.clone(),!0;{let R=w[E];if(typeof S=="number"||typeof S=="boolean"){if(R!==S)return w[E]=S,!0}else if(R.equals(S)===!1)return R.copy(S),!0}return!1}function g(_){let y=_.uniforms,v=0,w=16;for(let E=0,R=y.length;E<R;E++){let b=Array.isArray(y[E])?y[E]:[y[E]];for(let M=0,A=b.length;M<A;M++){let L=b[M],D=Array.isArray(L.value)?L.value:[L.value];for(let k=0,U=D.length;k<U;k++){let z=D[k],V=x(z),N=v%w,X=N%V.boundary,it=N+X;v+=X,it!==0&&w-it<V.storage&&(v+=w-it),L.__data=new Float32Array(V.storage/Float32Array.BYTES_PER_ELEMENT),L.__offset=v,v+=V.storage}}}let S=v%w;return S>0&&(v+=w-S),_.__size=v,_.__cache={},this}function x(_){let y={boundary:0,storage:0};return typeof _=="number"||typeof _=="boolean"?(y.boundary=4,y.storage=4):_.isVector2?(y.boundary=8,y.storage=8):_.isVector3||_.isColor?(y.boundary=16,y.storage=12):_.isVector4?(y.boundary=16,y.storage=16):_.isMatrix3?(y.boundary=48,y.storage=48):_.isMatrix4?(y.boundary=64,y.storage=64):_.isTexture?console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group."):console.warn("THREE.WebGLRenderer: Unsupported uniform value type.",_),y}function m(_){let y=_.target;y.removeEventListener("dispose",m);let v=o.indexOf(y.__bindingPointIndex);o.splice(v,1),n.deleteBuffer(s[y.id]),delete s[y.id],delete r[y.id]}function p(){for(let _ in s)n.deleteBuffer(s[_]);o=[],s={},r={}}return{bind:c,update:l,dispose:p}}var vl=class{constructor(t={}){let{canvas:e=_0(),context:i=null,depth:s=!0,stencil:r=!1,alpha:o=!1,antialias:a=!1,premultipliedAlpha:c=!0,preserveDrawingBuffer:l=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:f=!1}=t;this.isWebGLRenderer=!0;let d;if(i!==null){if(typeof WebGLRenderingContext<"u"&&i instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");d=i.getContextAttributes().alpha}else d=o;let g=new Uint32Array(4),x=new Int32Array(4),m=null,p=null,_=[],y=[];this.domElement=e,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=Ri,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let v=this,w=!1;this._outputColorSpace=vn;let S=0,E=0,R=null,b=-1,M=null,A=new ie,L=new ie,D=null,k=new Qt(0),U=0,z=e.width,V=e.height,N=1,X=null,it=null,xt=new ie(0,0,z,V),bt=new ie(0,0,z,V),It=!1,Xt=new wo,Nt=!1,j=!1,rt=new Le,q=new H,et=new ie,st={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},dt=!1;function vt(){return R===null?N:1}let I=i;function ot(C,B){return e.getContext(C,B)}try{let C={alpha:!0,depth:s,stencil:r,antialias:a,premultipliedAlpha:c,preserveDrawingBuffer:l,powerPreference:h,failIfMajorPerformanceCaveat:u};if("setAttribute"in e&&e.setAttribute("data-engine",`three.js r${"180"}`),e.addEventListener("webglcontextlost",yt,!1),e.addEventListener("webglcontextrestored",zt,!1),e.addEventListener("webglcontextcreationerror",mt,!1),I===null){let B="webgl2";if(I=ot(B,C),I===null)throw ot(B)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}}catch(C){throw console.error("THREE.WebGLRenderer: "+C.message),C}let nt,lt,Q,_t,ht,Et,Zt,te,P,T,W,tt,at,Z,Tt,ut,Pt,Dt,ft,Mt,Ot,kt,wt,qt;function F(){nt=new Ny(I),nt.init(),kt=new m_(I,nt),lt=new Py(I,nt,t,kt),Q=new d_(I,nt),lt.reversedDepthBuffer&&f&&Q.buffers.depth.setReversed(!0),_t=new Vy(I),ht=new t_,Et=new p_(I,nt,Q,ht,lt,kt,_t),Zt=new Dy(v),te=new Fy(v),P=new Yg(I),wt=new Ry(I,P),T=new Oy(I,P,_t,wt),W=new Gy(I,T,P,_t),ft=new Hy(I,lt,Et),ut=new Ly(ht),tt=new Q2(v,Zt,te,nt,lt,wt,ut),at=new y_(v,ht),Z=new n_,Tt=new c_(nt),Dt=new Cy(v,Zt,te,Q,W,d,c),Pt=new u_(v,W,lt),qt=new __(I,_t,lt,Q),Mt=new Iy(I,nt,_t),Ot=new By(I,nt,_t),_t.programs=tt.programs,v.capabilities=lt,v.extensions=nt,v.properties=ht,v.renderLists=Z,v.shadowMap=Pt,v.state=Q,v.info=_t}F();let pt=new Xu(v,I);this.xr=pt,this.getContext=function(){return I},this.getContextAttributes=function(){return I.getContextAttributes()},this.forceContextLoss=function(){let C=nt.get("WEBGL_lose_context");C&&C.loseContext()},this.forceContextRestore=function(){let C=nt.get("WEBGL_lose_context");C&&C.restoreContext()},this.getPixelRatio=function(){return N},this.setPixelRatio=function(C){C!==void 0&&(N=C,this.setSize(z,V,!1))},this.getSize=function(C){return C.set(z,V)},this.setSize=function(C,B,Y=!0){if(pt.isPresenting){console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");return}z=C,V=B,e.width=Math.floor(C*N),e.height=Math.floor(B*N),Y===!0&&(e.style.width=C+"px",e.style.height=B+"px"),this.setViewport(0,0,C,B)},this.getDrawingBufferSize=function(C){return C.set(z*N,V*N).floor()},this.setDrawingBufferSize=function(C,B,Y){z=C,V=B,N=Y,e.width=Math.floor(C*Y),e.height=Math.floor(B*Y),this.setViewport(0,0,C,B)},this.getCurrentViewport=function(C){return C.copy(A)},this.getViewport=function(C){return C.copy(xt)},this.setViewport=function(C,B,Y,J){C.isVector4?xt.set(C.x,C.y,C.z,C.w):xt.set(C,B,Y,J),Q.viewport(A.copy(xt).multiplyScalar(N).round())},this.getScissor=function(C){return C.copy(bt)},this.setScissor=function(C,B,Y,J){C.isVector4?bt.set(C.x,C.y,C.z,C.w):bt.set(C,B,Y,J),Q.scissor(L.copy(bt).multiplyScalar(N).round())},this.getScissorTest=function(){return It},this.setScissorTest=function(C){Q.setScissorTest(It=C)},this.setOpaqueSort=function(C){X=C},this.setTransparentSort=function(C){it=C},this.getClearColor=function(C){return C.copy(Dt.getClearColor())},this.setClearColor=function(){Dt.setClearColor(...arguments)},this.getClearAlpha=function(){return Dt.getClearAlpha()},this.setClearAlpha=function(){Dt.setClearAlpha(...arguments)},this.clear=function(C=!0,B=!0,Y=!0){let J=0;if(C){let G=!1;if(R!==null){let gt=R.texture.format;G=gt===Oc||gt===Nc||gt===Fc}if(G){let gt=R.texture.type,Ct=gt===Dn||gt===es||gt===Tr||gt===Ar||gt===zc||gt===Uc,Ut=Dt.getClearColor(),Lt=Dt.getClearAlpha(),Ht=Ut.r,Gt=Ut.g,Bt=Ut.b;Ct?(g[0]=Ht,g[1]=Gt,g[2]=Bt,g[3]=Lt,I.clearBufferuiv(I.COLOR,0,g)):(x[0]=Ht,x[1]=Gt,x[2]=Bt,x[3]=Lt,I.clearBufferiv(I.COLOR,0,x))}else J|=I.COLOR_BUFFER_BIT}B&&(J|=I.DEPTH_BUFFER_BIT),Y&&(J|=I.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),I.clear(J)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){e.removeEventListener("webglcontextlost",yt,!1),e.removeEventListener("webglcontextrestored",zt,!1),e.removeEventListener("webglcontextcreationerror",mt,!1),Dt.dispose(),Z.dispose(),Tt.dispose(),ht.dispose(),Zt.dispose(),te.dispose(),W.dispose(),wt.dispose(),qt.dispose(),tt.dispose(),pt.dispose(),pt.removeEventListener("sessionstart",Jn),pt.removeEventListener("sessionend",Lf),hs.stop()};function yt(C){C.preventDefault(),console.log("THREE.WebGLRenderer: Context Lost."),w=!0}function zt(){console.log("THREE.WebGLRenderer: Context Restored."),w=!1;let C=_t.autoReset,B=Pt.enabled,Y=Pt.autoUpdate,J=Pt.needsUpdate,G=Pt.type;F(),_t.autoReset=C,Pt.enabled=B,Pt.autoUpdate=Y,Pt.needsUpdate=J,Pt.type=G}function mt(C){console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ",C.statusMessage)}function ct(C){let B=C.target;B.removeEventListener("dispose",ct),Ft(B)}function Ft(C){Yt(C),ht.remove(C)}function Yt(C){let B=ht.get(C).programs;B!==void 0&&(B.forEach(function(Y){tt.releaseProgram(Y)}),C.isShaderMaterial&&tt.releaseShaderCache(C))}this.renderBufferDirect=function(C,B,Y,J,G,gt){B===null&&(B=st);let Ct=G.isMesh&&G.matrixWorld.determinant()<0,Ut=c1(C,B,Y,J,G);Q.setMaterial(J,Ct);let Lt=Y.index,Ht=1;if(J.wireframe===!0){if(Lt=T.getWireframeAttribute(Y),Lt===void 0)return;Ht=2}let Gt=Y.drawRange,Bt=Y.attributes.position,ee=Gt.start*Ht,pe=(Gt.start+Gt.count)*Ht;gt!==null&&(ee=Math.max(ee,gt.start*Ht),pe=Math.min(pe,(gt.start+gt.count)*Ht)),Lt!==null?(ee=Math.max(ee,0),pe=Math.min(pe,Lt.count)):Bt!=null&&(ee=Math.max(ee,0),pe=Math.min(pe,Bt.count));let Ee=pe-ee;if(Ee<0||Ee===1/0)return;wt.setup(G,J,Ut,Y,Lt);let Me,ge=Mt;if(Lt!==null&&(Me=P.get(Lt),ge=Ot,ge.setIndex(Me)),G.isMesh)J.wireframe===!0?(Q.setLineWidth(J.wireframeLinewidth*vt()),ge.setMode(I.LINES)):ge.setMode(I.TRIANGLES);else if(G.isLine){let Vt=J.linewidth;Vt===void 0&&(Vt=1),Q.setLineWidth(Vt*vt()),G.isLineSegments?ge.setMode(I.LINES):G.isLineLoop?ge.setMode(I.LINE_LOOP):ge.setMode(I.LINE_STRIP)}else G.isPoints?ge.setMode(I.POINTS):G.isSprite&&ge.setMode(I.TRIANGLES);if(G.isBatchedMesh)if(G._multiDrawInstances!==null)_r("THREE.WebGLRenderer: renderMultiDrawInstances has been deprecated and will be removed in r184. Append to renderMultiDraw arguments and use indirection."),ge.renderMultiDrawInstances(G._multiDrawStarts,G._multiDrawCounts,G._multiDrawCount,G._multiDrawInstances);else if(nt.get("WEBGL_multi_draw"))ge.renderMultiDraw(G._multiDrawStarts,G._multiDrawCounts,G._multiDrawCount);else{let Vt=G._multiDrawStarts,we=G._multiDrawCounts,oe=G._multiDrawCount,un=Lt?P.get(Lt).bytesPerElement:1,Xs=ht.get(J).currentProgram.getUniforms();for(let fn=0;fn<oe;fn++)Xs.setValue(I,"_gl_DrawID",fn),ge.render(Vt[fn]/un,we[fn])}else if(G.isInstancedMesh)ge.renderInstances(ee,Ee,G.count);else if(Y.isInstancedBufferGeometry){let Vt=Y._maxInstanceCount!==void 0?Y._maxInstanceCount:1/0,we=Math.min(Y.instanceCount,Vt);ge.renderInstances(ee,Ee,we)}else ge.render(ee,Ee)};function _e(C,B,Y){C.transparent===!0&&C.side===an&&C.forceSinglePass===!1?(C.side=je,C.needsUpdate=!0,Ko(C,B,Y),C.side=wi,C.needsUpdate=!0,Ko(C,B,Y),C.side=an):Ko(C,B,Y)}this.compile=function(C,B,Y=null){Y===null&&(Y=C),p=Tt.get(Y),p.init(B),y.push(p),Y.traverseVisible(function(G){G.isLight&&G.layers.test(B.layers)&&(p.pushLight(G),G.castShadow&&p.pushShadow(G))}),C!==Y&&C.traverseVisible(function(G){G.isLight&&G.layers.test(B.layers)&&(p.pushLight(G),G.castShadow&&p.pushShadow(G))}),p.setupLights();let J=new Set;return C.traverse(function(G){if(!(G.isMesh||G.isPoints||G.isLine||G.isSprite))return;let gt=G.material;if(gt)if(Array.isArray(gt))for(let Ct=0;Ct<gt.length;Ct++){let Ut=gt[Ct];_e(Ut,Y,G),J.add(Ut)}else _e(gt,Y,G),J.add(gt)}),p=y.pop(),J},this.compileAsync=function(C,B,Y=null){let J=this.compile(C,B,Y);return new Promise(G=>{function gt(){if(J.forEach(function(Ct){ht.get(Ct).currentProgram.isReady()&&J.delete(Ct)}),J.size===0){G(C);return}setTimeout(gt,10)}nt.get("KHR_parallel_shader_compile")!==null?gt():setTimeout(gt,10)})};let he=null;function li(C){he&&he(C)}function Jn(){hs.stop()}function Lf(){hs.start()}let hs=new Z0;hs.setAnimationLoop(li),typeof self<"u"&&hs.setContext(self),this.setAnimationLoop=function(C){he=C,pt.setAnimationLoop(C),C===null?hs.stop():hs.start()},pt.addEventListener("sessionstart",Jn),pt.addEventListener("sessionend",Lf),this.render=function(C,B){if(B!==void 0&&B.isCamera!==!0){console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(w===!0)return;if(C.matrixWorldAutoUpdate===!0&&C.updateMatrixWorld(),B.parent===null&&B.matrixWorldAutoUpdate===!0&&B.updateMatrixWorld(),pt.enabled===!0&&pt.isPresenting===!0&&(pt.cameraAutoUpdate===!0&&pt.updateCamera(B),B=pt.getCamera()),C.isScene===!0&&C.onBeforeRender(v,C,B,R),p=Tt.get(C,y.length),p.init(B),y.push(p),rt.multiplyMatrices(B.projectionMatrix,B.matrixWorldInverse),Xt.setFromProjectionMatrix(rt,Vn,B.reversedDepth),j=this.localClippingEnabled,Nt=ut.init(this.clippingPlanes,j),m=Z.get(C,_.length),m.init(),_.push(m),pt.enabled===!0&&pt.isPresenting===!0){let gt=v.xr.getDepthSensingMesh();gt!==null&&th(gt,B,-1/0,v.sortObjects)}th(C,B,0,v.sortObjects),m.finish(),v.sortObjects===!0&&m.sort(X,it),dt=pt.enabled===!1||pt.isPresenting===!1||pt.hasDepthSensing()===!1,dt&&Dt.addToRenderList(m,C),this.info.render.frame++,Nt===!0&&ut.beginShadows();let Y=p.state.shadowsArray;Pt.render(Y,C,B),Nt===!0&&ut.endShadows(),this.info.autoReset===!0&&this.info.reset();let J=m.opaque,G=m.transmissive;if(p.setupLights(),B.isArrayCamera){let gt=B.cameras;if(G.length>0)for(let Ct=0,Ut=gt.length;Ct<Ut;Ct++){let Lt=gt[Ct];kf(J,G,C,Lt)}dt&&Dt.render(C);for(let Ct=0,Ut=gt.length;Ct<Ut;Ct++){let Lt=gt[Ct];Df(m,C,Lt,Lt.viewport)}}else G.length>0&&kf(J,G,C,B),dt&&Dt.render(C),Df(m,C,B);R!==null&&E===0&&(Et.updateMultisampleRenderTarget(R),Et.updateRenderTargetMipmap(R)),C.isScene===!0&&C.onAfterRender(v,C,B),wt.resetDefaultState(),b=-1,M=null,y.pop(),y.length>0?(p=y[y.length-1],Nt===!0&&ut.setGlobalState(v.clippingPlanes,p.state.camera)):p=null,_.pop(),_.length>0?m=_[_.length-1]:m=null};function th(C,B,Y,J){if(C.visible===!1)return;if(C.layers.test(B.layers)){if(C.isGroup)Y=C.renderOrder;else if(C.isLOD)C.autoUpdate===!0&&C.update(B);else if(C.isLight)p.pushLight(C),C.castShadow&&p.pushShadow(C);else if(C.isSprite){if(!C.frustumCulled||Xt.intersectsSprite(C)){J&&et.setFromMatrixPosition(C.matrixWorld).applyMatrix4(rt);let Ct=W.update(C),Ut=C.material;Ut.visible&&m.push(C,Ct,Ut,Y,et.z,null)}}else if((C.isMesh||C.isLine||C.isPoints)&&(!C.frustumCulled||Xt.intersectsObject(C))){let Ct=W.update(C),Ut=C.material;if(J&&(C.boundingSphere!==void 0?(C.boundingSphere===null&&C.computeBoundingSphere(),et.copy(C.boundingSphere.center)):(Ct.boundingSphere===null&&Ct.computeBoundingSphere(),et.copy(Ct.boundingSphere.center)),et.applyMatrix4(C.matrixWorld).applyMatrix4(rt)),Array.isArray(Ut)){let Lt=Ct.groups;for(let Ht=0,Gt=Lt.length;Ht<Gt;Ht++){let Bt=Lt[Ht],ee=Ut[Bt.materialIndex];ee&&ee.visible&&m.push(C,Ct,ee,Y,et.z,Bt)}}else Ut.visible&&m.push(C,Ct,Ut,Y,et.z,null)}}let gt=C.children;for(let Ct=0,Ut=gt.length;Ct<Ut;Ct++)th(gt[Ct],B,Y,J)}function Df(C,B,Y,J){let G=C.opaque,gt=C.transmissive,Ct=C.transparent;p.setupLightsView(Y),Nt===!0&&ut.setGlobalState(v.clippingPlanes,Y),J&&Q.viewport(A.copy(J)),G.length>0&&$o(G,B,Y),gt.length>0&&$o(gt,B,Y),Ct.length>0&&$o(Ct,B,Y),Q.buffers.depth.setTest(!0),Q.buffers.depth.setMask(!0),Q.buffers.color.setMask(!0),Q.setPolygonOffset(!1)}function kf(C,B,Y,J){if((Y.isScene===!0?Y.overrideMaterial:null)!==null)return;p.state.transmissionRenderTarget[J.id]===void 0&&(p.state.transmissionRenderTarget[J.id]=new ei(1,1,{generateMipmaps:!0,type:nt.has("EXT_color_buffer_half_float")||nt.has("EXT_color_buffer_float")?Er:Dn,minFilter:ii,samples:4,stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:re.workingColorSpace}));let gt=p.state.transmissionRenderTarget[J.id],Ct=J.viewport||A;gt.setSize(Ct.z*v.transmissionResolutionScale,Ct.w*v.transmissionResolutionScale);let Ut=v.getRenderTarget(),Lt=v.getActiveCubeFace(),Ht=v.getActiveMipmapLevel();v.setRenderTarget(gt),v.getClearColor(k),U=v.getClearAlpha(),U<1&&v.setClearColor(16777215,.5),v.clear(),dt&&Dt.render(Y);let Gt=v.toneMapping;v.toneMapping=Ri;let Bt=J.viewport;if(J.viewport!==void 0&&(J.viewport=void 0),p.setupLightsView(J),Nt===!0&&ut.setGlobalState(v.clippingPlanes,J),$o(C,Y,J),Et.updateMultisampleRenderTarget(gt),Et.updateRenderTargetMipmap(gt),nt.has("WEBGL_multisampled_render_to_texture")===!1){let ee=!1;for(let pe=0,Ee=B.length;pe<Ee;pe++){let Me=B[pe],ge=Me.object,Vt=Me.geometry,we=Me.material,oe=Me.group;if(we.side===an&&ge.layers.test(J.layers)){let un=we.side;we.side=je,we.needsUpdate=!0,zf(ge,Y,J,Vt,we,oe),we.side=un,we.needsUpdate=!0,ee=!0}}ee===!0&&(Et.updateMultisampleRenderTarget(gt),Et.updateRenderTargetMipmap(gt))}v.setRenderTarget(Ut,Lt,Ht),v.setClearColor(k,U),Bt!==void 0&&(J.viewport=Bt),v.toneMapping=Gt}function $o(C,B,Y){let J=B.isScene===!0?B.overrideMaterial:null;for(let G=0,gt=C.length;G<gt;G++){let Ct=C[G],Ut=Ct.object,Lt=Ct.geometry,Ht=Ct.group,Gt=Ct.material;Gt.allowOverride===!0&&J!==null&&(Gt=J),Ut.layers.test(Y.layers)&&zf(Ut,B,Y,Lt,Gt,Ht)}}function zf(C,B,Y,J,G,gt){C.onBeforeRender(v,B,Y,J,G,gt),C.modelViewMatrix.multiplyMatrices(Y.matrixWorldInverse,C.matrixWorld),C.normalMatrix.getNormalMatrix(C.modelViewMatrix),G.onBeforeRender(v,B,Y,J,C,gt),G.transparent===!0&&G.side===an&&G.forceSinglePass===!1?(G.side=je,G.needsUpdate=!0,v.renderBufferDirect(Y,B,J,G,C,gt),G.side=wi,G.needsUpdate=!0,v.renderBufferDirect(Y,B,J,G,C,gt),G.side=an):v.renderBufferDirect(Y,B,J,G,C,gt),C.onAfterRender(v,B,Y,J,G,gt)}function Ko(C,B,Y){B.isScene!==!0&&(B=st);let J=ht.get(C),G=p.state.lights,gt=p.state.shadowsArray,Ct=G.state.version,Ut=tt.getParameters(C,G.state,gt,B,Y),Lt=tt.getProgramCacheKey(Ut),Ht=J.programs;J.environment=C.isMeshStandardMaterial?B.environment:null,J.fog=B.fog,J.envMap=(C.isMeshStandardMaterial?te:Zt).get(C.envMap||J.environment),J.envMapRotation=J.environment!==null&&C.envMap===null?B.environmentRotation:C.envMapRotation,Ht===void 0&&(C.addEventListener("dispose",ct),Ht=new Map,J.programs=Ht);let Gt=Ht.get(Lt);if(Gt!==void 0){if(J.currentProgram===Gt&&J.lightsStateVersion===Ct)return Ff(C,Ut),Gt}else Ut.uniforms=tt.getUniforms(C),C.onBeforeCompile(Ut,v),Gt=tt.acquireProgram(Ut,Lt),Ht.set(Lt,Gt),J.uniforms=Ut.uniforms;let Bt=J.uniforms;return(!C.isShaderMaterial&&!C.isRawShaderMaterial||C.clipping===!0)&&(Bt.clippingPlanes=ut.uniform),Ff(C,Ut),J.needsLights=h1(C),J.lightsStateVersion=Ct,J.needsLights&&(Bt.ambientLightColor.value=G.state.ambient,Bt.lightProbe.value=G.state.probe,Bt.directionalLights.value=G.state.directional,Bt.directionalLightShadows.value=G.state.directionalShadow,Bt.spotLights.value=G.state.spot,Bt.spotLightShadows.value=G.state.spotShadow,Bt.rectAreaLights.value=G.state.rectArea,Bt.ltc_1.value=G.state.rectAreaLTC1,Bt.ltc_2.value=G.state.rectAreaLTC2,Bt.pointLights.value=G.state.point,Bt.pointLightShadows.value=G.state.pointShadow,Bt.hemisphereLights.value=G.state.hemi,Bt.directionalShadowMap.value=G.state.directionalShadowMap,Bt.directionalShadowMatrix.value=G.state.directionalShadowMatrix,Bt.spotShadowMap.value=G.state.spotShadowMap,Bt.spotLightMatrix.value=G.state.spotLightMatrix,Bt.spotLightMap.value=G.state.spotLightMap,Bt.pointShadowMap.value=G.state.pointShadowMap,Bt.pointShadowMatrix.value=G.state.pointShadowMatrix),J.currentProgram=Gt,J.uniformsList=null,Gt}function Uf(C){if(C.uniformsList===null){let B=C.currentProgram.getUniforms();C.uniformsList=Pr.seqWithValue(B.seq,C.uniforms)}return C.uniformsList}function Ff(C,B){let Y=ht.get(C);Y.outputColorSpace=B.outputColorSpace,Y.batching=B.batching,Y.batchingColor=B.batchingColor,Y.instancing=B.instancing,Y.instancingColor=B.instancingColor,Y.instancingMorph=B.instancingMorph,Y.skinning=B.skinning,Y.morphTargets=B.morphTargets,Y.morphNormals=B.morphNormals,Y.morphColors=B.morphColors,Y.morphTargetsCount=B.morphTargetsCount,Y.numClippingPlanes=B.numClippingPlanes,Y.numIntersection=B.numClipIntersection,Y.vertexAlphas=B.vertexAlphas,Y.vertexTangents=B.vertexTangents,Y.toneMapping=B.toneMapping}function c1(C,B,Y,J,G){B.isScene!==!0&&(B=st),Et.resetTextureUnits();let gt=B.fog,Ct=J.isMeshStandardMaterial?B.environment:null,Ut=R===null?v.outputColorSpace:R.isXRRenderTarget===!0?R.texture.colorSpace:Es,Lt=(J.isMeshStandardMaterial?te:Zt).get(J.envMap||Ct),Ht=J.vertexColors===!0&&!!Y.attributes.color&&Y.attributes.color.itemSize===4,Gt=!!Y.attributes.tangent&&(!!J.normalMap||J.anisotropy>0),Bt=!!Y.morphAttributes.position,ee=!!Y.morphAttributes.normal,pe=!!Y.morphAttributes.color,Ee=Ri;J.toneMapped&&(R===null||R.isXRRenderTarget===!0)&&(Ee=v.toneMapping);let Me=Y.morphAttributes.position||Y.morphAttributes.normal||Y.morphAttributes.color,ge=Me!==void 0?Me.length:0,Vt=ht.get(J),we=p.state.lights;if(Nt===!0&&(j===!0||C!==M)){let Ze=C===M&&J.id===b;ut.setState(J,C,Ze)}let oe=!1;J.version===Vt.__version?(Vt.needsLights&&Vt.lightsStateVersion!==we.state.version||Vt.outputColorSpace!==Ut||G.isBatchedMesh&&Vt.batching===!1||!G.isBatchedMesh&&Vt.batching===!0||G.isBatchedMesh&&Vt.batchingColor===!0&&G.colorTexture===null||G.isBatchedMesh&&Vt.batchingColor===!1&&G.colorTexture!==null||G.isInstancedMesh&&Vt.instancing===!1||!G.isInstancedMesh&&Vt.instancing===!0||G.isSkinnedMesh&&Vt.skinning===!1||!G.isSkinnedMesh&&Vt.skinning===!0||G.isInstancedMesh&&Vt.instancingColor===!0&&G.instanceColor===null||G.isInstancedMesh&&Vt.instancingColor===!1&&G.instanceColor!==null||G.isInstancedMesh&&Vt.instancingMorph===!0&&G.morphTexture===null||G.isInstancedMesh&&Vt.instancingMorph===!1&&G.morphTexture!==null||Vt.envMap!==Lt||J.fog===!0&&Vt.fog!==gt||Vt.numClippingPlanes!==void 0&&(Vt.numClippingPlanes!==ut.numPlanes||Vt.numIntersection!==ut.numIntersection)||Vt.vertexAlphas!==Ht||Vt.vertexTangents!==Gt||Vt.morphTargets!==Bt||Vt.morphNormals!==ee||Vt.morphColors!==pe||Vt.toneMapping!==Ee||Vt.morphTargetsCount!==ge)&&(oe=!0):(oe=!0,Vt.__version=J.version);let un=Vt.currentProgram;oe===!0&&(un=Ko(J,B,G));let Xs=!1,fn=!1,Wr=!1,Se=un.getUniforms(),wn=Vt.uniforms;if(Q.useProgram(un.program)&&(Xs=!0,fn=!0,Wr=!0),J.id!==b&&(b=J.id,fn=!0),Xs||M!==C){Q.buffers.depth.getReversed()&&C.reversedDepth!==!0&&(C._reversedDepth=!0,C.updateProjectionMatrix()),Se.setValue(I,"projectionMatrix",C.projectionMatrix),Se.setValue(I,"viewMatrix",C.matrixWorldInverse);let en=Se.map.cameraPosition;en!==void 0&&en.setValue(I,q.setFromMatrixPosition(C.matrixWorld)),lt.logarithmicDepthBuffer&&Se.setValue(I,"logDepthBufFC",2/(Math.log(C.far+1)/Math.LN2)),(J.isMeshPhongMaterial||J.isMeshToonMaterial||J.isMeshLambertMaterial||J.isMeshBasicMaterial||J.isMeshStandardMaterial||J.isShaderMaterial)&&Se.setValue(I,"isOrthographic",C.isOrthographicCamera===!0),M!==C&&(M=C,fn=!0,Wr=!0)}if(G.isSkinnedMesh){Se.setOptional(I,G,"bindMatrix"),Se.setOptional(I,G,"bindMatrixInverse");let Ze=G.skeleton;Ze&&(Ze.boneTexture===null&&Ze.computeBoneTexture(),Se.setValue(I,"boneTexture",Ze.boneTexture,Et))}G.isBatchedMesh&&(Se.setOptional(I,G,"batchingTexture"),Se.setValue(I,"batchingTexture",G._matricesTexture,Et),Se.setOptional(I,G,"batchingIdTexture"),Se.setValue(I,"batchingIdTexture",G._indirectTexture,Et),Se.setOptional(I,G,"batchingColorTexture"),G._colorsTexture!==null&&Se.setValue(I,"batchingColorTexture",G._colorsTexture,Et));let Sn=Y.morphAttributes;if((Sn.position!==void 0||Sn.normal!==void 0||Sn.color!==void 0)&&ft.update(G,Y,un),(fn||Vt.receiveShadow!==G.receiveShadow)&&(Vt.receiveShadow=G.receiveShadow,Se.setValue(I,"receiveShadow",G.receiveShadow)),J.isMeshGouraudMaterial&&J.envMap!==null&&(wn.envMap.value=Lt,wn.flipEnvMap.value=Lt.isCubeTexture&&Lt.isRenderTargetTexture===!1?-1:1),J.isMeshStandardMaterial&&J.envMap===null&&B.environment!==null&&(wn.envMapIntensity.value=B.environmentIntensity),fn&&(Se.setValue(I,"toneMappingExposure",v.toneMappingExposure),Vt.needsLights&&l1(wn,Wr),gt&&J.fog===!0&&at.refreshFogUniforms(wn,gt),at.refreshMaterialUniforms(wn,J,N,V,p.state.transmissionRenderTarget[C.id]),Pr.upload(I,Uf(Vt),wn,Et)),J.isShaderMaterial&&J.uniformsNeedUpdate===!0&&(Pr.upload(I,Uf(Vt),wn,Et),J.uniformsNeedUpdate=!1),J.isSpriteMaterial&&Se.setValue(I,"center",G.center),Se.setValue(I,"modelViewMatrix",G.modelViewMatrix),Se.setValue(I,"normalMatrix",G.normalMatrix),Se.setValue(I,"modelMatrix",G.matrixWorld),J.isShaderMaterial||J.isRawShaderMaterial){let Ze=J.uniformsGroups;for(let en=0,eh=Ze.length;en<eh;en++){let us=Ze[en];qt.update(us,un),qt.bind(us,un)}}return un}function l1(C,B){C.ambientLightColor.needsUpdate=B,C.lightProbe.needsUpdate=B,C.directionalLights.needsUpdate=B,C.directionalLightShadows.needsUpdate=B,C.pointLights.needsUpdate=B,C.pointLightShadows.needsUpdate=B,C.spotLights.needsUpdate=B,C.spotLightShadows.needsUpdate=B,C.rectAreaLights.needsUpdate=B,C.hemisphereLights.needsUpdate=B}function h1(C){return C.isMeshLambertMaterial||C.isMeshToonMaterial||C.isMeshPhongMaterial||C.isMeshStandardMaterial||C.isShadowMaterial||C.isShaderMaterial&&C.lights===!0}this.getActiveCubeFace=function(){return S},this.getActiveMipmapLevel=function(){return E},this.getRenderTarget=function(){return R},this.setRenderTargetTextures=function(C,B,Y){let J=ht.get(C);J.__autoAllocateDepthBuffer=C.resolveDepthBuffer===!1,J.__autoAllocateDepthBuffer===!1&&(J.__useRenderToTexture=!1),ht.get(C.texture).__webglTexture=B,ht.get(C.depthTexture).__webglTexture=J.__autoAllocateDepthBuffer?void 0:Y,J.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(C,B){let Y=ht.get(C);Y.__webglFramebuffer=B,Y.__useDefaultFramebuffer=B===void 0};let u1=I.createFramebuffer();this.setRenderTarget=function(C,B=0,Y=0){R=C,S=B,E=Y;let J=!0,G=null,gt=!1,Ct=!1;if(C){let Lt=ht.get(C);if(Lt.__useDefaultFramebuffer!==void 0)Q.bindFramebuffer(I.FRAMEBUFFER,null),J=!1;else if(Lt.__webglFramebuffer===void 0)Et.setupRenderTarget(C);else if(Lt.__hasExternalTextures)Et.rebindTextures(C,ht.get(C.texture).__webglTexture,ht.get(C.depthTexture).__webglTexture);else if(C.depthBuffer){let Bt=C.depthTexture;if(Lt.__boundDepthTexture!==Bt){if(Bt!==null&&ht.has(Bt)&&(C.width!==Bt.image.width||C.height!==Bt.image.height))throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");Et.setupDepthRenderbuffer(C)}}let Ht=C.texture;(Ht.isData3DTexture||Ht.isDataArrayTexture||Ht.isCompressedArrayTexture)&&(Ct=!0);let Gt=ht.get(C).__webglFramebuffer;C.isWebGLCubeRenderTarget?(Array.isArray(Gt[B])?G=Gt[B][Y]:G=Gt[B],gt=!0):C.samples>0&&Et.useMultisampledRTT(C)===!1?G=ht.get(C).__webglMultisampledFramebuffer:Array.isArray(Gt)?G=Gt[Y]:G=Gt,A.copy(C.viewport),L.copy(C.scissor),D=C.scissorTest}else A.copy(xt).multiplyScalar(N).floor(),L.copy(bt).multiplyScalar(N).floor(),D=It;if(Y!==0&&(G=u1),Q.bindFramebuffer(I.FRAMEBUFFER,G)&&J&&Q.drawBuffers(C,G),Q.viewport(A),Q.scissor(L),Q.setScissorTest(D),gt){let Lt=ht.get(C.texture);I.framebufferTexture2D(I.FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_CUBE_MAP_POSITIVE_X+B,Lt.__webglTexture,Y)}else if(Ct){let Lt=B;for(let Ht=0;Ht<C.textures.length;Ht++){let Gt=ht.get(C.textures[Ht]);I.framebufferTextureLayer(I.FRAMEBUFFER,I.COLOR_ATTACHMENT0+Ht,Gt.__webglTexture,Y,Lt)}}else if(C!==null&&Y!==0){let Lt=ht.get(C.texture);I.framebufferTexture2D(I.FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_2D,Lt.__webglTexture,Y)}b=-1},this.readRenderTargetPixels=function(C,B,Y,J,G,gt,Ct,Ut=0){if(!(C&&C.isWebGLRenderTarget)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let Lt=ht.get(C).__webglFramebuffer;if(C.isWebGLCubeRenderTarget&&Ct!==void 0&&(Lt=Lt[Ct]),Lt){Q.bindFramebuffer(I.FRAMEBUFFER,Lt);try{let Ht=C.textures[Ut],Gt=Ht.format,Bt=Ht.type;if(!lt.textureFormatReadable(Gt)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(!lt.textureTypeReadable(Bt)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}B>=0&&B<=C.width-J&&Y>=0&&Y<=C.height-G&&(C.textures.length>1&&I.readBuffer(I.COLOR_ATTACHMENT0+Ut),I.readPixels(B,Y,J,G,kt.convert(Gt),kt.convert(Bt),gt))}finally{let Ht=R!==null?ht.get(R).__webglFramebuffer:null;Q.bindFramebuffer(I.FRAMEBUFFER,Ht)}}},this.readRenderTargetPixelsAsync=async function(C,B,Y,J,G,gt,Ct,Ut=0){if(!(C&&C.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let Lt=ht.get(C).__webglFramebuffer;if(C.isWebGLCubeRenderTarget&&Ct!==void 0&&(Lt=Lt[Ct]),Lt)if(B>=0&&B<=C.width-J&&Y>=0&&Y<=C.height-G){Q.bindFramebuffer(I.FRAMEBUFFER,Lt);let Ht=C.textures[Ut],Gt=Ht.format,Bt=Ht.type;if(!lt.textureFormatReadable(Gt))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!lt.textureTypeReadable(Bt))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let ee=I.createBuffer();I.bindBuffer(I.PIXEL_PACK_BUFFER,ee),I.bufferData(I.PIXEL_PACK_BUFFER,gt.byteLength,I.STREAM_READ),C.textures.length>1&&I.readBuffer(I.COLOR_ATTACHMENT0+Ut),I.readPixels(B,Y,J,G,kt.convert(Gt),kt.convert(Bt),0);let pe=R!==null?ht.get(R).__webglFramebuffer:null;Q.bindFramebuffer(I.FRAMEBUFFER,pe);let Ee=I.fenceSync(I.SYNC_GPU_COMMANDS_COMPLETE,0);return I.flush(),await M0(I,Ee,4),I.bindBuffer(I.PIXEL_PACK_BUFFER,ee),I.getBufferSubData(I.PIXEL_PACK_BUFFER,0,gt),I.deleteBuffer(ee),I.deleteSync(Ee),gt}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(C,B=null,Y=0){let J=Math.pow(2,-Y),G=Math.floor(C.image.width*J),gt=Math.floor(C.image.height*J),Ct=B!==null?B.x:0,Ut=B!==null?B.y:0;Et.setTexture2D(C,0),I.copyTexSubImage2D(I.TEXTURE_2D,Y,0,0,Ct,Ut,G,gt),Q.unbindTexture()};let f1=I.createFramebuffer(),d1=I.createFramebuffer();this.copyTextureToTexture=function(C,B,Y=null,J=null,G=0,gt=null){gt===null&&(G!==0?(_r("WebGLRenderer: copyTextureToTexture function signature has changed to support src and dst mipmap levels."),gt=G,G=0):gt=0);let Ct,Ut,Lt,Ht,Gt,Bt,ee,pe,Ee,Me=C.isCompressedTexture?C.mipmaps[gt]:C.image;if(Y!==null)Ct=Y.max.x-Y.min.x,Ut=Y.max.y-Y.min.y,Lt=Y.isBox3?Y.max.z-Y.min.z:1,Ht=Y.min.x,Gt=Y.min.y,Bt=Y.isBox3?Y.min.z:0;else{let Sn=Math.pow(2,-G);Ct=Math.floor(Me.width*Sn),Ut=Math.floor(Me.height*Sn),C.isDataArrayTexture?Lt=Me.depth:C.isData3DTexture?Lt=Math.floor(Me.depth*Sn):Lt=1,Ht=0,Gt=0,Bt=0}J!==null?(ee=J.x,pe=J.y,Ee=J.z):(ee=0,pe=0,Ee=0);let ge=kt.convert(B.format),Vt=kt.convert(B.type),we;B.isData3DTexture?(Et.setTexture3D(B,0),we=I.TEXTURE_3D):B.isDataArrayTexture||B.isCompressedArrayTexture?(Et.setTexture2DArray(B,0),we=I.TEXTURE_2D_ARRAY):(Et.setTexture2D(B,0),we=I.TEXTURE_2D),I.pixelStorei(I.UNPACK_FLIP_Y_WEBGL,B.flipY),I.pixelStorei(I.UNPACK_PREMULTIPLY_ALPHA_WEBGL,B.premultiplyAlpha),I.pixelStorei(I.UNPACK_ALIGNMENT,B.unpackAlignment);let oe=I.getParameter(I.UNPACK_ROW_LENGTH),un=I.getParameter(I.UNPACK_IMAGE_HEIGHT),Xs=I.getParameter(I.UNPACK_SKIP_PIXELS),fn=I.getParameter(I.UNPACK_SKIP_ROWS),Wr=I.getParameter(I.UNPACK_SKIP_IMAGES);I.pixelStorei(I.UNPACK_ROW_LENGTH,Me.width),I.pixelStorei(I.UNPACK_IMAGE_HEIGHT,Me.height),I.pixelStorei(I.UNPACK_SKIP_PIXELS,Ht),I.pixelStorei(I.UNPACK_SKIP_ROWS,Gt),I.pixelStorei(I.UNPACK_SKIP_IMAGES,Bt);let Se=C.isDataArrayTexture||C.isData3DTexture,wn=B.isDataArrayTexture||B.isData3DTexture;if(C.isDepthTexture){let Sn=ht.get(C),Ze=ht.get(B),en=ht.get(Sn.__renderTarget),eh=ht.get(Ze.__renderTarget);Q.bindFramebuffer(I.READ_FRAMEBUFFER,en.__webglFramebuffer),Q.bindFramebuffer(I.DRAW_FRAMEBUFFER,eh.__webglFramebuffer);for(let us=0;us<Lt;us++)Se&&(I.framebufferTextureLayer(I.READ_FRAMEBUFFER,I.COLOR_ATTACHMENT0,ht.get(C).__webglTexture,G,Bt+us),I.framebufferTextureLayer(I.DRAW_FRAMEBUFFER,I.COLOR_ATTACHMENT0,ht.get(B).__webglTexture,gt,Ee+us)),I.blitFramebuffer(Ht,Gt,Ct,Ut,ee,pe,Ct,Ut,I.DEPTH_BUFFER_BIT,I.NEAREST);Q.bindFramebuffer(I.READ_FRAMEBUFFER,null),Q.bindFramebuffer(I.DRAW_FRAMEBUFFER,null)}else if(G!==0||C.isRenderTargetTexture||ht.has(C)){let Sn=ht.get(C),Ze=ht.get(B);Q.bindFramebuffer(I.READ_FRAMEBUFFER,f1),Q.bindFramebuffer(I.DRAW_FRAMEBUFFER,d1);for(let en=0;en<Lt;en++)Se?I.framebufferTextureLayer(I.READ_FRAMEBUFFER,I.COLOR_ATTACHMENT0,Sn.__webglTexture,G,Bt+en):I.framebufferTexture2D(I.READ_FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_2D,Sn.__webglTexture,G),wn?I.framebufferTextureLayer(I.DRAW_FRAMEBUFFER,I.COLOR_ATTACHMENT0,Ze.__webglTexture,gt,Ee+en):I.framebufferTexture2D(I.DRAW_FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_2D,Ze.__webglTexture,gt),G!==0?I.blitFramebuffer(Ht,Gt,Ct,Ut,ee,pe,Ct,Ut,I.COLOR_BUFFER_BIT,I.NEAREST):wn?I.copyTexSubImage3D(we,gt,ee,pe,Ee+en,Ht,Gt,Ct,Ut):I.copyTexSubImage2D(we,gt,ee,pe,Ht,Gt,Ct,Ut);Q.bindFramebuffer(I.READ_FRAMEBUFFER,null),Q.bindFramebuffer(I.DRAW_FRAMEBUFFER,null)}else wn?C.isDataTexture||C.isData3DTexture?I.texSubImage3D(we,gt,ee,pe,Ee,Ct,Ut,Lt,ge,Vt,Me.data):B.isCompressedArrayTexture?I.compressedTexSubImage3D(we,gt,ee,pe,Ee,Ct,Ut,Lt,ge,Me.data):I.texSubImage3D(we,gt,ee,pe,Ee,Ct,Ut,Lt,ge,Vt,Me):C.isDataTexture?I.texSubImage2D(I.TEXTURE_2D,gt,ee,pe,Ct,Ut,ge,Vt,Me.data):C.isCompressedTexture?I.compressedTexSubImage2D(I.TEXTURE_2D,gt,ee,pe,Me.width,Me.height,ge,Me.data):I.texSubImage2D(I.TEXTURE_2D,gt,ee,pe,Ct,Ut,ge,Vt,Me);I.pixelStorei(I.UNPACK_ROW_LENGTH,oe),I.pixelStorei(I.UNPACK_IMAGE_HEIGHT,un),I.pixelStorei(I.UNPACK_SKIP_PIXELS,Xs),I.pixelStorei(I.UNPACK_SKIP_ROWS,fn),I.pixelStorei(I.UNPACK_SKIP_IMAGES,Wr),gt===0&&B.generateMipmaps&&I.generateMipmap(we),Q.unbindTexture()},this.initRenderTarget=function(C){ht.get(C).__webglFramebuffer===void 0&&Et.setupRenderTarget(C)},this.initTexture=function(C){C.isCubeTexture?Et.setTextureCube(C,0):C.isData3DTexture?Et.setTexture3D(C,0):C.isDataArrayTexture||C.isCompressedArrayTexture?Et.setTexture2DArray(C,0):Et.setTexture2D(C,0),Q.unbindTexture()},this.resetState=function(){S=0,E=0,R=null,Q.reset(),wt.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Vn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(t){this._outputColorSpace=t;let e=this.getContext();e.drawingBufferColorSpace=re._getDrawingBufferColorSpace(t),e.unpackColorSpace=re._getUnpackColorSpace()}};var M_=[.65,.69,.59,.33,1,.57,.86,1],_l=[16773852,16764049,15006463,16768429,15333375,16773578,16757573,12446463],zo=36;function Yu(n){return n-zo*Math.floor(n/zo+.5)}var Dr=class{constructor(t){let e=dn(727+t*31);this.id=t,this.snow=t===4||t===7,this.leaf=t===6;let i=Math.round(560*M_[t]);this.seeds=new Float32Array(i*5);for(let s=0;s<5*i;s++)this.seeds[s]=e();this.points=new Float32Array(i*7)}sample(t,e,i,s,r){if(t.phase!=="flight"||i===0||t.v<16)return 0;let o=O((30-t.terrainDistance)/26),c=O((t.v-16)/30)*(this.snow?.78:.16+.64*o+.3*t.tuck);if(c<.035)return 0;let l=s*e.focal,h=this.seeds,u=this.points,f=t.vx*e.fx+t.vy*e.fy+t.vz*e.fz,d=t.vx*e.rx+t.vy*e.ry+t.vz*e.rz,g=t.vx*e.ux+t.vy*e.uy+t.vz*e.uz,x=this.leaf?.7:1,m=0;for(let p=0;p<h.length;p+=5){let _=h[p+3],y=h[p+4],v=Yu(h[p]*zo+i*(1.25+.8*y)-e.x),w=Yu(h[p+1]*zo-i*(.24+.78*_)-e.y),S=Yu(h[p+2]*zo-i*.52-e.z),E=v*v+w*w+S*S;if(E>310)continue;let R=v*e.fx+w*e.fy+S*e.fz;if(R<1.25)continue;let b=(v*e.rx+w*e.ry+S*e.rz)/R,M=(v*e.ux+w*e.uy+S*e.uz)/R,A=r*.5+l*b,L=s*.5-l*M;if(A<0||L<0||A>r||L>s)continue;let D=c*(.38+.56*_)*O((310-E)/160)*O((R-1.25)/1.9)*(.14+.86*O((b*b+M*M)/.11));if(D<.035)continue;let k=(.004+y*.004)*l/R;u[m++]=A,u[m++]=L,u[m++]=R,u[m++]=(d-b*f)*k,u[m++]=(M*f-g)*k,u[m++]=Math.min(5,Math.max(s*9e-4,(this.leaf?.047:.018)*(.35+_)*l/R)),u[m++]=D*x}return m}};var Ml=class extends Dr{constructor(t,e){super(e);let i=new Ei;i.setAttribute("position",new ae([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3)),i.setIndex([0,1,2,2,1,3]);let s=this.buffer=new Ai(this.points,7).setUsage(Pi);i.setAttribute("centre",new qe(s,3,0)),i.setAttribute("trace",new qe(s,4,3));let r=new ve({name:"Spindrift",depthWrite:!1,transparent:!0,toneMapped:!1,uniforms:{screenSize:{value:new jt},tint:{value:new Qt(_l[e]).convertLinearToSRGB()}},vertexShader:`
        uniform vec2 screenSize;
        attribute vec3 centre;
        attribute vec4 trace;
        varying vec3 q;
        void main(){
          vec2 v=trace.xy;
          float len=length(v);
          vec2 axis=len>.001?v/len:vec2(1.,0.);
          vec2 uv=position.xy;
          vec2 offset=axis*uv.x*(len*.5+trace.z)+vec2(-axis.y,axis.x)*uv.y*trace.z;
          vec2 xy=((centre.xy+offset)/screenSize-.5)*vec2(2.,-2.);
          q=vec3(uv,trace.w);
          gl_Position=projectionMatrix*vec4(0.,0.,-centre.z,1.);
          gl_Position.xy=xy*gl_Position.w;
        }`,fragmentShader:`
        uniform vec3 tint;
        varying vec3 q;
        void main(){
          float soft=max(0.,1.-dot(q.xy,q.xy));
          gl_FragColor=vec4(tint,q.z*soft*soft);
        }`});this.obj=new me(i,r),this.obj.frustumCulled=!1,this.obj.renderOrder=124,t.add(this.obj)}draw(t,e,i,s,r){let o=this.obj,a=this.sample(t,e,i,r,s);o.visible=a>0,a&&(o.geometry.instanceCount=a/7,o.material.uniforms.screenSize.value.set(s,r),this.buffer.clearUpdateRanges(),this.buffer.addUpdateRange(0,a),this.buffer.needsUpdate=!0)}};var Li=Math.PI*2,{abs:kr,sin:Qe,cos:Di,pow:zr,min:sm,max:oi,PI:No,sqrt:b_}=Math,rm=n=>sm(1,oi(0,n)),Q0=(n,t,e)=>n+e*(t-n),tm=(n,t)=>Math.sign(n)*zr(kr(n),t),Zu=([n,t,e])=>{let i=Math.hypot(n,t,e)||1;return[n/i,t/i,e/i]},em=([n,t,e],[i,s,r])=>[t*r-e*s,e*i-n*r,n*s-t*i,t*s-n*i],w_=(n,t)=>[n[0]-t[0],n[1]-t[1],n[2]-t[2]],Be=0,Oe=1,_n=2,Mn=3,Us=4,Ur=5,Fo=6,Uo=7,bl=8,Ju=9,S_=10,nm=11,T_=12,E_=13,Ku=14,A_=15,om=16,$u=17,C_=18,im=19,R_=20,I_=21,am=0,P_=1,L_=2,D_=3;function k_(n){let t=[],e=[],i=[],s=[],r=[],o=am;function a(f,d,g,x,m=!1){let p=t.length/3;for(let _=0;_<=d;_++){for(let y=0;y<=f;y++){let v=y/f,w=_/d,S=x(v,w,_);if(t.push(S[0],S[1],S[2]),e.push(S[3]??v,S[4]??w),i.push(g,o,S[5]??1),y<f&&_<d){let E=p+_*(f+1)+y,R=E+1,b=E+f+1,M=b+1;s.push(E,R,b,b,R,M)}}m&&r.push(p+_*(f+1),p+_*(f+1)+f)}}function c(f,d,g,x=16,m=1){n&&(x=oi(6,2*Math.round(.3*x))),a(x,g.length-1,f,(p,_,y)=>{let[v,w,S,E,R,b=1]=g[y],M=p*Li,A=w+E*tm(Qe(M),m),L=S+R*tm(Di(M),m);return[...d==="x"?[v,L,A]:d==="y"?[A,v,L]:[A,L,v],p,_,b]},!0)}function l(f,d,g,x,m,p,_,y=10,v=5){n&&(y=oi(6,y-4),v=oi(3,v-2)),a(y,v,f,(w,S)=>{let E=Li*w,R=(S-.5)*No,b=oi(.001,Di(R));return[d+m*Qe(E)*b,g+p*Di(E)*b,x+_*Qe(R)]},!0)}function h(f,d,g,x=5){n&&(x=oi(4,x-2),d.length>7&&(d=d.filter((p,_)=>_%2===0||_===d.length-1)));let m=[];for(let p=0;p<d.length;p++){let _=Zu(w_(d[sm(d.length-1,p+1)],d[oi(p-1,0)])),y=p===0?kr(_[1])>.93?[1,0,0]:[0,1,0]:m[p-1][0],v=Zu(em(_,y)),w=Zu(em(v,_));m.push([w,v])}a(x,d.length-1,f,(p,_,y)=>{let[v,w]=m[y],S=d[y],E=Di(Li*p)*g,R=Qe(Li*p)*g;return[S[0]+v[0]*E+w[0]*R,S[1]+v[1]*E+w[1]*R,S[2]+v[2]*E+w[2]*R]},!0)}function u(){let f=new Ae;f.setAttribute("position",new ae(t,3)),f.setAttribute("uv",new ae(e,2)),f.setAttribute("cut",new ae(i,3)),f.setIndex(s),f.computeVertexNormals();let d=f.attributes.normal.array;for(let g=0;g<r.length;g+=2){let x=r[g]*3,m=r[g+1]*3;for(let p=0;p<3;p++)d[x+p]=d[m+p]=(d[x+p]+d[m+p])*.5}return f.normalizeNormals(),f}return{lean:n,grid:a,loft:c,globe:l,tube:h,bake:u,region(f){o=f}}}function z_({lean:n,loft:t,globe:e,tube:i,grid:s,region:r}){r(am),t(Ku,"z",[[-.598,0,.093,.078,.062,.63],[-.561,0,.068,.169,.093],[-.523,0,.047,.226,.111],[-.45,0,.026,.25,.129],[-.378,0,.014,.221,.141],[-.295,0,.01,.193,.142],[-.15,0,-.002,.151,.121],[-.069,0,-.008,.152,.128],[.045,0,-.02,.18,.132],[.137,0,-.03,.192,.107],[.212,0,-.035,.128,.09,.65],[.234,0,-.03,.031,.018,.55]],20,.8),t(Be,"z",[[-.695,0,.152,.073,.093],[-.615,0,.124,.093,.116],[-.54,0,.092,.119,.11],[-.501,0,.066,.082,.081]]);for(let o of[-1,1]){let a=[[-.557,.138,.125],[-.576,.143,.074],[-.549,.148,-.023],[-.486,.151,-.093],[-.411,.152,-.117],[-.315,.145,-.107],[-.221,.129,-.09],[-.12,.114,-.102],[-.04,.113,-.116],[.079,.14,-.102]];s(n?1:5,a.length-1,$u,(c,l,h)=>{let[u,f,d]=a[h],g=(c-.5)*.058,x=h<3?1-h/3:0;return[o*(f+g),d+(h<3?.003:-.015)+g*.58,u-x*.01]}),n||i(Us,a.map(([c,l,h])=>[o*(l+.029),h+(c<-.54?.017:.001),c-(c<-.54?.009:0)]),.005);for(let c of[-.38,-.029]){let l=c<-.1?.15:.113,h=c<-.1?-.137:-.135;t(_n,"z",[[c-.029,o*l,h,.035,.004],[c-.022,o*l,h,.038,.012],[c+.022,o*l,h,.038,.012],[c+.029,o*l,h,.035,.005]],10,.4),n||t(Be,"z",[[c-.018,o*l,h-.013,.026,.002],[c+.018,o*l,h-.013,.026,.002]],8,.4),n||i(Uo,[[o*(l-.038),h-.015,c],[o*(l+.038),h-.015,c]],.005,6)}i(Oe,[[o*.14,.122,-.31],[o*.192,.061,-.265],[o*.182,-.042,-.235],[o*.14,-.099,-.205]],.02,6),i(C_,[[o*.163,.096,-.051],[o*.185,.042,.012],[o*.188,-.045,.048],[o*.136,-.097,.07]],.023,6),i(Uo,[[o*.202,.013,.032],[o*.19,.041,.001]],.007),i(o===1?Ju:Fo,[[o*.117,-.124,-.275],[o*.1,-.138,-.243],[o*.065,-.153,-.239],[o*.065,-.161,-.277],[o*.102,-.147,-.291]],.011,7)}t($u,"x",[[-.154,-.428,-.108,.026,.011],[-.097,-.428,-.123,.026,.011],[0,-.428,-.123,.026,.011],[.152,-.428,-.113,.026,.011]],8,.42),t(Uo,"x",[[-.038,-.428,-.125,.029,.014],[.023,-.428,-.125,.029,.014]],10,.45),t(Be,"x",[[-.027,-.428,-.132,.021,.012],[.014,-.428,-.132,.021,.012]],10,.45),i(im,[[0,-.07,-.58],[0,-.107,-.48],[0,-.135,-.344],[0,-.138,-.237],[0,-.122,-.165],[0,-.151,.009],[0,-.132,.176]],.007),t(Be,"z",[[-.503,0,.12,.1,.034],[-.46,0,.128,.157,.058],[-.35,0,.115,.171,.064],[-.16,0,.099,.155,.061],[.047,0,.101,.163,.064],[.13,0,.094,.132,.05],[.153,0,.082,.026,.016]],18,.58),t(A_,"z",[[-.481,0,.15,.083,.024],[-.458,0,.173,.132,.034],[-.406,0,.178,.146,.044],[-.323,0,.171,.146,.045],[-.244,0,.166,.142,.04],[-.187,0,.159,.139,.037],[-.176,0,.155,.134,.033],[-.163,0,.157,.138,.037],[-.125,0,.165,.144,.043],[-.043,0,.166,.15,.046],[.056,0,.158,.148,.047],[.112,0,.149,.138,.04],[.135,0,.133,.104,.021],[.14,0,.12,.04,.009]],24,.49);for(let o of[-1,1]){let a=[[.092,.181,-.474],[.125,.204,-.43],[.132,.203,-.372],[.124,.195,-.265],[.111,.189,-.181],[.128,.197,-.115],[.137,.197,-.023],[.135,.188,.06],[.119,.176,.104],[.086,.154,.13]];i(Us,a.map(([c,l,h])=>[o*c,l,h]),.008),n||i(im,a.map(([c,l,h])=>[o*(c-.011),l+.008,h]),.003,4),t(Oe,"z",[[-.468,o*.136,.15,.02,.019],[-.408,o*.156,.164,.023,.029],[-.323,o*.158,.15,.023,.03],[-.18,o*.141,.131,.021,.029],[-.09,o*.16,.144,.021,.027],[.014,o*.161,.14,.02,.031],[.105,o*.144,.128,.02,.027],[.13,o*.125,.119,.007,.012]],10,.7),n||i(Uo,[[o*.149,.19,-.437],[o*.16,.197,-.377]],.006),i(Be,[[o*.143,.171,-.178],[o*.117,.189,-.167],[0,.198,-.16]],.007,5),i(Us,[[o*.135,.184,.036],[o*.081,.204,.065],[0,.2,.097]],.008)}e(_n,0,.206,.039,.027,.008,.024,12,5),e(bl,0,.213,.039,.013,.006,.012,8,4),i(Ju,[[.137,.124,.093],[.168,.135,.124],[.168,.14,.171],[.14,.144,.174],[.124,.14,.122]],.012,6)}function U_({lean:n,grid:t,loft:e,globe:i,tube:s,region:r}){r(D_);let o=0,a=.207,c=-.736;e(S_,"y",[[-.16,.015,.003,.002],[-.154,.015,.066,.065],[-.143,.012,.101,.093],[-.122,.021,.122,.127],[-.087,.015,.14,.143],[-.024,.006,.148,.157],[.058,.008,.147,.157],[.099,.01,.131,.144],[.13,.014,.101,.125],[.151,.014,.064,.083],[.161,.016,.032,.044],[.163,.016,.002,.003]].map(([u,f,d,g])=>[a+u,o,c+f,d,g]),28,.88);let l=(u,f,d=0)=>{let g=(u-.5)*2.95,x=Di(g),m=Qe(g),p=.64+.36*x,_=(f-.5)*.18*p+.009+.006*x,y=1-.12*zr(kr(f-.45)*2,2);return[m*(.154+d)*y,a+_,c+.004-x*(.201+d)*y]};t(n?18:32,n?7:12,nm,(u,f)=>l(u,f));for(let u of[0,1]){let f=Array.from({length:29},(d,g)=>l(g/28,u,-.002));s(Be,f,.011,5),s(u===0?_n:Mn,Array.from({length:29},(d,g)=>l(g/28,u,.009)),.004),s(Oe,Array.from({length:9},(d,g)=>l(u,g/8,0)),.015,6)}e(Us,"y",[[-.159,-.072,.002,.004],[-.156,-.091,.058,.074],[-.142,-.097,.093,.083],[-.112,-.099,.107,.088],[-.089,-.084,.12,.099],[-.057,-.051,.121,.107]].map(([u,f,d,g])=>[a+u,o,c+f,d,g]),20,.72);for(let u of[-1,1]){if(s(Oe,[[u*.123,a-.049,c-.086],[u*.082,a-.071,c-.164],[u*.037,a-.089,c-.187],[0,a-.093,c-.186]],.005),s(Be,[[u*.021,a-.119,c-.186],[u*.059,a-.101,c-.174],[u*.099,a-.085,c-.141]],.008),s(Mn,[[u*.023,a-.131,c-.178],[u*.051,a-.121,c-.176]],.004,4),i(Oe,u*.139,a+.015,c-.004,.023,.052,.044,12),i(_n,u*.157,a+.022,c-.011,.013,.034,.034,10),i(Be,u*.167,a+.022,c-.011,.007,.021,.021,10),n||i(Uo,u*.172,a+.022,c-.011,.004,.012,.012,8),s(Be,[[u*.071,a+.142,c-.04],[u*.083,a+.142,c+.015],[u*.088,a+.115,c+.086]],.007),n||s(_n,[[u*.076,a+.144,c-.041],[u*.088,a+.144,c+.015],[u*.094,a+.117,c+.086]],.003),!n)for(let f=0;f<3;f++){let d=.126-f*.008,g=.07+f*.015;s(_n,[[u*.052,a+d,c+g],[u*.033,a+d+.013,c+g],[u*.02,a+d+.014,c+g]],.004,5)}s(Mn,[[u*.109,a+.097,c-.059],[u*.137,a+.07,c+.001],[u*.108,a+.046,c+.132],[u*.076,a+.022,c+.15]],.006),s(Be,[[u*.1,a-.048,c+.132],[u*.06,a-.069,c+.144],[0,a-.074,c+.145]],.016),n||s(_n,[[u*.066,a+.025,c+.15],[u*.057,a-.004,c+.154]],.007)}e(Be,"x",[[-.054,c+.152,a+.012,.011,.025],[0,c+.168,a+.01,.01,.02],[.054,c+.152,a+.012,.011,.025]],10,.48),s(bl,[[-.04,a+.01,c+.164],[0,a+.011,c+.177],[.04,a+.01,c+.164]],.006),e(Oe,"y",[[a-.152,0,c-.175,.012,.004],[a-.144,0,c-.179,.017,.004],[a-.115,0,c-.186,.025,.006],[a-.112,0,c-.184,.001,.004]],10,.47),e(Be,"y",[[a+.153,0,c-.012,.044,.039],[a+.168,0,c-.012,.046,.041],[a+.174,0,c-.012,.039,.036],[a+.177,0,c-.012,.011,.01]],10,.5),e(_n,"y",[[a+.167,0,c-.008,.023,.019],[a+.19,0,c-.008,.022,.017]],8,.38);let h=a+.218;e(Oe,"z",[[c-.041,0,h,.002,.002],[c-.04,0,h,.034,.025],[c-.037,0,h,.043,.031],[c-.006,0,h,.043,.031],[c-.001,0,h,.039,.027],[c+.001,0,h,.001,.001]],12,.39),i(Be,.013,h,c-.041,.022,.022,.013,8,4),i(nm,.013,h,c-.051,.015,.015,.006,8,4),n||i(Ju,-.026,h+.014,c-.04,.005,.005,.003,6,3),e(Be,"z",[[c-.001,0,h,.034,.02],[c+.003,0,h,.031,.016],[c+.005,0,h,.002,.003]],8,.39),s(bl,[[-.022,h+.005,c+.005],[.011,h+.005,c+.005]],.003,4)}function F_(n,t){let{lean:e,grid:i,loft:s,tube:r,region:o}=n;o(P_);let a=[[.124,-.439,.038,.104,.091],[.213,-.463,.04,.119,.108],[.29,-.46,.053,.108,.101],[.369,-.449,.055,.095,.093],[.406,-.445,.054,.089,.084],[.459,-.432,.051,.088,.078],[.508,-.419,.042,.076,.07],[.555,-.401,.035,.072,.066],[.592,-.385,.035,.078,.074],[.682,-.349,.04,.08,.067],[.748,-.319,.045,.069,.059],[.81,-.299,.056,.054,.048],[.889,-.284,.058,.038,.038]],c=m=>m.map(([p,..._])=>[t*p,..._]);s(Ku,"x",c(a),16,.84);function l(m,p,_=12){s(m,"x",c(p),_,.83)}i(e?10:16,e?1:3,R_,(m,p)=>{let _=Li*m,y=p*.057,v=y*Di(_),w=y*Qe(_);return[t*(.351+v),.064+w,-.556+v*.18+.42*w*w/.085,.5+.5*p*Di(_),.5+.5*p*Qe(_)]},!0);let h=Array.from({length:23},(m,p)=>{let _=Li*p/22,y=.057*Di(_),v=.057*Qe(_);return[t*(.351+y),.064+v,-.556+y*.18+.42*v*v/.085]});e||r(Mn,h,.0035,5),l(Oe,[[.488,-.425,.044,.084,.08],[.533,-.407,.041,.081,.074],[.562,-.398,.043,.08,.073],[.6,-.38,.039,.082,.079]]);let u=[[.413,-.445,.058,.094,.088],[.46,-.432,.055,.093,.085],[.483,-.425,.051,.089,.083],[.486,-.425,.049,.088,.078],[.647,-.363,.047,.086,.073],[.702,-.34,.048,.085,.068]];l(Mn,u.slice(0,2),16),l(Fo,u.slice(2,4),16),l(Ur,u.slice(4,6),16);let f=a.slice(4,11).map(([m,p,_,y])=>[t*m,_+.032,p-y*.992]);if(e||r(Oe,f,.005),r(Mn,f.map(([m,p,_])=>[m,p+.006,_+.001]),.003),!e)for(let m of[0,3,5]){let[p,_,y]=f[m];r(_n,[[p-t*.003,_+.013,y-.002],[p+t*.007,_-.009,y-.009]],.007)}l(Be,[[.771,-.315,.049,.069,.055],[.805,-.305,.054,.063,.058],[.865,-.285,.056,.056,.053]],12),l(Fo,[[.842,-.296,.053,.06,.057],[.861,-.287,.053,.058,.056]],14),t<0&&(s(_n,"y",[[.077,-.798,-.32,.039,.044],[.121,-.798,-.32,.039,.044],[.128,-.798,-.32,.034,.04]],14),s(Be,"y",[[.128,-.798,-.32,.034,.04],[.132,-.798,-.32,.033,.035],[.133,-.798,-.32,.001,.001]],14),i(e?10:14,e?1:2,I_,(m,p)=>{let _=Li*m,y=p*Di(_),v=p*Qe(_);return[-.798+y*.032,.135,-.32+v*.032,.5+.5*y,.5+.5*v]},!0)),l(om,[[.823,-.291,.058,.042,.04],[.875,-.283,.054,.056,.047],[.922,-.284,.055,.062,.044],[.964,-.281,.046,.058,.038],[.992,-.283,.042,.036,.022],[1.005,-.283,.041,.007,.005]]),r(Oe,[[t*.912,.059,-.326],[t*.944,.054,-.357],[t*.981,.043,-.346],[t*.98,.029,-.315]],.023,7);for(let m=0;m<4;m+=e?2:1){let p=-.32+.026*m,_=m===3?-.017:m===2?.003:.013;r(m===0?Us:_n,[[t*.902,.093,p],[t*.934,.091,p+.002],[t*(.971+_),.081,p+.002]],.012,6),r(Oe,[[t*(.965+_),.073,p],[t*(1.008+_),.062,p],[t*(1.009+_),.035,p],[t*(.981+_),.021,p]],.015,6)}let d=(m,p,_)=>{let y=.126+.82*m,v=-.49+.24*m*m,w=.598-.78*zr(m,1.23),S=Q0(v,w,p),E=Qe(No*8*m),R=b_(oi(.002,E*E)),b=zr(oi(1e-4,Qe(No*zr(p,.84))),.5),M=.065-.067*m+.054*m*m,A=-.139+.064*m+.084*m*m,L=(.073-.038*m)*b*(.72+.28*R),D=Q0(M,A,p)+.036*b+_*(L+.009)+.002*Qe(Li*(m*6+p*.31))*p*p,k=(.69+.27*rm((y-.185-.17*p)*6))*(.85+.15*R);return[t*y,D,S,m,p,k]},g=e?32:48,x=e?8:12;for(let m of[1,-1])i(m===1?g:e?16:32,x,T_,(p,_)=>d(p,_,m));for(let m of[0,1]){i(g,1,Oe,(_,y)=>d(_,m,y*2-1));let p=Array.from({length:g/2+1},(_,y)=>d(y*2/g,m,.88));r(m?Ur:Oe,p,m?.012:.011,5)}for(let m of[0,1])i(1,x,Ur,(p,_)=>d(m,_,p*2-1));r(Mn,Array.from({length:x+1},(m,p)=>d(1,p/x,1)),.009,5);for(let m=1;m<=(e?2:4);m++){let p=1-m*.041;r(m===1?Fo:m===2?Mn:Oe,[d(p,.89,1),d(p,.97,1),d(p,1,1)],.007,4)}}function N_({lean:n,grid:t,loft:e,globe:i,tube:s,region:r}){r(L_);let o=c=>.135+.213*c;for(let c of[-1,1]){let l=[[.009,.088,-.024,.099,.122],[.09,.105,-.027,.103,.125],[.151,.116,-.032,.109,.124],[.25,.142,-.053,.096,.112],[.31,.158,-.07,.091,.097],[.434,.196,-.096,.076,.077],[.501,.22,-.104,.079,.074],[.553,.24,-.106,.078,.071],[.641,.269,-.101,.081,.078],[.74,.298,-.101,.072,.07],[.829,.321,-.108,.052,.053],[.892,.335,-.115,.042,.041]],h=f=>f.map(([d,g,...x])=>[d,c*g,...x]);e(Ku,"z",h(l),16,.85),e(Oe,"z",h([[.416,.19,-.096,.083,.082],[.502,.22,-.101,.085,.082],[.555,.24,-.102,.083,.077]]),16,.84),e(Mn,"z",h([[.563,.244,-.101,.084,.078],[.603,.257,-.1,.085,.081]]),16,.84),e(Fo,"z",h([[.608,.258,-.1,.086,.081],[.622,.262,-.1,.085,.082]]),16,.84),e($u,"z",h([[.27,.146,-.055,.102,.108],[.323,.162,-.072,.097,.101]]),16,.84);let u=l.slice(2).map(([f,d,g,x,m])=>[c*(d+x*.5),g+m*.901,f]);n||s(Ur,u,.008),s(Mn,u.map(([f,d,g])=>[f+c*.009,d-.004,g]),.004),e(Be,"z",h([[.738,.299,-.101,.075,.073],[.776,.311,-.104,.074,.07],[.819,.325,-.102,.066,.067],[.848,.337,-.094,.067,.079],[.875,.343,-.086,.067,.084],[.904,.35,-.089,.063,.08],[.956,.362,-.113,.058,.066],[1.019,.37,-.132,.057,.049],[1.057,.376,-.138,.047,.035],[1.074,.378,-.135,.007,.009]]),16,.76),e(om,"z",h([[.777,.311,-.09,.067,.068],[.842,.337,-.04,.066,.046],[.893,.347,-.047,.068,.046],[.937,.36,-.073,.068,.039],[.977,.369,-.084,.065,.035],[1.042,.372,-.109,.06,.033],[1.062,.376,-.122,.049,.028],[1.073,.378,-.133,.011,.01]]),14,.72);for(let f=n?1:0;f<6;f+=n?3:1){let d=.855+f*.034,g=.003-f*.014,x=.34+f*.008;s(f===1||f===4?Us:_n,[[c*(x-.04),g-.008,d],[c*x,g,d+.017],[c*(x+.04),g-.008,d]],.009)}s(Mn,[[c*.374,-.089,.805],[c*.4,-.051,.86],[c*.416,-.073,.918],[c*.423,-.113,1.028],[c*.403,-.127,1.062]],.009),s(Us,[[c*.377,-.093,.815],[c*.401,-.076,.866],[c*.414,-.099,.918],[c*.414,-.134,1.022]],.014),n||s(Oe,[[c*.274,-.081,.817],[c*.287,-.059,.857],[c*.301,-.089,.948],[c*.32,-.101,1.056]],.011),i(Oe,c*.389,-.099,.862,.025,.034,.038,8,5),i(bl,c*.411,-.101,.865,.006,.014,.018,8,5),n||s(_n,[[c*.285,-.033,.807],[c*.33,-.025,.797],[c*.388,-.042,.811]],.007),s(Mn,[[c*.272,-.029,.797],[c*.339,-.015,.789],[c*.386,-.041,.803]],.005)}let a=(c,l,h)=>{let u=.118+.858*l-.027*l*kr(2*c-1),f=(c*2-1)*o(l),d=Qe(No*6*c),g=zr(oi(1e-4,Qe(No*l)),.55),x=-.033-.108*l+.028*Qe(Li*l)+h*(.012+.064*g*(.79+.21*kr(d)));return[f,x,u,c,l,(.9+.1*kr(d))*(.55+.45*rm(l*3))]};for(let c of[1,-1])t(n?12:24,n?8:10,E_,(l,h)=>a(l,h,c));t(24,1,Oe,(c,l)=>a(c,1,l*2-1)),s(Ur,Array.from({length:25},(c,l)=>a(l/24,1,.77)),.013,5),s(Mn,Array.from({length:25},(c,l)=>a(l/24,.975,1)),.005,5);for(let c of[0,1])t(1,11,Ur,(l,h)=>a(c,h,l*2-1))}function cm(n=!1){let t=k_(n);z_(t),U_(t);for(let e of[-1,1])F_(t,e);return N_(t),t.bake()}var wl=`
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
`,lm=`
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
`;var O_=[16135181,2210161,1537751,15481038,10815314,8494275],Sl=n=>new Qt(n).convertLinearToSRGB(),B_=[{users:0},{users:0}],Tl=class{constructor(t=0,e=!1){nn[t]||(t=0),this.group=new Hn;let i=nn[t];this.uniforms={dye:{value:Sl(i.color)},band:{value:Sl(i.accent)},shadow:{value:Sl(O_[t])},sky:{value:Sl(9554687)},sun:{value:new H(-.58,.68,-.38).normalize()},livery:{value:t},pose:{value:new ie},flutter:{value:new ie}},this.material=new ve({name:"Pilot \xB7 Ripstop",side:an,defines:e?{PILOT_LEAN:1}:{},uniforms:this.uniforms,vertexShader:wl,fragmentShader:lm,toneMapped:!1});let s=this.detail=B_[e?1:0];s.users||(s.geometry=cm(e)),s.users++,this.mesh=new me(s.geometry,this.material),this.mesh.name="Wing \xB7 "+i.name,this.group.add(this.mesh)}light(t,e){this.uniforms.sun.value.fromArray(t).normalize(),this.uniforms.sky.value.setHex(e).convertLinearToSRGB()}update(t,e,i=!0){let s=i?e:0,r=Math.min(1,Math.max(-1,(t.bank||0)*1.3)),o=t.tuck||0,a=t.flare||0,c=Math.min(1,(t.v||0)/88),l=i?(1+c)*.006:0;this.uniforms.pose.value.set(r,o,a,0),this.uniforms.flutter.value.set(Zs(l,-1,s),Zs(l,1,s),l*Math.sin(s*10.3),.016*Math.sin(s*3.83))}dispose(){this.mesh&&(this.group.remove(this.mesh),this.material.dispose(),this.mesh=null,--this.detail.users===0&&(this.detail.geometry.dispose(),this.detail.geometry=null))}};function hm(n){let t=n.clone(),{position:e,cut:i}=t.attributes,s=new Uint8Array(i.count),r=0,o=0;for(let g=0;g<s.length;g++){let x=i.getY(g),m=x===1?Math.sign(e.getX(g)):x===2?2:0;m!==r&&(o=0),x===1&&i.getX(g)===12&&(o=1),x===2&&i.getX(g)===13&&(o=2),s[g]=o,r=m}t.setAttribute("panel",new Te(s,1));let a=t.index.array,c=[1,2,0,3],l=[0,0,0,0];for(let g of a)l[i.getY(g)]++;let h=l[1],u=a.length-l[3],f=0;for(let g of c){let x=f;f+=l[g],l[g]=x}let d=new a.constructor(a.length);for(let g of a)d[l[i.getY(g)]++]=g;return a.set(d),t.boundingSphere=new In(new H,1.38),{geometry:t,arms:h,suit:u,full:a.length}}var V_=`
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
`,H_=`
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
`,um=wl.replace("void main(){",V_+"void main(){").replace("vec4 world=modelMatrix*vec4(p,1.);",H_);function G_(n){let t=[],e=[],i=[],s=(h,u,f,d,g=0,x=0,m=0)=>{t.push(h,u,f),e.push(d,g,x,m)},r=(h,u,f)=>{let d=t.length/3;for(let g=0;g<=u;g++)for(let x=0;x<=h;x++)if(f(x/h,g/u,x,g),x<h&&g<u){let m=d+g*(h+1)+x,p=m+h+1;i.push(m,p,m+1,m+1,p,p+1)}},o=n?28:42,a=n?8:13;for(let h of[1,-1])r(o,a,(u,f)=>s(u*2-1,f*f,h,1));for(let h=0;h<=7;h++){let u=2*h/7-1;r(a,1,(f,d)=>s(u,f*f,d*2-1,2))}r(o,1,(h,u)=>s(h*2-1,.047,u*2-1,3)),r(o,1,(h,u)=>s(h*2-1,1,u*2-1,1));for(let h of[-1,1]){for(let u of[-1,1])r(1,3,(f,d)=>s(h,0,0,4,d,f*2-1,u));for(let u of[-1,1])for(let f=0;f<4;f++){let d=(1+2*f)*h/7;for(let g of u<0?[.11,.29]:[.55,.75])r(1,n?2:3,(x,m)=>s(d,g,-1,5,m,x*2-1,u))}for(let u=0;u<4;u++)r(1,3,(f,d)=>s((1+2*u)*h/7,.99,-1,6,d,f*2-1,h));r(1,3,(u,f)=>s(h,0,0,7,f,u*2-1,h))}let c=i.length;r(n?16:24,n?4:6,(h,u)=>s(h,u,0,8));for(let h=0;h<4;h++)r(1,2,(u,f)=>s(.25*h,1,0,9,f,u*2-1));r(1,5,(h,u)=>s(0,0,1,10,u,h*2-1));let l=new Ae;return l.setAttribute("position",new ae(t,3)),l.setAttribute("sail",new ae(e,4)),l.setIndex(i),l.userData.loadedCount=c,l.boundingSphere=new In(new H(0,3,2.5),7.2),l}var W_=`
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
`,X_=`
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
`;function fm(){return[new H,new H]}var El=class{constructor(t,e){let{dye:i,band:s,shadow:r,sun:o,sky:a}=t;this.frame={},this.q=new Gn,this.angles=new Pn,this.u={dye:i,band:s,shadow:r,sun:o,sky:a,size:{value:new ie},state:{value:new ie},roll:{value:new ie},centre:{value:new H},mount:{value:fm()},hand:{value:fm()}};let c=new ve({uniforms:this.u,vertexShader:W_,fragmentShader:X_,side:an,toneMapped:!1});this.group=new me(G_(e),c),this.group.name="Ram-air \xB7 7-cell",this.group.visible=!1}update(t,e,i){let s=this.frame,r=this.u;if(this.group.visible=e.open>0||t.phase==="opening"&&e.age>.087,!this.group.visible)return;Qr(t,s),r.centre.value.set(s.x,s.y,s.z),r.size.value.set(s.half,s.chord,s.arc,s.air),r.state.value.set(s.line,s.fold,t.flare||0,t.bank||0);let o=Math.min(1,s.line*3)*Math.max(0,1-s.air*1.6)*(1-s.fold);r.roll.value.set(s.sin,s.cos,o,i);let a=this.group.geometry;a.setDrawRange(0,o>.005?a.index.count:a.userData.loadedCount),this.q.setFromEuler(this.angles.set(e.pitch,0,-e.bank,"YXZ"));for(let c=0;c<2;c++){let l=c*2-1,h=r.mount.value[c],u=r.hand.value[c];h.set(l*.16,.081,-.526).applyQuaternion(this.q),h.y+=e.y-t.y;let f=.5*(t.flare||0)+Math.min(1,Math.max(0,l*e.turn*1.3))*.6,d=.22+f*.96,g=-1.91+f*.23,x=.11+.42*f,m=.33*Math.cos(.5),p=.397*Math.cos(x),_=.225+m*Math.cos(d)+p*Math.cos(g),y=.044-.33*Math.sin(.5)-.397*Math.sin(x),v=-.455+m*Math.sin(d)+p*Math.sin(g);u.set(l*_,y,v).applyQuaternion(this.q),u.y+=e.y-t.y,u.lerp(h,1-e.grip);let w=s.fold*s.fold;h.y+=w*(-.957-h.y),h.z+=w*(.73-h.z),u.lerp(h,w)}}dispose(){this.group.geometry.dispose(),this.group.material.dispose()}};var ju=Math.PI/2;function ns(n,t,e){let i=n.phase,s=i==="exit",r=i==="landed",o=i==="crashed",a=n.phaseTime??n.time??0,c=i==="ready"?0:s?O(a/.85):1,l=r||i==="canopy"?1:$(n.opening||0),h=O((l-.035)/.82),u=r?O((a-.14)/.94):0,f=r?Math.sin(Math.PI*$(a/.55)):0,d=1-c,g=n.bank||0,x=h*O(((n.clearance??100)-1.2)*.51)*(1-u),m=g*(1-h*.58)*(1-u),p=o?O(a/.36):0,_=.12+.085*(n.flare||0),y=At(ju,n.pitch||0,c)*(1-h)+ju*h+_*x;e.up=At(Math.max(d,h),1,u)*(1-p),e.pitch=At(At(y,ju,u),-.055,p),e.bank=At(m,Math.sign(g||1)*.23,p),e.yaw=n.yaw||0,e.grip=h*(1-u),e.turn=g,e.age=a,e.open=l,e.seat=x,e.lift=s?Math.sin(Math.PI*$(a/.7)):0,e.sink=f*.115,e.lean=(.17+.024*Math.sin(2.2*t))*d+.19*e.lift+.05*u+f*.22,e.shake=.009*Math.sin(t*2.57)*d,e.y=n.y-e.sink,o&&n.impact?.kind==="ground"&&(e.y-=p*$((n.clearance||0)-.28)),e.crash=p,e.pressure=$(((n.v||0)-45)/22),e.extract=i==="opening"?O(a/.126)*(1-O((a-.126)/.264)):0;let v=n.flare||0,w=$(Math.max((n.tuck||0)+v,.74*Math.abs(g))),S=At(e.pressure*.48,1,w*(2-w))*(1-h);return e.sweep=Math.max(v,S,.73*e.lift)*(1-e.extract),e}function Fs(n,t,e){Oi(t.yaw,t.pitch,t.bank,t);let i=t.up,s=.023*t.turn*(1-i),r=At(.204,-.17-t.lean*.65,i),o=At(.793,.722,i);return e.x=n.x+t.rx*s+t.ux*r+t.fx*o,e.y=t.y+t.ry*s+t.uy*r+t.fy*o,e.z=n.z+t.rz*s+t.uz*r+t.fz*o,e}var Fr=class{constructor(t=0,e=!1){this.group=new Hn,this.group.name="BASE pilot",this.pilot=new Tl(t,e),this.group.add(this.pilot.group),this.eye=new H,this.pose={},this.ranges=hm(this.pilot.mesh.geometry),this.pilot.mesh.geometry=this.ranges.geometry,this.pilot.material.vertexShader=um;let i=this.pilot.uniforms;i.stance={value:new ie},i.stepCycle={value:new ie},i.helmet={value:new ie},i.reach={value:new jt},this.canopy=new El(i,e),this.group.add(this.canopy.group)}light(t,e){this.pilot.light(t,e)}eyeAt(t,e=t.time||0,i=new H){let s=ns(t,e,this.pose);return Fs(t,s,i)}update(t,e=!1,i=t.time||0,s=!0,r=1.6){let o=s?i:0,a=ns(t,o,this.pose),c=this.pilot,l=c.group;this.group.position.set(t.x,t.y,t.z),this.group.rotation.y=-a.yaw,l.position.set(0,a.y-t.y,0),l.rotation.set(a.pitch,0,-a.bank,"YXZ"),Fs(t,a,this.eye),c.update(t,o,s);let h=c.uniforms;h.stance.value.set(a.up,a.grip,a.seat,a.lean),h.stepCycle.value.set(a.lift,a.sink,a.crash,a.shake);let{geometry:u,arms:f,suit:d,full:g}=this.ranges;return u.setDrawRange(0,e?a.up===0?f:d:g),h.helmet.value.set(e?1:0,a.pressure,r,o),h.reach.value.set(e?a.sweep:0,a.extract),this.canopy.update(t,a,o),this.eye}dispose(){this.pilot&&(this.ranges.geometry.dispose(),this.ranges=null,this.pilot.dispose(),this.canopy.dispose(),this.group.clear(),this.pilot=null)}};function q_(){let n=new Ei,t=new Ai(new Float32Array(5*Bi),5).setUsage(Pi);n.setAttribute("position",new ae([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3)),n.setIndex([0,1,2,2,1,3]),n.setAttribute("puff",new qe(t,4,0)),n.setAttribute("strength",new qe(t,1,4)),n.instanceCount=Bi;let e=new ve({name:"Smoke marker",vertexShader:`
      attribute vec4 puff;attribute float strength;
      varying vec2 q; varying float alpha;
      void main(){
        q=position.xy;
        vec4 p=modelViewMatrix*vec4(puff.xyz,1.);
        alpha=strength*smoothstep(2.,8.,-p.z);
        p.xy+=puff.w*q;
        gl_Position=projectionMatrix*p;
      }`,fragmentShader:`
      varying vec2 q; varying float alpha;
      void main(){
        float r=dot(q,q);
        float a=clamp(1.-r,0.,1.);
        gl_FragColor=vec4(mix(vec3(.97,.6,.27),vec3(1.,.9,.66),a*a),alpha*a*a);
      }`,transparent:!0,depthWrite:!1,toneMapped:!1}),i=new me(n,e);return i.frustumCulled=!1,i.renderOrder=120,i}function dm(n,t){n.uniforms.followAmount=t,n.fragmentShader=`uniform float followAmount;
`+n.fragmentShader.replace(/void\s+main\s*\(\s*\)\s*\{/,"void main(){ if(followAmount<.999 && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))>followAmount) discard;")}var Al=class{constructor(t,e){this.p={},this.course=e.world.guide;let i=this.model=new Fr(1,!0);i.light(e.info.sun,e.info.haze),this.opacity={value:1},dm(i.pilot.material,this.opacity),dm(i.canopy.group.material,this.opacity),this.smoke=q_(),this.points=_a(),t.add(i.group,this.smoke)}draw(t,e,i){let{model:s,smoke:r}=this,o=this.track||this.course,a=va(o,t,e.guide,this.p);if(s.group.visible=!!a,r.visible=!1,!a||(this.opacity.value=a.opacity,s.update(a,!1,i,e.motion),!ya(o,a,this.points)))return;let c=r.geometry.attributes.puff.data;for(let l=0;l<Bi;l++){let h=this.points[l],u=l*5;c.array[u]=h.x,c.array[u+1]=h.y,c.array[u+2]=h.z,c.array[u+3]=h.size,c.array[u+4]=h.alpha}r.visible=!0,c.needsUpdate=!0}dispose(){this.model.dispose(),this.smoke.material.dispose(),this.points=null}};function pm(n){let t=n.sun.value,e=new H(t.z,0,-t.x).normalize(),i=new H().crossVectors(e,t),s=new H,r={},o={},a=Array.from({length:9},()=>new jt);n.sunX={value:e},n.sunY={value:i},n.outline={value:a};function c(l,h,u,f){s.set(h,u,f),a[l].set(s.dot(e),s.dot(i))}return(l,h,u)=>{Js(l,r);let f=h.y-l.y;function d(x,m,p,_){c(x,h.rx*m+h.ux*p+h.fx*_,f+h.ry*m+h.uy*p+h.fy*_,h.rz*m+h.uz*p+h.fz*_)}d(0,0,.071-.21*h.up,.757),d(1,0,.02-.13*h.seat,-.83);for(let x=-1;x<=1;x+=2){let m=r.cx+x*r.hx,p=r.cy+x*r.hy,_=-(r.cz+x*r.hz),y=h.up;d(x<0?2:3,m*(1-.668*y),p*(1-y)-.22*y,_*(1-y)+y*(h.grip*1.01-.21))}if(n.pilot.value.set(l.x,l.y,l.z,h.open),h.open<=0)return;for(let x=0;x<3;x++)Pa(l,x-1,o),c(4+x,o.x-l.x,o.y-l.y,o.z-l.z);let g=u.chord*.5;c(7,-Math.sin(l.yaw)*g,g*.109,Math.cos(l.yaw)*g),a[8].set(u.air,u.fold)}}var Cl=`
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
`;var Y_=[[-55,1978,24,26,1291,11,1],[24,2056,18,27,1345,9,2],[-56,2146,20,24,1329,8,2],[-41,2234,22,23,1181,10,1],[14,2250,10,23,1336,11,2],[-55,2330,16,26,1232,9,1],[42,2440,17,24,1192,10,1],[-57,2472,15,23,1213,9,2],[36,2538,23,24,1138,11,1],[-13,2638,31,25,1012,8,1]];function mm(n,t,e,i,s){let r=dn(92912),o=[],a=t.length;function c(h,u,f,d,g,x,m=0){let p=-u,_=n.ground(h,p);for(let v=-1;v<2;v+=2)for(let w=-1;w<2;w+=2)_=Math.min(_,n.ground(h+v*f,p+w*d));_-=3;let y=g-_;if(!(y<10||_<n.water-2)){if(o.push({x:h,n:u,w:f,d}),i(s,h,_,p,f,y,d,x),m){let v=2.8+5*r();i(s,h,g-.15,p,f*.48,v,d*.56,1),m>1&&(i(s,h,g+v-.16,p,f*.32,2.8,d*.33,x),i(s,h+(h>0?f:-f),_,p,f*.23,y*.68,d*.86,x===11?8:11))}e.push([h-f-5,p-d-6,h+f+5,p-d-6,9],[h-f-5,p+d+6,h-f-5,p-d-6,9])}}for(let h of Y_)c(...h);for(let h=-5;h<=5;h++){let u=61*h-14;for(let f=0;f<12;f++){let d=1982+f*68;if(Math.abs(h)<=1||r()<.19)continue;let g=n.ground(u,-d)+30+r()**1.5*(281-12*f);c(u,d,17+r()*7,18+r()*7,g,8+Math.floor(r()*4),r()<.47?1:0)}}for(let h=0;h<12;h++){let u=1951+h*68;e.push([-366,-u,352,-u,11.6])}for(let h=-5;h<5;h++){let u=61*h+16.5;e.push([u,-1951,u,-2699,10])}let l=0;for(let h=0;h<t.length;h++){let u=t[h];h<a&&u.y<n.lz.y+80&&u.z<-1925&&u.z>-2770&&Math.abs(u.x)<365&&o.some(f=>Math.abs(f.x-u.x)<f.w+u.w+2&&Math.abs(f.n+u.z)<f.d+u.d+2)||(t[l++]=u)}t.length=l}var Re=0,Ie=1,is=2,Z_=["tree","building","rock"],J_=48;function Rl(n,t){return n+t*4096}var kn=n=>Math.floor(n/J_),tf=class{constructor(t){this.sites=t,this.grid=new Map;let e=this.grid;for(let i=0;i<t.length;i++){let s=t[i],r=kn(s.x-s.w),o=kn(s.x+s.w),a=kn(s.z-s.d),c=kn(s.z+s.d);for(let l=a;l<=c;l++)for(let h=r;h<=o;h++){let u=Rl(h,l),f=e.get(u);f||(f=[],f.top=-1e6,f.bottom=1e6,e.set(u,f)),f.push(s),f.top=Math.max(f.top,s.y+s.h),f.bottom=Math.min(f.bottom,s.y)}}}nearTower(t){let e=Math.sqrt(t.best),i=kn(t.x+e),s=kn(-t.n+e);for(let r=kn(-t.n-e);r<=s;r++)for(let o=kn(t.x-e);o<=i;o++){let a=this.grid.get(Rl(o,r));if(!(!a||t.y-e>a.top||t.y+e<a.bottom))for(let c of a){if(c.type!==Ie||c.roof)continue;let l=t.x-c.x,h=t.n+c.z,u=Math.max(Math.abs(l)-c.w,0),f=Math.max(t.y-c.y-c.h,c.y-t.y,0),d=Math.max(Math.abs(h)-c.d,0),g=u*u+f*f+d*d;g<t.best&&(t.best=g,t.east=l>0?-u:u,t.north=h>0?-d:d)}}}sweep(t,e,i,s,r,o,a,c){let l=kn(Math.min(t,s)-a),h=kn(Math.max(t,s)+a),u=kn(Math.min(i,o)-a),f=kn(Math.max(i,o)+a),d=Math.min(e,r)-a,g=Math.max(e,r)+a;c.t=2;for(let x=u;x<=f;x++)for(let m=l;m<=h;m++){let p=this.grid.get(Rl(m,x));if(!(!p||d>p.top||g<p.bottom))for(let _=0;_<p.length;_++){let y=p[_];if(!(d>y.y+y.h||g<y.y||Math.min(t,s)-a>y.x+y.w||Math.max(t,s)+a<y.x-y.w||Math.min(i,o)-a>y.z+y.d||Math.max(i,o)+a<y.z-y.d))if(y.type===Ie)$_(y,t,e,i,s-t,r-e,o-i,a,c);else if(y.type===Re){Qu(y,t,e,i,s-t,r-e,o-i,y.w*.095+a,y.h*.47+a,y.d*.095+a,.355,c);let v=y.tile<4;Qu(y,t,e,i,s-t,r-e,o-i,y.w*(v?.72:.85)+a,y.h*(v?.44:.378)+a,y.d*(v?.72:.85)+a,v?.528:.58,c)}else Qu(y,t,e,i,s-t,r-e,o-i,y.w+a,y.h*.5+a,y.d+a,.5,c)}}return c.t<=1}};function Qu(n,t,e,i,s,r,o,a,c,l,h,u){let f=(t-n.x)/a,d=(e-n.y-h*n.h)/c,g=(i-n.z)/l,x=s/a,m=r/c,p=o/l,_=f*f+d*d+g*g-1,y=x*f+m*d+p*g,v=x*x+m*m+p*p,w=y*y-v*_;if(_>0&&(y>=0||v<1e-14||w<0))return;let S=_<=0?0:(-y-Math.sqrt(w))/v;if(S>1||S<0||S>=u.t)return;let E=(f+S*x)/a,R=(d+S*m)/c,b=(g+S*p)/l,M=Math.sqrt(E*E+R*R+b*b)||1;u.t=S,u.kind=Z_[n.type],u.nx=E/M,u.ny=R/M,u.nz=b/M}function $_(n,t,e,i,s,r,o,a,c){let l=0,h=1,u=0,f=1,d=0,g=n.roof/n.w;for(let m=0;m<(g?8:6);m++){let p=m<2?m===0?1:-1:m>=6?m===6?g:-g:0,_=m>=6||m===2?1:m===3?-1:0,y=m===4?1:m===5?-1:0,v=(m<2?n.w:m===2?n.h:m===3?0:m<6?n.d:n.h)+a*Math.sqrt(p*p+_*_+y*y),w=(t-n.x)*p+(e-n.y)*_+(i-n.z)*y-v,S=s*p+r*_+o*y;if(Math.abs(S)<1e-10){if(w>0)return;continue}let E=-w/S;if(S>0?h=Math.min(h,E):E>l&&(l=E,u=p,f=_,d=y),l>h)return}if(l>=c.t)return;let x=Math.sqrt(u*u+f*f+d*d);c.t=l,c.kind="building",c.nx=u/x,c.ny=f/x,c.nz=d/x}function ef(n,t){let e=new tf(t),i=n.spanHulls=tp(n);n.spans=Un(n);let s=n.sandstone=aa(n)?ca():null;n.sweep=(r,o,a,c,l,h,u,f)=>(e.sweep(r,o,a,c,l,h,u,f),Ta(i,r,o,a,c,l,h,u,f),s&&s.sweep(r,o,a,c,l,h,u,f),f.t<=1),n.contacts=e}function nf(n,t){let e=n.theme,i=En[e],s=dn(779+e*34057),r=[],o=[],a=n.lz,c=n.relief,l=(b,M)=>{let A=c.tile(b,-M);return .535+.465*(t[A.offset+Math.round((b-A.x)/A.step)+Wt*Math.round((-M-A.z)/A.step)]>>3)/31},h=(b,M,A,L,D,k,U,z,V=0)=>r.push({type:b,x:M,y:A,z:L,w:D,h:k,d:U,tile:z,roof:V,light:l(M,L)*(.84+.25*s())}),u=e===1,f=e===7,d=e===4,g=e===3,x=e===5,m=f||d,p=new Set,_=(b,M)=>Rl(Math.floor(b/8),Math.floor(M/8)),y=(b,M)=>{let A=Math.abs(b-a.x);return Math.abs(M-a.z)<195&&A<175||M>-2150&&M<0&&Math.abs(b)<34};function v(b,M,A=!1){if(y(b,M))return!1;let L=n.ground(b,M);if(L<n.water+1.7||L>a.y+(A?121:245))return!1;let D=A?8.8+s()*6:3+s()*3.25,k=A?8.7+s()*5.6:3+s()*4.65,U=L,z=L;for(let X=-1;X<=1;X+=2)for(let it=-1;it<=1;it+=2){let xt=n.ground(b+X*D,M+it*k);U=Math.min(xt,U),z=Math.max(xt,z)}if(z-U>(A?10.5:4.95)||U<n.water+1)return!1;for(let X=-D-2;X<D+9;X+=6)for(let it=-k-2;it<k+9;it+=6)if(p.has(_(b+X,M+it)))return!1;let V=A?0:1.8+s()*2.85,N=A?14+Math.pow(s(),2.8)*Math.max(28,259-Math.abs(M-a.z+500)*.118):(s()<.72?4:7.35)+V+s()*1.55;for(let X=-D;X<D+5;X+=7.5)for(let it=-k;it<k+5;it+=7.5)p.add(_(b+X,M+it));return h(Ie,b,U-.6,M,D,z-U+N+.6,k,A?Math.floor(s()*4)+8:[0,3,4,5,7,12][Math.floor(s()*6)],V),!0}let w=f?3:u?9:g?17:m?9:32;for(let b=0;b<w;b++){let M=a.x+(b%2?-1:1)*(232+s()*1020),A=a.z+621-s()*1640;b<2&&(M=a.x+(b%2?-247:272),A=a.z-110);let L=s()*Math.PI,D=Math.cos(L),k=Math.sin(L),U=7+Math.floor(s()*11),z=null;for(let V=-U;V<=U;V++){let N=M+D*V*16+k*9*Math.cos(V*.41),X=A+k*V*16-D*9*Math.cos(V*.41),it=n.ground(N,X);if(it<n.water+1||it>a.y+165){z=null;continue}if(!y(N,X)){z&&!y(z.x,z.z)&&o.push([z.x,z.z,N,X,5.3]),z={x:N,z:X};for(let xt=-1;xt<=1;xt+=2){if(s()<.38)continue;let bt=xt*(11+18*s());v(N-k*bt,X+D*bt)}}}}if(g)for(let b=-33;b<34;b++)for(let M=-31;M<=18;M++){if(s()<.36)continue;let A=b*44-18,L=a.z+M*46;L>a.z-181&&Math.abs(A)<355||v(A,L,!0)&&o.push([A-21,L+21,A+22,L+21,8],[A-21,L+21,A-21,L-26,8])}for(let b=0;b<1290;b++){let M=b<440,A=(s()-.5)*(M?135:660),L=M?10-s()*247:-100-s()*1800;if(Math.abs(A)<3.9&&L>-37)continue;let D=n.ground(A,L);if(D<n.water+7)continue;let k=(M?.32:.87)+s()**2*(M?2.8:6.2);Math.max(Math.abs(n.ground(A+k,L)-D),Math.abs(n.ground(A,L-k)-D))>k*1.8||Math.abs(A)<3.2||h(is,A,D-.65*k,L,k,1.4*k+k*s(),k*(.65+s()*.57),Math.floor(s()*32))}let S=f?0:u?160:m?440:g?575:1520;for(let b=0;b<S;b++){let M=(s()-.5)*2430,A=60-s()*6070,L=b%3===0;L&&(M=(s()-.5)*756,A=-345-s()*1875);let D=18+s()*100;for(let k=0;k<(L?35:45);k++){let U=M+D*(s()+s()-1),z=A+D*(s()+s()-1);if(y(U,z)||p.has(_(U,z)))continue;let V=n.ground(U,z);if(V<n.water+1.2||V>i.trees+72*s())continue;let N=n.ground(U+4,z),X=n.ground(U,z+4);if(Math.abs(V-N)+Math.abs(V-X)>5.15)continue;let it=d?2:e===6?s()<.12?0:3+Math.floor(s()*4):x?6+(s()>.81?1:0):u?6:s()<.56?0:s()<.79?1:7,xt=(u?2:5)+(u?4:16)*(.07+s()**1.38)*(.62+.48*$((i.trees-V)/140)),bt=xt*(it>=4?.43:.268);h(Re,U,V-xt*.11,z,bt,xt,bt,it)}}let E=r.length;for(let b=0;b<E;b++){let M=r[b];if(M.type!==Re||Math.abs(M.x)<34||Math.abs(M.x)>=68||M.z>-1360||M.z<=-2147)continue;let A=M.x-Math.sign(M.x)*34,L=M.z+2.7;if(p.has(_(A,L))||L<a.z+600)continue;let D=n.ground(A,L);if(D<n.water+1.2||D>Math.min(a.y+145,i.trees)||Math.abs(n.ground(A+4,L)-D)+Math.abs(n.ground(A,L+4)-D)>5.15)continue;let k=.63+s()*.49;h(Re,A,D-M.h*k*.11,L,M.w*k,M.h*k,M.d*k,M.tile)}g&&mm(n,r,o,h,Ie);let R=Un(n);return{features:r.filter(b=>{for(let M of R)if(Math.abs(b.z-M.z)<M.depth*.5+b.d+4&&Math.abs(b.x-M.x)<M.half+b.w+5)return!1;return!0}),paths:o}}var ln=2048,ki=3072,Ns=-2048,ss=256;function sf(n,t,e,i){let s=new Uint8Array(ln*ki*4),r=dn(1997+n.theme),o=n.lz;if(![1,4,7].includes(n.theme)){let d=Math.round((ss-o.z)/2),g=(r()-.5)*1.12;for(let x=0;x<21;x++){let m=d-265+x*53,p=360;for(;p<1720;){let _=22+(80*r()|0),y=55+(200*r()|0);if(r()>.23)for(let v=m;v<m+51;v++){let w=p+Math.round(g*(v-d));for(let S=w;S<w+_-2;S++)S>0&&S<ln&&v>0&&v<ki&&(s[(v*ln+S)*4+2]=y-((S&3)===1?19:0))}p+=_}}}function c(d,g,x,m,p){let _=(d-Ns)*.5,y=(ss-g)*.5,v=Math.max(0,Math.ceil(_-x)),w=Math.min(ln-1,_+x|0),S=Math.max(0,Math.ceil(y-x)),E=Math.min(ki-1,y+x|0),R=1/(x*x);for(let b=S;b<=E;b++){let M=(b-y)*(b-y);for(let A=v;A<=w;A++){let L=(b*ln+A)*4+m,D=1-((A-_)*(A-_)+M)*R;D>0&&(s[L]=Math.max(s[L],Math.min(1,2.5*D)*p))}}}function l(d,g,x,m,p){let _=Math.ceil(Math.hypot(x-d,m-g)/1.42);for(let y=0;y<_;y++){let v=y/_;c(d+v*(x-d),g+v*(m-g),p*.34,1,236)}}for(let d of e)l(...d);for(let d=-1;d<=1;d+=2){let g,x;for(let m=o.z+990;m>o.z-2560;m-=10){let p=o.x+d*(283+97*Math.cos(.0048*m+d)+43*Math.sin(m*.007)+18*Math.sin(m*.012+d)),_=n.ground(p,m);if(_<n.water+2||_>o.y+115){g=null;continue}g!=null&&l(g,x,p,m,d===1?7.1:5.6),g=p,x=m}}let[h,u,f]=i.sun;for(let d of t){let g=d.type===Re,x=d.type===Ie,m=d.h/u,p=Math.max(1,g?d.w*.58:x?Math.max(d.w,d.d)*.65:d.w*.51),_=g?5:x?Math.max(4,Math.ceil(m/p*.7)):3;for(let y=0;y<_;y++){let v=y/_,w=p*(g&&d.tile<4?1.17-.63*v:1);c(d.x-h*v*m,d.z-f*v*m,w,0,x?219:183)}g&&c(d.x,d.z,1.3+p*2.19,3,137),x&&c(d.x,d.z,p+.6,1,156)}return s}var os=0,Oo=1,ye=2,rs=3,Bo=4,Os=5,rf=6,gm=7,of=8,Il=9,af=10,K_={1:[11297355,9387308],4:[14280940,7901616],5:[14195050,9853250],7:[10932709,5273765]};function j_(n,t){let{world:e,info:i}=n,{half:s,radius:r,pier:o,rise:a,top:c,count:l}=t,h=t.depth/2,u=r*2+o,f=dn(521+e.theme*97+t.id*3),d=t.style==="rock",g=t.style==="steel",[x,m]=K_[e.theme]||[i.stone,i.stone],p=g?2569802:13078631,_=g?16732964:16770747,y=g?1.78:2.2,v=c-(g?1.56:1.3),[w,S,E]=i.sun,R=i.sunlight,b=e.theme===7,M=[],A=[],L=-a;function D(q,et,st,dt,vt,I,ot=1,nt=ot){let lt=et[0]-q[0],Q=et[1]-q[1],_t=et[2]-q[2],ht=dt[0]-q[0],Et=dt[1]-q[1],Zt=dt[2]-q[2],te=Q*Zt-_t*Et,P=_t*ht-lt*Zt,T=lt*Et-Q*ht,W=Math.hypot(te,P,T);if(W<1e-6)return;let tt=M.length/9,at=(b?.51:.75)+.14*P/W,Z=Math.max(0,(te*w+P*S+T*E)/W)*(b?.48:.6),Tt=Math.abs(P)>Math.abs(T)&&Math.abs(P)>Math.abs(te)?1:Math.abs(te)>Math.abs(T)?0:2,ut=(vt>>16)*(I===Os?1:at*(b?.65:.95)+Z*(R>>16)/255),Pt=(vt>>8&255)*(I===Os?1:at*(b?.88:1)+Z*(R>>8&255)/255),Dt=(vt&255)*(I===Os?1:at*1.12+Z*(R&255)/255),ft=I===rf||I===of||I===gm;function Mt(Ot,kt,wt,qt){let F=Ot[0],pt=Ot[1],yt=Ot[2];M.push(t.x+F,t.y+pt,t.z+yt,ft?wt:Tt===0?yt:F,ft?qt:Tt===1?yt:pt,Math.min(255,ut*kt),Math.min(255,Pt*kt),Math.min(255,Dt*kt),I)}Mt(q,ot,0,0),Mt(et,ot,1,0),Mt(st,nt,1,1),Mt(dt,nt,0,1),A.push(tt,tt+1,tt+2,tt,tt+2,tt+3)}function k(q,et,st,dt,vt,I,ot,nt,lt){D([q,st,vt],[et,st,vt],[et,st,dt],[q,st,dt],I,ot,nt,lt)}function U(q,et,st,dt,vt,I,ot,nt,lt=-h,Q=h){D([q,et,dt>0?Q:lt],[q,et,dt>0?lt:Q],[q,st,dt>0?lt:Q],[q,st,dt>0?Q:lt],vt,I,ot,nt)}function z(q,et,st,dt){let vt=Math.floor((q+s)*.5)+1,I=Q=>{let _t=Math.floor((Q+s)*.5)*2-s,ht=Kn(t,_t)-t.y;return ht+(Kn(t,_t+2)-t.y-ht)*(Q-_t)*.5},ot=q,nt=st,lt=I(q);for(;ot<et;){let Q=Math.min(et,vt++*2-s),_t=st+(dt-st)*(Q-q)/(et-q),ht=I(Q);if(Q-ot>1e-6){D([ot,lt,h],[Q,ht,h],[Q,ht,-h],[ot,lt,-h],x,os);let Et=.65+$((nt+a)/a)*.29;N([ot,nt],[Q,_t],[Q,ht],[ot,lt],x,os,Et,1.08)}ot=Q,nt=_t,lt=ht}}function V(q,et,st,dt){let vt=-a-5;for(let lt=0,Q=Math.ceil((et-q)/3);lt<=Q;lt++)for(let _t=0;_t<=4;_t++)vt=Math.min(vt,e.ground(t.x+q+(et-q)*lt/Q,t.z-h+h*_t/2)-t.y-12);L=Math.min(L,vt);let I=-a,ot=d?m:g?10003882:p,nt=d?os:Oo;U(q,vt,st?Kn(t,q)-t.y:I,-1,ot,nt,.61,.95),U(et,vt,dt?Kn(t,et)-t.y:I,1,ot,nt,.61,.95),d?z(q,et,vt,vt):xt(q,et,st,dt,vt)}function N(q,et,st,dt,vt,I,ot=1,nt=ot,lt=0){let Q=h+lt,_t=Et=>[Et[0],Et[1],Q],ht=Et=>[Et[0],Et[1],-Q];D(_t(q),_t(et),_t(st),_t(dt),vt,I,ot,nt),D(ht(et),ht(q),ht(dt),ht(st),vt,I,ot,nt)}function X(q,et,st,dt,vt,I,ot=1,nt=ot,lt=0){N([q,et],[st,et],[st,dt],[q,dt],vt,I,ot,nt,lt)}function it(q,et,st,dt,vt,I,ot){let nt=vt*.5/Math.hypot(st-q,dt-et),lt=(dt-et)*nt,Q=(q-st)*nt;N([q+lt,et+Q],[st+lt,dt+Q],[st-lt,dt-Q],[q-lt,et-Q],I,ye,.74,1.26,ot)}function xt(q,et,st,dt,vt){let I=q+(st?0:y),ot=et-(dt?0:y),nt=-a-2.5,lt=g?10003882:p,Q=(I+ot)/2,_t=Math.min(g?2.1:2.54,(et-q)*.36);if(X(q,vt,et,nt,lt,Oo,.48,1.14),X(q,nt,et,nt+.46,g?3753557:7096115,ye),X(q,nt+.46,et,-a-.34,g?15915201:_,rs),X(q,-a-.34,et,-a,g?7679009:9004370,ye),X(I,-a,ot,v,p,g?Il:Oo,1,.76),st||dt)return;let ht=_t*.66;if(g){for(let Et of[-1,1]){let Zt=Q+Et*_t;X(Zt-.56,vt,Zt+.56,nt,5465717,ye,.64,1.12,.034),X(Zt-.34,vt,Zt-.13,nt,10993084,ye,.67,1.14,.086)}X(q,nt-3.72,et,nt-2.7,_,ye,.85,1.11,.11),X(q,nt-2.7,et,nt-2.26,16775131,ye,1,1,.11),X(Q-ht,-a,Q+ht,v,_,ye,.79,1.1,.055),X(Q-ht*.32,-a,Q+ht*.32,v,7743002,ye,1,.79,.11);for(let Et=-a+2.8;Et<v-.45;Et+=6)X(Q-ht,Et,Q+ht,Et+.36,15114092,ye,1,1,.128)}else{N([Q-_t,nt],[Q+_t,nt],[Q+ht,v],[Q-ht,v],16175018,rs,.76,1.04,.041);let Et=-a+1,Zt=v-4;X(Q-ht*.71,Et,Q+ht*.71,Zt,6502441,rs,.73,.86,.071),X(Q-ht*.48,Et+.34,Q+ht*.48,Zt-.34,11363139,rs,1,.78,.106),X(Q-_t,Zt,Q+_t,Zt+.58,7029814,ye,1,1,.118),X(Q-_t,Zt+.58,Q+_t,Zt+1.04,_,ye,1.11,1.13,.118),X(Q-1,v-2.55,Q+1,v-.63,4271144,ye,.91,1.15,.086),X(Q-.67,v-2.21,Q+.67,v-.92,16755508,Os,1,1,.124),X(Q-.48,v-2.04,Q+.48,v-1.09,16773078,Os,1,1,.14)}}function bt(q){let et=r+y,st=r>32?6:4,dt=vt=>-a+(a+y)*Math.sqrt(1-(vt/et)**2);for(let vt of[-1,1])for(let I=0;I<st;I++){let ot=et*I/st,nt=et*(I+1)/st,lt=dt(ot),Q=dt(nt),_t=q+vt*ot,ht=q+vt*nt,Et=e.theme===6?15486501:16738869;it(_t,lt+.09,ht,v-.25,.74,Et,.075),it(ht,Q-.24,ht,v,.87,_,.095),X(ht-.66,v-1.22,ht+.66,v,16757867,rf,1,.86,.115),I>0&&X(_t-.65,lt-.41,_t+.65,lt+1.03,Et,rf,.84,1.1,.121)}it(q,y,q,v,.63,_,.126)}function It(q,et){let[st,dt]=q(et,0),[vt,I]=q(et+1,0),[ot,nt]=q(et,y),[lt,Q]=q(et+1,y),_t=g?11947571:11767667,ht=g?gm:of,Et=g?.64:.54;D([st,dt,-h],[vt,I,-h],[vt,I,0],[st,dt,0],_t,g?Il:rs,.98,Et),D([st,dt,0],[vt,I,0],[vt,I,h],[st,dt,h],_t,g?Il:rs,Et,.98);let Zt=et===$n/2||et===$n/2-1,te=g?1:.79+f()*.27,P=Zt?g?16772546:13586473:_,T=[st,dt],W=[vt,I],tt=[ot,nt],at=[lt,Q];if(N(T,W,at,tt,P,ht,te,te*1.04),N(tt,at,[lt,v],[ot,v],p,g?Il:Oo,g?1.16:1,.64),Zt){let Z=et===$n/2?0:1,[Tt,ut]=q(et+Z*.61,.64),[Pt,Dt]=q(et+1-(1-Z)*.61,.64);N([Tt,ut],[Pt,Dt],[Pt,Dt+.72],[Tt,ut+.72],16760152,Os,1,1,.092)}}function Xt(){let q=-s,et=s,st=h-$s,dt=g?3356998:7824471;function vt(ot,nt,lt=dt,Q=Bo,_t=1,ht=_t){k(q,et,c,ot,nt,lt,Q,ht,_t)}for(let ot of[-1,1]){let nt=g?st-1.41:1.47,lt=st-.53,Q=E*ot>0?.54:.75;if(vt(ot<0?-st:lt,ot<0?-lt:st,dt,Bo,ot<0?Q:.97,ot<0?.97:Q),vt(ot<0?-lt:nt,ot<0?-nt:lt,g?7564390:11773071,Bo,.78),g)vt(ot<0?-nt:nt-.154,ot<0?-nt+.154:nt,15853006,ye),vt(ot<0?-nt+.154:.105,ot<0?-.105:nt-.154);else{let _t=ot*.74;vt(ot<0?-nt:_t+.104,ot<0?_t-.104:nt,dt,af),vt(_t-.104,_t-.051,3681061,ye),vt(_t-.051,_t+.051,14145233,ye),vt(_t+.051,_t+.104,4403241,ye)}}if(g)for(let ot=q;ot<et;ot+=10){let nt=Math.min(et,ot+5.4);k(ot,nt,c,-.105,.105,16770209,ye),nt<et&&k(nt,Math.min(ot+10,et),c,-.105,.105,dt,Bo)}else vt(-.636,.636,dt,af);X(q,v,et,v+.25,g?7867657:5714724,ye),X(q,v+.25,et,c-.24,g?_:13735786,g?ye:rs,.93,1.12),X(q,c-.24,et,c,4666670,ye),X(q,c,et,c+An,g?16308926:16175012,ye,.83,1.29);for(let ot of[-1,1]){let nt=ot*s,lt=-nt,Q=ot*st,_t=c+An;D([nt,c,Q],[lt,c,Q],[lt,_t,Q],[nt,_t,Q],11182999,ye,.6,1),k(q,et,c+An,ot===1?st:-h,ot===1?h:-st,15194044,ye),U(s*ot,c,c+An,ot,_,ye,1,1,-h,-st),U(s*ot,c,c+An,ot,_,ye,1,1,st,h)}let I=Math.floor((s-.5)/7);for(let ot=-I;ot<=I;ot++){let nt=7*ot;X(nt-.4,c-.24,nt+.4,c+An,g?3684415:6374971,ye,.88,1.06,.033),X(nt-.29,c+.07,nt+.29,c+.61,16764021,Os,1,1,.121)}}function Nt(q,et){let st=$n;function dt(vt,I){if(I===0){let nt=Ks(t,et,vt);return[nt.u,nt.y-t.y]}let ot=Math.PI*(vt/st-.5);return[q+(r+I)*Math.sin(ot),-a+(a+I)*Math.cos(ot)]}g&&bt(q);for(let vt=0;vt<st;vt++){if(!d){It(dt,vt);continue}let[I,ot]=dt(vt,0),[nt,lt]=dt(vt+1,0);D([I,ot,-h],[nt,lt,-h],[nt,lt,0],[I,ot,0],m,os,.93,.56),D([I,ot,0],[nt,lt,0],[nt,lt,h],[I,ot,h],m,os,.56,.93),z(I,nt,ot,lt)}}let j=-s;for(let q=0;q<l;q++){let et=(q-(l-1)*.5)*u;V(j,et-r,q===0,!1),Nt(et,q-(l-1)*.5),j=et+r}V(j,s,!1,!0),d||Xt();let rt=c+(d?6.1:An);return{vertices:Float32Array.from(M),indices:Uint16Array.from(A),bounds:{x:t.x,y:t.y+(L+rt)/2,z:t.z,rx:s,ry:(rt-L)/2,rz:h+.2}}}function Q_(n){let t=Math.ceil(4*n.half),e=(n.count-1)/2,i=new Float32Array(2*t+1),s=new Float32Array(i.length);i.fill(-1/0);for(let r=-e;r<=e;r++){let o=Ks(n,r,0);for(let a=1;a<=$n;a++){let c=Ks(n,r,a),l=(c.y-o.y)/(c.u-o.u);for(let h=Math.ceil(o.u*4);h<c.u*4;h++)i[t+h]=o.y+(h*.25-o.u)*l;o=c}}for(let r=-t;r<=t;r++)s[r+t]=Kn(n,r*.25);return{half:t,base:i,top:s}}function tM({world:n,photo:t,info:e},i){let[s,r,o]=e.sun,{half:a,base:c,top:l}=Q_(i),h=i.style==="rock",u=i.y+i.top+(h?6:An),f=i.x-Ns,d=ss-i.z,g=i.depth*.5,x=335,m=1/o,p=g*Math.abs(m),_=Math.max(0,Math.ceil((d-g+Math.min(0,o*x))*.5)),y=Math.min(ki-1,Math.floor((d+g+Math.max(0,o*x))*.5));for(let v=_;v<=y;v++){let w=d-2*v,S=Math.max(0,-w*m-p),E=Math.min(x,-w*m+p),R=Math.max(0,Math.ceil((f-i.half-Math.max(s*S,s*E))*.5)),b=Math.min(ln-1,Math.floor((f+i.half-Math.min(s*S,s*E))*.5));for(let M=R;M<=b;M++){let A=n.ground(Ns+M*2,ss-v*2),L=Math.min(E,(u-A)/r);if(S>L)continue;let D=M*2-f,k=Math.max(1,Math.ceil((L-S)*.33));for(let U=0;U<=k;U++){let z=S+(L-S)*U/k,V=D+s*z;if(Math.abs(V)>i.half)continue;let N=A+z*r,X=a+Math.round(V*4);if(N<c[X]||N>l[X]&&(h||Math.abs(w+z*o)<g-$s))continue;let it=4*(v*ln+M);t[it]=Math.max(t[it],204*$((x-z)/104));break}}}}function Pl(n){let t=Un(n.world).map(e=>(tM(n,e),j_(n,e)));return aa(n.world)&&t.push(nM(n)),t}function xm(n,t,e){if(!e.length)return[];let i=t(Math.max(...e.map(s=>s.vertices.length/9))*n.point_size());return e.map(({vertices:s,indices:r,bounds:o})=>{let a=t(s.byteLength),c=t(r.length*4),l=new Float32Array(n.memory.buffer,a,s.length);l.set(s);for(let h=0;h<l.length;h+=9){l[h+3]*=.0625,l[h+4]*=.0625;let u=l[h+8];u===os&&(l[h+3]*=.41,l[h+4]*=.56),l[h+8]=u===os?0:u===Oo||u===rs||u===Bo||u===of||u===af?1:2}return new Uint32Array(n.memory.buffer,c,r.length).set(r),{...o,v:a,ii:c,scratch:i,elements:r.length,material:0,limit:5700}})}function eM({world:n,info:t,photo:e},i){let[s,r,o]=t.sun,a=r/s,c=o/s,l=512,h=512,u=new Float32Array(l*h).fill(1/0),f=(x,m)=>x+1640-m*c,d=(x,m)=>x-1230-m*a;for(let{a:x,b:m,c:p}of i){let _=f(x[2],x[0]),y=d(x[1],x[0]),v=f(m[2],m[0]),w=d(m[1],m[0]),S=f(p[2],p[0]),E=d(p[1],p[0]),R=(v-_)*(E-y)-(w-y)*(S-_);if(Math.abs(R)<1e-6)continue;let b=Math.max(0,Math.ceil(Math.min(_,v,S))),M=Math.min(l-1,Math.floor(Math.max(_,v,S))),A=Math.max(0,Math.ceil(Math.min(y,w,E))),L=Math.min(h-1,Math.floor(Math.max(y,w,E)));for(let D=A;D<=L;D++)for(let k=b;k<=M;k++){let U=((k-_)*(E-y)-(D-y)*(S-_))/R,z=((v-_)*(D-y)-(w-y)*(k-_))/R;if(U<0||z<0||U+z>1)continue;let V=k+D*l;u[V]=Math.min(u[V],x[0]+U*(m[0]-x[0])+z*(p[0]-x[0]))}}function g(x,m,p){let _=Math.round(f(p,x)),y=Math.round(d(m,x));return _<0||_>=l||y<0||y>=h?-1/0:x-u[_+y*l]}for(let x=-1510;x<=-1090;x+=2)for(let m=-172;m<=440;m+=2){let p=g(m,n.ground(m,x),x);if(p<1)continue;let _=2*((ss-x)*ln+(m-Ns));e[_]=Math.max(e[_],211*$((325-p)/130))}return g}function nM(n){let{faces:t,bounds:e}=ca(),i=eM(n,t),[s,r,o]=n.info.sun,a=[],c=[],l=new Map;for(let p of t)for(let _ of[p.a,p.b,p.c]){let y=l.get(_);y||(y={x:0,y:0,z:0,slots:[]},l.set(_,y)),y.x+=p.nx,y.y+=p.ny,y.z+=p.nz}for(let[p,_]of l){let y=Math.hypot(_.x,_.y,_.z)||1;_.x/=y,_.y/=y,_.z/=y;let[v,w,S]=p,E=w+1.7*Math.sin(.07*v+.032*S)+.86*Math.sin(.11*S+.045*v);_.silt=.9+.105*Math.sin(E*.46)+.053*Math.sin(E*1.34),_.glaze=Math.max(0,Math.cos(E*.16-.008*v))**7,_.light=$(1.2-i(v,w,S)*.21)}function h(p,_){let y=l.get(p),v=_.side===0,w=v&&p[3]<_.a[3],S=w?3:_.side;if(y.slots[S]!==void 0){c.push(y.slots[S]);return}let[E,R,b]=p,{x:M,y:A,z:L}=y,D=Math.max(0,M*s+A*r+L*o)*y.light,k=Math.max(0,A),U=v?.66*Math.exp((b+1310)/18)+Math.exp((-b-1470)/21)*(1.2+.47*M+.17*A):0,z=v?.17+U*.74:.64+.135*A+.12*k,V=y.glaze+.28*k,N=y.silt,X=v?-b+E*.24:_.side===1?E:E*.8+R*.18,it=v?w?uh:p[3]:_.side===1?R:-b,xt=(202+39*V)*(z+.65*D)+U*58,bt=(96+45*V)*(z+.59*D)+U*37+(v?6:3),It=(63+23*V)*(z+.42*D)+(v?20:17);y.slots[S]=a.length/9,c.push(y.slots[S]),a.push(E,R,b,X,it,Math.min(255,xt*N),Math.min(255,bt*N),Math.min(255,It*N),os)}for(let p of t)h(p.a,p),h(p.b,p),h(p.c,p);let{x0:u,x1:f,y0:d,y1:g,z0:x,z1:m}=e;return{vertices:Float32Array.from(a),indices:Uint16Array.from(c),bounds:{x:(u+f)/2,y:(d+g)/2,z:(x+m)/2,rx:(f-u)/2,ry:(g-d)/2,rz:(m-x)/2}}}var iM=`
attribute vec4 tint;
varying vec3 loc;
varying vec4 mat;
varying vec2 st;
void main(){
  loc=position;
  st=uv;
  mat=vec4(tint.rgb/255.,tint.a);
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
}
`,sM=`
uniform sampler2D rockMap,earthMap,veinMap;
uniform vec3 sun,skyTop,haze;
uniform float climate;
uniform vec4 pilot;
varying vec3 loc;
varying vec4 mat;
varying vec2 st;
`+Cl+`
float hash(vec2 k){
  vec3 p=fract(vec3(k.xyx)*vec3(.1031,.11369,.13787));
  p+=dot(p,p.yzx+19.19);
  return fract((p.x+p.y)*p.z);
}
float mason(vec2 p,vec2 fw){
  vec2 id=floor(p);
  p.x+=hash(vec2(id.y,33.));
  id.x=floor(p.x);
  vec2 brick=fract(p);
  vec2 d=min(brick,1.-brick);
  vec2 g=smoothstep(vec2(.017,.035)-fw,vec2(.024,.048)+fw,d);
  float m=min(g.x,g.y);
  float q=(hash(id)-.5)*.28;
  float lip=(1.-smoothstep(.07,.135+fw.y,d.y))*sign(.5-brick.y);
  return (q+(m-1.)*.29-m*lip*.098)*(1.-smoothstep(.18,1.2,max(fw.x,fw.y)));
}
void main(){
  vec3 ray=loc-cameraPosition;
  float d=length(ray);
  vec3 rgb=mat.rgb;
  vec2 dx=dFdx(st),dy=dFdy(st),fw=abs(dx)+abs(dy);
  vec3 n=normalize(cross(dFdx(loc),dFdy(loc)));
  if(mat.w<.5){
    vec3 broad=textureGrad(earthMap,st*.0053,dx*.0053,dy*.0053).rgb;
    float fault=dot(broad,vec3(.25,.62,.13))-.52;
    bool cold=climate==4.||climate==7.;
    bool red=climate==1.;
    vec2 scale=vec2(.019,red?.052:.021);
    vec2 slab=st*scale;
    slab.y+=fault*.031+st.x*(red?.0013:.0044);
    vec2 du=dx*scale,dv=dy*scale;
    vec3 rough=textureGrad(rockMap,slab,du,dv).rgb;
    vec3 vein=textureGrad(veinMap,st*.091,dx*.091,dy*.091).rgb;
    float grain=dot(rough,vec3(.25,.62,.13))-.578;
    float ledge=dot(vein,vec3(.18,.64,.18))-.5;
    float cut=1.-smoothstep(-.33,-.08,grain);
    float bed=sin(st.y*.65+fault*4.+sin(st.x*.09)*1.8);
    float agate=clamp(1.+fault*.67+grain*1.3+ledge*.51-cut*.05+.032*bed,.26,1.59);
    if(cold){
      float ice=clamp(.4+fault*1.42+ledge*.68+.45*n.y,0.,1.);
      rgb*=mix(vec3(.71,.8,.85),vec3(1.23,1.19,1.2),ice);
      agate=mix(agate,1.01,ice*.65);
    }else if(red){
      rgb*=mix(vec3(.87,.82,.85),vec3(1.05,1.01,.97),smoothstep(-.25,.25,grain+fault+.14*bed));
    }
    rgb*=agate;
  }else if(mat.w<1.5||abs(mat.w-3.)<.5){
    vec2 sc=mat.w<1.5?vec2(.7,1.49):vec2(.46,.94);
    vec3 v=textureGrad(earthMap,st*.136,dx*.136,dy*.136).rgb;
    vec3 m=textureGrad(rockMap,st*.037,dx*.037,dy*.037).rgb;
    rgb*=1.+mason(st*sc+(v.rg-.5)*.08,fw*sc)+(v.g-.53)*.55+(m.g-.59)*.4;
  }else if(mat.w<3.5){
    vec3 v=textureGrad(veinMap,st*.1,dx*.1,dy*.1).rgb;
    rgb*=1.+(v.g-.5)*.22;
    rgb+=.16*pow(max(dot(reflect(ray/d,n),sun),0.),18.);
  }else if(mat.w<4.5||mat.w>9.5){
    vec3 v=textureGrad(earthMap,st*.13,dx*.13,dy*.13).rgb;
    rgb*=1.+(v.g-.53)*.72;
    if(mat.w>9.5){
      float w=fw.x*.66;
      float tie=1.-smoothstep(.18-w,.19+w,abs(fract(st.x*1.48)-.5));
      float bolts=1.-smoothstep(.11,.19+fw.y,abs(abs(st.y)-.743));
      float mask=mix(tie,.37,smoothstep(.14,.71,w));
      rgb*=1.-.37*mask-.43*bolts;
    }else{
      float wear=fract(abs(st.y)*.29);
      rgb*=1.-.23*smoothstep(.57,.87,cos(abs(st.y)*4.39))*wear;
    }
  }else if(mat.w>5.5){
    float wear=textureGrad(veinMap,st*.57,dx*.57,dy*.57).r-.48;
    if(mat.w>8.5){
      vec2 line=abs(fract(st*.32+.5)-.5);
      vec2 join=1.-smoothstep(vec2(0.),.012+fw*.32,line);
      float seam=max(join.x,join.y);
      float rib=fract(st.x*1.46)*2.-1.;
      rgb*=1.+wear*.17-.38*seam+.053*rib*(1.-smoothstep(.02,.6,fw.x));
    }else{
      vec2 edge=min(st,1.-st);
      vec2 rim=1.-smoothstep(vec2(.0),vec2(.05)+fw,edge);
      float antialias=1.-smoothstep(.04,.8,max(fw.x,fw.y));
      float shade=max(rim.x,rim.y);
      rgb*=1.+wear*(mat.w>7.5?.4:.124)-shade*.58*antialias;
      if(mat.w>7.5){
        rgb*=1.+(.49-st.y)*.13;
      }else{
        bool girder=mat.w>6.5;
        if(girder){
          float flange=1.-smoothstep(.09,.112+fw.y,edge.y);
          rgb=mix(rgb,vec3(.97,.62,.32)*(.95-.36*shade),flange);
        }
        vec2 p=girder?vec2(abs(fract(st.x*6.)-.5),edge.y-.16):edge-.22;
        if(girder)p.y*=3.2;
        float r=girder?.13:.096;
        float w=fw.x*(girder?2.:.4)+fw.y*(girder?1.:.4);
        vec2 pin=vec2(p.x,p.y*sign(st.y-.5));
        float stud=1.-smoothstep(r-w,r+w,length(p));
        float shadow=1.-smoothstep(r-w,r*1.2+w,length(pin-vec2(.012,.054)));
        float gloss=1.-smoothstep(0.,r*.81+w,length(pin+vec2(.024,.04)));
        rgb+=vec3(.72,.58,.37)*((stud*.19+gloss*.8-shadow*.4)*(1.-smoothstep(.069,.59,w)));
      }
    }
  }
  rgb*=projectedShadow(loc,max(0.,dot(n,sun)));
  float golden=max(dot(ray,sun)/max(1.,d),0.);
  float mist=1.-exp2(-d*.000385);
  float glow=golden*golden*golden;
  vec3 sky=mix(haze*.66+skyTop*.18,haze,clamp(mist*1.25+glow*.69,0.,1.));
  gl_FragColor=vec4(mix(rgb,sky,mist*(.94+.06*glow)),1.);
}
`;function vm(n,t,e){let i=new ve({name:"Viaduct",uniforms:e.uniforms,vertexShader:iM,fragmentShader:sM,toneMapped:!1});for(let s of Pl(t)){let r=new Ae,o=new Sr(s.vertices,9);r.setAttribute("position",new qe(o,3,0)),r.setAttribute("uv",new qe(o,2,3)),r.setAttribute("tint",new qe(o,4,5)),r.setIndex(new Te(s.indices,1)),r.computeBoundingSphere();let a=new me(r,i);a.renderOrder=-1,n.add(a)}return i}function ym(n,t){let e=new Int16Array(13312),i=0;for(let s of n){if(s.step!==4||-s.z<384)continue;let r=(s.x-s.rx- -512)/16,o=(-s.z-s.rx-384)/16;if(r<0||o<0||r+8>64||o+8>104)return null;for(let a=0;a<8;a++)for(let c=0;c<8;c++){let l=(o+a)*64+r+c,h=1/0,u=-1/0,f=3*(s.offset+4*(33*a+c))+1;for(let d=0;d<=4;d++,f+=99)for(let g=0;g<=4;g++){let x=t[f+3*g];h=Math.min(h,x),u=Math.max(u,x)}e[l]=Math.floor(h),e[l+6656]=Math.ceil(u),i++}}return i===6656?e:null}function cf(n,t,e,i,s,r){let o=Math.floor((t-s)/16),a=Math.floor((t+s)/16),c=Math.floor((e-s)/16),l=Math.floor((e+s)/16);if(o<0||a>=64||c<0||l>=104)return!1;if(r){for(let h=c;h<=l;h++)for(let u=h*64+o;u<=h*64+a;u++)if(n[u]<i)return!1}else for(let h=c;h<=l;h++)for(let u=6656+h*64+o;u<=6656+h*64+a;u++)if(n[u]>i)return!1;return!0}function lf(n,t,e,i,s,r,o,a,c=.5){let l=t.x- -512,h=-t.z-384,u=t.y;for(let f=c;f>=.0625;f*=.5){if(!cf(n,l+e*f,h+i*f,u+s*f+a,r*f+a,!0))continue;if(cf(n,l+e/32,h+i/32,u+o/32-a,r/32+a,!1))return!0;let d=f*.5;if(cf(n,l+e*d,h+i*d,u+o*d-a,r*d+a,!1))return!0}return!1}function _m(n,t,e,i,s,r,o){if(!n||i.d<64||i.d>2080)return n;let a=Math.abs(s)+i.rx,c=Math.abs(r)+i.ry,l=Math.abs(o)+i.rx;if(a*a+c*c+l*l>2730*2730)return n;if(lf(t,e,s,-o,r+i.ry,i.rx,r-i.ry,10))return 0;if(i.key===4)return n;let h=i.rx*.25;for(let u=n;u;u&=u-1){let f=31-Math.clz32(u&-u),d=s+((f&3)*2-3)*h,g=-o+((f>>2)*2-3)*h;lf(t,e,d,g,r+i.boxes[f*2+1],h,r+i.boxes[f*2],i.mask&1<<f?10:6)&&(n^=1<<f)}return n}function Mm(n,t,e,i,s,r){let o=e.extra||0,a=Math.max(e.rx,e.rz)+o,c=e.ry+o,l=Math.abs(i)+a,h=Math.abs(s)+c,u=Math.abs(r)+a,f=l*l+h*h+u*u;return f>5460*5460?!1:lf(n,t,i,-r,s+c,a,s-c,6,f>2730*2730?.25:.5)}var hf=[];for(let n=1;n<=16;n*=2){let i=function(s,r){let o=e(s,r),a=o+n,c=o+n*Wt,l=c+n;if(n===1||s&&r&&s+n!==xe&&r+n!==xe){t.push(o,a,c,c,a,l);return}let h=e(s+(n>>1),r+(n>>1));function u(f,d,g,x){if(!x){t.push(f,d,h);return}for(let m=0;m<n;m++,f+=g)t.push(f,f+g,h)}u(o,a,1,r===0),u(a,l,Wt,s+n===xe),u(l,c,-1,r+n===xe),u(c,o,-Wt,s===0)},t=[],e=(s,r)=>r*Wt+s;for(let s=0;s<xe;s+=n)for(let r=0;r<xe;r+=n)i(r,s);hf.push(Uint16Array.from(t))}function rM(n,t){let e=[...n.leaves].sort((i,s)=>s.step-i.step);for(let i of e){let s=i.step,r=i.size*.5;for(let o=0;o<4;o++){let a=o===0?-1:o===1?1:0,c=o===2?-1:o===3?1:0,l=n.tile(i.x+r+a*(r+.001),i.z+r+c*(r+.001));if(l.step<=s)continue;let h=o===1?xe:0,u=o===3?xe:0,f=a?Wt:1,d=(i.offset+h+u*Wt)*4,g=(i.x+h*s-l.x)/l.step,x=(i.z+u*s-l.z)/l.step,m=a?x:g,p=l.offset+(a?g:x*Wt);for(let _=0;_<=xe;_++,m+=s/l.step,d+=4*f){let y=Math.floor(m),v=m-y,w=4*(p+y*f),S=4*(p+Math.ceil(m)*f);for(let E=0;E<4;E++)t[d+E]=Math.round((1-v)*t[w+E]+v*t[S+E])}}}}function Or(n,t){let{leaves:e,dem:i}=n,s=new Float32Array(Qn*3),r=new Int8Array(Qn*4),o=[];for(let a of e){let c=-1e9,l=1e9,h=a.step;for(let f=0;f<=xe;f++)for(let d=0;d<=xe;d++){let g=a.offset+f*Wt+d,x=a.x+h*d,m=a.z+h*f,p=i[g];s[g*3]=x,s[g*3+1]=p,s[g*3+2]=-m,c=Math.max(c,p),l=Math.min(l,p);let _=d?i[g-1]:n.ground(x-h,-m),y=d<xe?i[g+1]:n.ground(x+h,-m),v=f?i[g-Wt]:n.ground(x,h-m),w=f<xe?i[g+Wt]:n.ground(x,-m-h),S=_-y,E=w-v,R=127/Math.sqrt(S*S+E*E+4*h*h);r[g*4]=Math.round(S*R),r[g*4+1]=Math.round(h*2*R),r[g*4+2]=Math.round(E*R),r[g*4+3]=Math.round(((t[g]>>3)/31*.75+.25)*(1-(t[g]&7)*.062)*127)}let u=a.size*.5;o.push({offset:a.offset,x:a.x+u,y:(c+l)*.5,z:-a.z-u,rx:u,ry:(c-l)*.5,rz:u,step:h})}return rM(n,r),{xyz:s,attrs:r,patches:o}}function Ll(n,t,e,i,s,r=12){let o=e*t.fx+i*t.fy+s*t.fz,a=e*t.rx+i*t.ry+s*t.rz,c=e*t.ux+i*t.uy+s*t.uz,l=Math.abs,h=t.hw,u=t.hh,f=n.rx,d=n.ry,g=n.rz;return o+l(t.fx)*f+l(t.fy)*d+l(t.fz)*g>=-r&&a+o*h+l(t.rx+h*t.fx)*f+l(t.ry+h*t.fy)*d+l(t.rz+h*t.fz)*g>=-r&&-a+o*h+l(t.rx-h*t.fx)*f+l(t.ry-h*t.fy)*d+l(t.rz-h*t.fz)*g>=-r&&c+o*u+l(t.ux+u*t.fx)*f+l(t.uy+u*t.fy)*d+l(t.uz+u*t.fz)*g>=-r&&-c+o*u+l(t.ux-u*t.fx)*f+l(t.uy-u*t.fy)*d+l(t.uz-u*t.fz)*g>=-r}function Br(n,t,e,i){let s=Math.max(0,Math.abs(t)-n.rx),r=Math.max(0,Math.abs(e)-n.ry),o=Math.max(0,Math.abs(i)-n.rz);return Math.sqrt(s*s+r*r+o*o)}var uf=hf.map((n,t)=>{let e=t===4?1:4,i=Array.from({length:e*e},()=>[]),s=xe/e;for(let a=0;a<n.length;a+=3){let c=n[a],l=n[a+1],h=n[a+2],u=Math.min(c%Wt,l%Wt,h%Wt),f=Math.floor(Math.min(c,l,h)/Wt),d=Math.floor(f/s)*e+Math.floor(u/s);i[d].push(c,l,h)}let r=new Uint16Array(n.length),o=[0];for(let a of i)r.set(a,o[o.length-1]),o.push(o[o.length-1]+a.length);return{layout:r,offsets:o}});function oM(n,t){let e=new Float32Array(32);for(let i=0;i<4;i++)for(let s=0;s<4;s++){let r=1/0,o=-1/0,a=n.offset+8*(s+i*Wt);for(let l=0;l<=8;l++,a+=Wt)for(let h=0;h<=8;h++){let u=t[3*(a+h)+1];r=Math.min(r,u),o=Math.max(o,u)}let c=(s+i*4)*2;e[c]=r-n.y,e[c+1]=o-n.y}return e}function aM(n,t){let{fx:e,fy:i,fz:s,rx:r,ry:o,rz:a,ux:c,uy:l,uz:h}=t,u=t.hw+.034*(1+t.hw*t.hw)+.036*t.hh+.018,f=t.hh+.034*(1+t.hh*t.hh)+.036*t.hw+.018;Vo(n,0,e,i,s),Vo(n,5,u*e+r,u*i+o,u*s+a),Vo(n,10,u*e-r,u*i-o,u*s-a),Vo(n,15,f*e+c,f*i+l,f*s+h),Vo(n,20,f*e-c,f*i-l,f*s-h)}function Vo(n,t,e,i,s){n[t]=e,n[t+1]=i,n[t+2]=s,n[t+3]=Math.abs(e)+Math.abs(s),n[t+4]=Math.abs(i),n[25+t/5]=5.5*Math.sqrt(e*e+i*i+s*s)+.25}function cM(n,t,e,i,s,r,o){let a=0;for(let c=0;c<25;c+=5){let l=t*n[c]+e*n[c+1]+i*n[c+2]+o,h=s*n[c+3]+r*n[c+4];if(l<-h)return-1;l<h&&(a|=1<<c/5)}return a}function lM(n,t,e,i,s,r){let o=65535,a=e.rx*.25,c=e.boxes;for(let l=0;n;l++,n>>=1)if(n&1){let h=l*5,u=i*t[h]+s*t[h+1]+r*t[h+2]+a*t[h+3]+t[l+25],f=a*t[h],d=-a*t[h+2],g=t[h+1],x=u-3*(f+d);for(let m=0;m<16;m+=4,x+=2*d){let p=m*2+(g>0?1:0),_=0;x+c[p]*g<0&&(_=1),x+2*f+c[p+2]*g<0&&(_|=2),x+4*f+c[p+4]*g<0&&(_|=4),x+6*f+c[p+6]*g<0&&(_|=8),o&=~(_<<m)}}return o}function hM(n){if(n.cache===n.key)return;let{layout:t,offsets:e}=uf[n.key],i=n.ids=new Uint32Array(t.length);for(let s=0;s<t.length;s++)i[s]=t[s]+n.offset;if(n.cache=n.key,n.parts=e.length>2?new Array(16):null,n.parts)for(let s=0;s<16;s++)n.parts[s]=i.subarray(e[s],e[s+1])}function uM(n,t){for(let e=0;e<25;e+=5){let i=n[e],s=n[e+1],r=n[e+2],o=i*t.fx+s*t.fy+r*t.fz,a=i*t.rx+s*t.ry+r*t.rz,c=i*t.ux+s*t.uy+r*t.uz;if(o<=t.hw*Math.abs(a)+t.hh*Math.abs(c))return!1}return!0}var bm=[0,89,195,392,737],fM=(n,t)=>n.d-t.d,Nr=class{constructor(t,e=null,{orderOnly:i=!1,occlusion:s=!1}={}){this.patches=t,this.order=[],this.used=0,this.keys=new Int8Array(t.length).fill(-1),this.indices=i?null:new Uint32Array(3*352*1024),this.planes=new Float64Array(30),this.crop=!!e,e&&(this.patches=t.map(r=>({offset:r.offset,x:r.x,y:r.y,z:r.z,rx:r.rx,ry:r.ry,rz:r.rz,step:r.step,v:r.v,boxes:oM(r,e),cache:-1,ids:null,parts:null,d:0,key:-1,mask:0,next:0}))),this.ridge=e&&s&&!i?ym(this.patches,e):null}refresh(t){let e=!1,{keys:i,patches:s,order:r,indices:o,planes:a}=this;if(this.cx!==void 0){let u=(t.x-this.cx)**2+(t.y-this.cy)**2+(t.z-this.cz)**2,f=t.fx*this.fx+t.fy*this.fy+t.fz*this.fz,d=t.ux*this.ux+t.uy*this.uy+t.uz*this.uz;if(u<28&&f>.9997&&d>.9997&&t.hw<=this.hw+.01&&t.hh<=this.hh+.01&&t.hw>=this.hw-.06&&t.hh>=this.hh-.06&&uM(a,t))return!1}this.cx=t.x,this.cy=t.y,this.cz=t.z,this.fx=t.fx,this.fy=t.fy,this.fz=t.fz,this.ux=t.ux,this.uy=t.uy,this.uz=t.uz,this.hw=t.hw,this.hh=t.hh,aM(a,t);let c=t.z<=-240&&t.z>=-1700?this.ridge:null,l=0;for(let u=0;u<s.length;u++){let f=s[u],d=f.x-t.x,g=f.y-t.y,x=f.z-t.z,m=Br(f,d,g,x),p=-1,_=m<6665?cM(a,d,g,x,f.rx,f.ry,17):-1;if(_>=0){let y=m/f.step;if(p=y<82?0:y<177?1:y<356?2:y<670?3:4,m>1200&&(p=Math.max(p,m>3700?3:m>2150?2:1)),i[u]>=0&&p===i[u]+1&&y<bm[p]&&m<1340&&(p=i[u]),f.key=p,f.d=m,r[l++]=f,this.crop){let v=_&&p!==4?lM(_,a,f,d,g,x):65535;c&&(v=_m(v,c,t,f,d,g,x)),v&~f.mask&&(e=!0),f.next=v}}p<0&&f.cache>=0&&f.cache<4&&m>f.step*bm[f.cache+1]+32&&(f.ids=null,f.parts=null,f.cache=-1),i[u]!==p&&(i[u]=p,e=!0)}if(r.length=l,!e)return!1;if(r.sort(fM),!o){if(this.crop)for(let u of r)u.mask=u.next;return!0}let h=0;for(let u of r)if(this.crop){if(!u.next){u.mask=0;continue}if(u.mask=u.next,hM(u),u.mask===65535)o.set(u.ids,h),h+=u.ids.length;else for(let f=u.mask;f;f&=f-1){let d=u.parts[31-Math.clz32(f&-f)];o.set(d,h),h+=d.length}}else{let f=hf[u.key];if(h+f.length>o.length)throw Error("Terrain index capacity exceeded");for(let d=0;d<f.length;d++)o[h++]=u.offset+f[d]}return this.used=h,!0}};var wm=Math.PI/180,Vr=class{constructor(){this.frame={},this.block={},this.reset()}reset(){this.angle=0,this.tilt=0,this.roll=0,this.alive=!1,this.arm=0,this.first=null,this.close=0,this.dive=0,this.overhead=0,this.speed=0}follow(t,e,i,s,r,o,a,c,l=!0){let h=this.frame,u=e.opening,f=e.phase==="ready",d=e.phase==="crashed",g=e.phase==="landed",x=d||g,m=e.phaseTime,p=$((e.g-1)*.15,-.3,.32),_=this.first!==o||!this.alive||!s||s>.48||f,y=Math.min(e.terrainDistance??32,e.clearance??32),v=l&&!x?O((e.v-17)/26)*(1-u):0,w=O((24-y)/22)*v,S=$(e.tuck||0)*v,E=O((e.v-9)/61);this.close=_||!l?w:Tn(this.close,w,w>this.close?7:3.5,s),this.dive=_||!l?S:Tn(this.dive,S,5,s),this.speed=_?E:Tn(this.speed,E,x?4:9,s);let R=this.speed,b=this.close,M=this.dive,A=O((e.time-.05)/1.45),L=e.bank,D=a?.x||0,k=a?.y||0,U=1-O((r-.52)/.92),z=Math.sin(Math.PI*$(e.time/.77)),V=l?(R*8e-4+b*.0014)*(.6+.5*M+Math.abs(p)+.34*Math.abs(L)):0,N=l?Math.sin(c*1.55)*.004*(1-A):0,X=V*(Math.sin(c*21.3)+.5*Math.sin(c*38.6))+N,it=$(At(-.695,At(e.airPath+.057,e.pitch-.087,.39),A),-1.38,.59),xt=-.385+.12*O((23-e.clearance)/22),bt=l?Math.sin(u*Math.PI)*.082:0,It=At(it,xt,u)+z*.102+bt;o&&(It-=At(.425,.344,U)*(1-O((e.time-.09)/.75)));let Xt=$((e.rollRate||0)*.36,-1,1)*v,Nt=L*(o?.68:.37)*(1-u*.43)+Xt*(.016+.019*b);l||(Nt=L*(o?.48:.2)*(1-u*.43));let j=e.yaw+v*L*(o?.067:.092);if(It-=v*p*.061+M*.023,o||(j-=At(.5,.22-.087*v-.078*b,A)*(1-u*.63),It=At(-.351,$(It-.126+.04*b,-1.27,-.12),A),It=At(It,-.232,u)),x&&(Nt*=1-O(m/.47),It=At(It,o?-.225:-.395,O(m/.67))),_)this.tilt=It,this.angle=j,this.roll=Nt,this.alive=!0;else{let I=j-this.angle;this.angle=Tn(this.angle,this.angle+Math.atan2(Math.sin(I),Math.cos(I)),o?19:8.7,s),this.tilt=Tn(this.tilt,It,o?13:8.1,s),this.roll=Tn(this.roll,Nt,o?14:9.8,s)}this.first=o;let rt=this.angle+D,q=g?O(m/1.8):0,et=$(this.tilt+k+X,-1.5,1.33),st=this.roll+V*Math.sin(23.1*c),dt=(6.4*b+3.8*M*(1-.58*b))*(1-.16*U),vt;if(o)vt=At(72.5,88,U)+(l?12.5:4)*R+dt+2*u,h.x=i.x,h.y=i.y,h.z=i.z,x&&(h.y=Math.max(h.y,t.height(h.x,h.z)+.35));else{rt-=.72*q,vt=At(62.5,78,U)+(l?12:5)*R+dt+3*u;let I=a?.zoom||1,ot=.54*v+.92*b+.38*M,nt=At(At(3.86,4.95,A)+.74*U+.28*R-ot,10.72+2.09*U,u)*I,lt=At(.05+.045*U,.128+.043*v+.043*b,A)*(1-u*.72);if(t.spanHulls&&e.phase==="flight"&&e.v>12){let Z=e.y+1.7;this.block.t=2,Ta(t.spanHulls,e.x,Z,e.z,e.x+e.vx*.36,Z+e.vy*.36,e.z+e.vz*.36,.12,this.block);let Tt=O((1-this.block.t)/.48);this.overhead=_?Tt:Tn(this.overhead,Tt,Tt>this.overhead?13:4,s);let ut=this.overhead*(1-O((Math.abs(D)+Math.abs(k))/.45));et=At(et,e.path+.064+k,ut),lt=At(lt,.064,ut)}else this.overhead=0;let Q=(1-A)*.265+u*2.54-1.38*q,_t=e.y+Q,ht=$(et-lt,-1.549,1.13),Et=Math.cos(ht),Zt=-Math.sin(ht),te=-Math.sin(rt)*Et,P=Math.cos(rt)*Et,T=nt,W=e.time<2||e.clearance<20?Math.max(8,Math.ceil(nt*2)):8,tt=nt/W;for(let Z=1;Z<=W;Z++){let Tt=Z*tt;if(t.height(e.x+te*Tt,e.z+P*Tt)+.24>_t+Zt*Tt){T=Math.max(.24,Tt-.18-tt);break}}t.sweep?.(e.x,_t,e.z,e.x+te*nt,_t+Zt*nt,e.z+P*nt,.22,this.block)&&(T=Math.min(T,Math.max(.24,nt*this.block.t-.16))),_||!this.arm||T<this.arm?this.arm=T:this.arm=Tn(this.arm,T,6,s),h.x=e.x+te*this.arm,h.y=_t+Zt*this.arm,h.z=e.z+P*this.arm;let at=t.height(h.x,h.z)+.25;h.y<at&&(h.y=at,et=-Math.atan2(h.y-_t,this.arm*Et)+lt)}return Oi(rt,et,st,h),h.fov=Math.min(vt,2*Math.atan(2.45/r)/wm),h.hh=Math.tan(h.fov*.5*wm),h.hw=h.hh*r,h.focal=.5/h.hh,h.aspect=r,h}};function ff(n){let t=Math.fround(n.x)*.119+Math.fround(n.z)*.913,e=t-Math.floor(t);return e>.997?0:e}function dM(n){n.sort((i,s)=>ff(i)-ff(s));let t=new Uint32Array(49),e=n.length;for(let i=0;i<=48;i++){let s=i/48,r=1-s*s*(3-2*s)+.003;for(;e&&ff(n[e-1])>r;)e--;t[i]=e}return t}function Dl(n,t,e=!1){let i=new Map,s=t===Re?168:200;for(let a of n){let c=Math.floor(a.x/s)+65536*Math.floor(-a.z/s),l=i.get(c);l||(l={members:[],x0:1e6,x1:-1e6,y0:1e6,y1:-1e6,z0:1e6,z1:-1e6},i.set(c,l)),l.members.push(a),e&&t===Re&&(l.extra=Math.max(l.extra||0,.24*a.h,a.w)),l.x0=Math.min(l.x0,a.x-a.w),l.x1=Math.max(l.x1,a.x+a.w),l.y0=Math.min(l.y0,a.y),l.y1=Math.max(l.y1,a.y+a.h),l.z0=Math.min(l.z0,a.z-a.d),l.z1=Math.max(l.z1,a.z+a.d)}let r=[...i.values()];r.sort((a,c)=>c.z0-a.z0);let o=0;for(let a of r){a.x=.5*(a.x0+a.x1),a.y=.5*(a.y0+a.y1),a.z=.5*(a.z0+a.z1),a.rx=a.x1-a.x,a.ry=a.y1-a.y,a.rz=a.z1-a.z,a.base=o,t===Re&&(e?a.cuts=dM(a.members):a.members.sort((c,l)=>l.h-c.h));for(let c of a.members)n[o++]=c;a.count=a.members.length,a.members=null,a.seen=!1,a.hidden=!1}return r}var df=11;function pM(n,t){for(let e=0;e<16;e+=4){let i=e<8,s=e%8?1:-1,r=i?n.hw:n.hh,o=n.fx*r+s*(i?n.rx:n.ux),a=n.fy*r+s*(i?n.ry:n.uy),c=n.fz*r+s*(i?n.rz:n.uz),l=1/Math.sqrt(o*o+a*a+c*c);t[e]=o*l,t[e+1]=a*l,t[e+2]=c*l,t[e+3]=df+.1-(n.x*o+n.y*a+n.z*c)*l}}function mM(n,t,e,i,s,r){let o=1/0,a=0,c=0;for(let l of t)if(l.seen){let h=(l.base+l.count)*8;for(let u=l.base*8;u<h;u+=8){let f=n[u],d=n[u+1]+n[u+3]*.5,g=n[u+2],x=Math.max(n[u+3]*.5,n[u+4],n[u+5])+.225*n[u+4];if(!(f*e[0]+d*e[1]+g*e[2]+e[3]<-x||f*e[4]+d*e[5]+g*e[6]+e[7]<-x||f*e[8]+d*e[9]+g*e[10]+e[11]<-x||f*e[12]+d*e[13]+g*e[14]+e[15]<-x)){if(s[c]!==u){s[c]=u,o=Math.min(o,c),a=c+1;for(let m=0;m<8;m++)i.array[c*8+m]=n[u+m]}c++}}}r.instanceCount=c,a&&Sm(i,8*o,8*a)}function Sm(n,t,e){n.clearUpdateRanges(),n.addUpdateRange(t,e-t),n.needsUpdate=!0}function Tm(n,t,e,i,s,r){let o=t===Re?3240:t===Ie?5200:2620,a=t===is?new Int32Array(e.length/8).fill(-1):null,c=null,l={},h=a?new Float64Array(16):null;if(!a)for(let d of n)d.block=e.subarray(d.base*8,(d.base+d.count)*8),d.drawn=0,d.offset=-1;let u={x:1/0,y:0,z:0},f=!!r&&t!==is;return d=>{let g=!1,x=f&&d.z>=-1900&&d.z<=-240,m=x&&(d.x-u.x)**2+(d.y-u.y)**2+(d.z-u.z)**2>=28;m&&(u.x=d.x,u.y=d.y,u.z=d.z);for(let v of n){let w=v.x-d.x,S=v.y-d.y,E=v.z-d.z,R=Br(v,w,S,E),b=R<o&&Ll(v,d,w,S,E,28);m&&(v.hidden=b&&R>=64&&Mm(r,d,v,w,S,E)),x&&v.hidden&&(b=!1),b!==v.seen&&(v.seen=b,g=!0)}if(!g&&c){if(t===Ie)return;let v=(d.x-c.x)**2+(d.y-c.y)**2+(d.z-c.z)**2;if(t===Re?v<2401:v<df*df&&gM(l,d))return}if(c??(c={}),c.x=d.x,c.y=d.y,c.z=d.z,a){Object.assign(l,d),l.hw+=.036*(1+d.hw*d.hw)+d.hh*.015,l.hh+=.036*(1+d.hh*d.hh)+d.hw*.015,pM(l,h),mM(e,n,h,i,a,s);return}let p=0,_=1/0,y=0;for(let v of n)if(v.seen){let w=v.count;if(v.cuts){let S=Br(v,v.x-d.x,v.y-d.y,v.z-d.z);w=v.cuts[Math.max(0,Math.min(48,Math.floor((S-1740)/31.25)))]}if(!w){v.drawn=0;continue}if(v.offset!==p||w>v.drawn){let S=v.offset===p?v.drawn:0;if(_=Math.min(_,p+S*8),y=p+w*8,!S&&w===v.count)i.array.set(v.block,p);else if(w-S>40)i.array.set(v.block.subarray(S*8,w*8),p+S*8);else for(let E=8*S;E<8*w;E++)i.array[p+E]=v.block[E]}v.offset=p,v.drawn=w,p+=w*8}else v.drawn=0;s.instanceCount=p>>3,y&&Sm(i,_,y)}}function gM(n,t){for(let e=0;e<4;e++){let i=t.fx+(e&1?1:-1)*t.hw*t.rx+(e&2?1:-1)*t.hh*t.ux,s=t.fy+(e&1?1:-1)*t.hw*t.ry+(e&2?1:-1)*t.hh*t.uy,r=t.fz+(e&1?1:-1)*t.hw*t.rz+(e&2?1:-1)*t.hh*t.uz,o=i*n.fx+s*n.fy+r*n.fz;if(Math.abs(i*n.rx+s*n.ry+r*n.rz)>n.hw*o||Math.abs(i*n.ux+s*n.uy+r*n.uz)>n.hh*o)return!1}return!0}var xM=`
attribute vec4 anchor;
attribute vec4 shape;
uniform vec3 sun,lit,skyTop,haze;
varying vec2 coords;
varying vec3 shade;
varying vec4 fog;
flat varying float facadeTile;
#ifdef GLASS
 varying vec3 glass;
#endif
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
  #ifdef GLASS
    // Sky tint and soft neighbouring tower silhouettes in the glazing.
    // Interpolate the incident vector and the facade edge distance.
    glass=vec3((p.y-cameraPosition.y)/max(4.,length(p.xz-cameraPosition.xz)),local.x,local.z);
  #endif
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
`,vM=`
uniform sampler2D treeMap,townMap,rockMap;
uniform vec3 stone;
varying vec2 coords;
varying vec3 shade;
varying vec4 fog;
flat varying float facadeTile;
#ifdef GLASS
 varying vec3 glass;
#endif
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
     #ifdef GLASS
       float edge=1.-min(abs(glass.y),abs(glass.z));
       float city=smoothstep(-.35,.5,glass.x);
       float gold=1.-smoothstep(0.,.23,abs(glass.x-.08));
       vec3 tint=mix(vec3(.12,.17,.29),vec3(.43,.39,.61),city)+vec3(.42,.18,.08)*gold;
       float gain=1.-smoothstep(.38,.87,facade.r);
       float low=1.-smoothstep(.04,.27,fog.w);
       c=mix(c,tint,gain*low*(.12+.29*city));
       c+=vec3(.15,.125,.104)*low*(1.-smoothstep(.0,.022,edge));
       // Continuous aluminium mullions, with subpixel fade in the distance.
       vec2 xy=fract(coords);
       float band=1.-smoothstep(.006,.02,min(xy.y,1.-xy.y));
       c*=1.-.22*band*(1.-smoothstep(.014,.11,fwidth(coords.y)));
     #endif
   }
 #else
   float grain=texture2D(rockMap,coords).g;
   c*=stone*(.197+1.36*grain);
 #endif
 gl_FragColor=vec4(mix(c,fog.rgb,fog.w),1.);
}
`;function yM(){let n=[],t=[],e=[],i=[];function s(m,p,_,y,v,w=!1){let S=n.length/3;i.push(S,S+1,S+2),y&&i.push(S,S+2,S+3);for(let E=0;E<(y?4:3);E++)n.push(...[m,p,_,y][E]),e.push(...v),t.push(w?-1:E===1||E===2?1:0,E>1?1:0)}let r=[-1,0,1],o=[1,0,1],a=[1,0,-1],c=[-1,0,-1],l=[-1,1,1],h=[1,1,1],u=[1,1,-1],f=[-1,1,-1],d=[0,2,1],g=[0,2,-1];s(r,o,h,l,[0,0,1]),s(o,a,u,h,[1,0,0]),s(a,c,f,u,[0,0,-1]),s(c,r,l,f,[-1,0,0]),s(l,h,d,null,[0,0,1]),s(u,f,g,null,[0,0,-1]),s(l,d,g,f,[-.497,.867,0],!0),s(d,h,u,g,[.497,.867,0],!0);let x=new Ae;return x.setIndex(i),x.setAttribute("position",new ae(n,3)),x.setAttribute("normal",new ae(e,3)),x.setAttribute("uv",new ae(t,2)),x}function _M(){let{position:n,normal:t}=new Eo(1,0).attributes,e=[],i=[],s=[],r=new Map,o=new Uint32Array(n.array.buffer),a=new Uint32Array(t.array.buffer);for(let l=0;l<n.count;l++){let h=n.array.subarray(l*3,l*3+3),u=t.array.subarray(l*3,l*3+3),f=o.subarray(3*l,3*l+3).join(",")+","+a.subarray(3*l,3*l+3).join(",");r.has(f)||(r.set(f,r.size),e.push(...h),i.push(...u)),s.push(r.get(f))}let c=new Ae;return c.setIndex(s),c.setAttribute("position",new ae(e,3)),c.setAttribute("normal",new ae(i,3)),c}function MM(){let n=new Ti(2,1);return n.translate(0,.5,0),n}var Em=["TREES","HOMES","BOULDERS"];function Am(n,t,e){let i=[],s=[],r=new bo(n.photo,ln,ki,cn,Dn);r.generateMipmaps=!0,r.minFilter=gu,r.magFilter=Ke,r.onUpdate=()=>{r.image.data=null,r.onUpdate=null},r.needsUpdate=!0,t.uniforms.orthophoto={value:r};for(let o of[Re,Ie,is]){let a=n.features.filter(x=>x.type===o);if(!a.length)continue;let c=o===Re?MM():o===Ie?yM():_M(),l=new Ei;for(let x in c.attributes)l.setAttribute(x,c.attributes[x]);l.setIndex(c.index);let h=new Float32Array(a.length*8),u=new Ai(new Float32Array(h.length),8);l.setAttribute("anchor",new qe(u,4,0)),l.setAttribute("shape",new qe(u,4,4));let f=Dl(a,o,!0);u.setUsage(Pi);for(let x=0;x<a.length;x++){let m=a[x];h[x*8]=m.x,h[x*8+1]=m.y,h[x*8+2]=m.z,h[x*8+3]=m.h,h[x*8+4]=m.w,h[x*8+5]=m.d,h[x*8+6]=m.tile+m.roof/8,h[x*8+7]=m.light}l.instanceCount=a.length;let d=new ve({name:Em[o],defines:{...t.land.defines,[Em[o]]:1,GLASS:o===Ie&&n.info.id===3},uniforms:t.uniforms,vertexShader:xM,fragmentShader:vM,toneMapped:!1}),g=new me(l,d);g.frustumCulled=!1,g.renderOrder=2,i.push(g),s.push(Tm(f,o,h,u,l,e))}return{batches:i,refresh(o){for(let a of s)a(o)},dispose(){for(let o of i)o.material.dispose();r.dispose()}}}var bM=`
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
`,Im=`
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
`,Cm=`
attribute vec4 geom;
#ifdef SURVEY
  attribute vec4 survey;
#endif
varying vec3 loc;
varying vec4 light;
void main(){
  #ifdef SURVEY
    loc=vec3(survey.x,survey.y+survey.w,survey.z);
  #else
    loc=position;
  #endif
  light=geom;
  gl_Position=projectionMatrix*viewMatrix*vec4(loc,1.);
}
`,wM=Im+Cl+`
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
`,SM=Im+`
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
`,Ho=n=>new Qt(n).convertLinearToSRGB();function Rm(n,t){let e=new Xe(n);return t&&(e.wrapS=e.wrapT=vr),e.minFilter=ii,e.magFilter=Ke,e.anisotropy=t?2:1,e.needsUpdate=!0,e}function Pm(n){let{sky:t,maps:e,info:i,world:s}=n,r=i.id,o=e.map(x=>Rm(x,!0)),a=Rm(t,!1),c={haze:Ho(i.haze),skyTop:Ho(i.zenith),sun:new H(...i.sun),lit:Ho(i.sunlight),stone:Ho(i.stone),snow:i.snow,treeline:i.trees,level:s.water,altitude:s.lz.y,climate:r,turf:Ho([7835971,12026710,5145658,8358738,9673589,8561739,9926449,6783356][r]),target:new H(s.lz.x,s.lz.r,s.lz.z),pilot:new ie(0,0,0,1),rockMap:o[0],earthMap:o[1],meadowMap:o[2],veinMap:o[3],treeMap:o[4],townMap:o[5],panorama:a,clock:0,horizon:.495},l={};for(let x in c)l[x]={value:c[x]};let h={HORIZONTAL:r===3||r===5?"1.84":"1.",VERTICAL:r===3||r===5?"1.60":r===2?"1.19":"1.045"},u=r===1?{SANDSTONE:1,EVENING:1}:r===3||r===6?{EVENING:1}:r===7?{POLAR:1}:{},f=new ve({name:"Baked escarpment",uniforms:l,defines:{...h,...u,SURVEY:1},vertexShader:Cm,fragmentShader:wM,toneMapped:!1}),d=new ve({name:"Water table",uniforms:l,vertexShader:Cm,fragmentShader:SM,transparent:!0,depthWrite:!1,toneMapped:!1}),g=new ve({name:"Atmosphere",uniforms:l,defines:h,vertexShader:`
  varying vec3 sight;
  void main(){
    gl_Position=vec4(position.xy,1.,1.);
    vec3 view=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.);
    sight=view*mat3(viewMatrix);
  }`,fragmentShader:bM+`
  void main(){gl_FragColor=vec4(distant(normalize(sight)),1.);}
 `,toneMapped:!1,depthWrite:!1});return{land:f,river:d,skyMaterial:g,uniforms:l,project:pm(l),dispose(){f.dispose(),d.dispose(),g.dispose(),a.dispose();for(let x of o)x.dispose()}}}function TM(n){let t=new Uint16Array(n.length/3*4);if(typeof Float16Array<"u"){let e=new Float16Array(t.buffer);for(let i=0,s=0;i<n.length;i+=3,s+=4){let r=n[i+1],o=Math.trunc(r/8)*8;e[s]=n[i],e[s+1]=o,e[s+2]=n[i+2],e[s+3]=r-o}}else{let e=mo.toHalfFloat;for(let i=0,s=0;i<n.length;i+=3,s+=4){let r=n[i+1],o=Math.trunc(r/8)*8;t[s]=e(n[i]),t[s+1]=e(o),t[s+2]=e(n[i+2]),t[s+3]=e(r-o)}}return t}function Lm(){this.array=null}function Dm(n,t,e){let i=new vo(TM(t).buffer,4);n.setAttribute("survey",i.onUpload(Lm)),n.setAttribute("geom",new Te(e,4,!0).onUpload(Lm)),n.boundingSphere=new In(new H,2e4)}function EM(n,t,e){let i=Math.min(3,e,Math.sqrt(3133440/(n*t)));return[Math.max(1,Math.round(n*i)),Math.max(1,Math.round(t*i))]}function AM(n,t){let e=[],i=[];for(let r of n){if(r.y-r.ry>=t)continue;let o=r.x-r.rx,a=r.x+r.rx,c=r.z+r.rz,l=r.z-r.rz,h=e.length/3;e.push(o,t,c,a,t,c,o,t,l,a,t,l),i.push(h,h+1,h+2,h+2,h+1,h+3)}if(!i.length)return null;let s=new Ae;return s.setAttribute("position",new ae(e,3)),s.setIndex(i),s.computeBoundingSphere(),s}var kl=class{constructor(t,e=()=>{}){this.canvas=t;let i={alpha:!1,antialias:!0,depth:!0,stencil:!1,powerPreference:"high-performance",preserveDrawingBuffer:!1},s=t.getContext("webgl2",i);if(!s)throw Error("WebGL 2 unavailable");let r=s.getExtension("WEBGL_debug_renderer_info");this.device=r?s.getParameter(r.UNMASKED_RENDERER_WEBGL):"WebGL 2";let o=this.renderer=new vl({canvas:t,context:s,...i});this.gl=s,this.transient=[s.DEPTH],o.autoClear=!0,o.setClearColor(10205917,1),this.lens=new We(75,1,.062,13200),this.follow=new Vr,this.resize(innerWidth,innerHeight),t.addEventListener("webglcontextlost",a=>{a.preventDefault(),e(!1)}),t.addEventListener("webglcontextrestored",()=>e(!0))}resize(t,e){this.aspect=t/e;let[i,s]=EM(t,e,devicePixelRatio||1);(this.canvas.width!==i||this.canvas.height!==s)&&this.renderer.setSize(i,s,!1)}pilotAt(t){this.pilot&&(this.scene.remove(this.pilot.group),this.pilot.dispose());let e=this.pilot=new Fr(t,!1);e.light(this.data.info.sun,this.data.info.haze),this.scene.add(e.group)}load(t,e=0){this.clear(),this.data={world:t.world,info:t.info};let i=this.scene=new Mo,s=this.fx=Pm(t),{xyz:r,attrs:o,patches:a}=t.mesh||Or(t.world.relief,t.shade),c=this.tiles=new Nr(a,r,{occlusion:!0}),l=new Ae;Dm(l,r,o);let h=new Te(c.indices,1);h.setUsage(Pi),l.setIndex(h),l.setDrawRange(0,0);let u=this.ground=new me(l,s.land);u.frustumCulled=!1,i.add(u);let f=new me(new Ti(2,2),s.skyMaterial);f.frustumCulled=!1,f.renderOrder=110,i.add(f);let d=AM(a,t.world.water);d&&i.add(new me(d,s.river)),this.bridges=vm(i,t,s),this.detail=Am(t,s,c.ridge),i.add(...this.detail.batches),this.pilotAt(e),this.leader=new Al(i,t),this.drift=new Ml(i,t.info.id),this.follow.reset(),this.horizon=[.492,.418,.441,.585,.545,.57,.401,.503][t.info.id]}clear(){if(this.data){this.scene.remove(this.pilot.group),this.pilot.dispose(),this.pilot=null,this.leader.dispose(),this.leader=null,this.drift.obj.material.dispose(),this.drift=null;for(let t of this.scene.children)t.geometry?.dispose();this.bridges.dispose(),this.bridges=null,this.detail.dispose(),this.detail=null,this.fx.dispose(),this.data=null,this.scene=null,this.ground=null,this.tiles=null}}draw(t,e,i,s){let r=i.first,o=i.motion,a=this.data.world;this.pilot.pilot.mesh.renderOrder=!r&&t.phase==="flight"&&t.time>2.6&&t.terrainDistance>8?-.5:0;let c=this.pilot.update(t,r,s,o,this.aspect),l=this.follow.follow(a,t,c,e,this.aspect,r,i.look,s,o),h=this.lens;if(h.position.set(l.x,l.y,l.z),h.rotation.set(l.pitch,-l.yaw,-l.bank,"YXZ"),h.fov=l.fov,h.aspect=l.aspect,h.near=r?.062:.16,h.updateProjectionMatrix(),this.tiles.refresh(l)){let f=this.ground.geometry;f.index.clearUpdateRanges(),f.index.addUpdateRange(0,this.tiles.used),f.index.needsUpdate=!0,f.setDrawRange(0,this.tiles.used)}this.detail.refresh(l);let u=this.fx.uniforms;return u.clock.value=s,u.horizon.value=this.horizon+.055*(t.y-a.lz.y)/a.site.drop,this.fx.project(t,this.pilot.pose,this.pilot.canopy.frame),this.leader.draw(t,i,s),this.drift.draw(t,l,s,this.canvas.width,this.canvas.height),this.renderer.render(this.scene,h),this.gl.invalidateFramebuffer(this.gl.FRAMEBUFFER,this.transient),l}dispose(){this.clear(),this.renderer.dispose()}};var zl=28,pf=(n,t=1)=>"rgb("+[16,8,0].map(e=>Math.round((n>>e&255)*t)).join(",")+")",Bs="#182431",Ul="#fff8ec";function mf(n,t,e){t.d>.08&&e.d>.08&&(n.moveTo(t.x,t.y),n.lineTo(e.x,e.y))}function tn(n,t,e,i,s,r,o){n.beginPath();for(let a=s;a<=r;a++){let c=t[a][e];if(c.d<.08)return;a===s?n.moveTo(c.x,c.y):n.lineTo(c.x,c.y)}for(let a=r;a>=s;a--){let c=t[a][i];if(c.d<.08)return;n.lineTo(c.x,c.y)}n.closePath(),n.fillStyle=o,n.fill()}var gf=[0,.05,.09,.26,.5,.78,.87,.97,1,.27,.36,.46,.53,.46,.09],Fl=class{constructor(t){this.frame={},this.mesh=Array.from({length:zl+1},()=>gf.map(()=>({}))),this.pins=Array.from({length:7},()=>({})),this.tint=pf(t.color),this.shade=pf(t.color,.76),this.edge=pf(t.accent)}at(t,e,i,s){let r=this.frame,o=r.cos*t+r.sin*e;return mn(this.cam,this.f.x+o*this.cy-i*this.sy,this.f.y+r.cos*e-r.sin*t,this.f.z+o*this.sy+i*this.cy,this.w,this.h,s)}draw(t,e,i,s,r,o,a,c){this.cam=s,this.f=e,this.w=r,this.h=o;let l=Qr(e,this.frame);this.sy=Math.sin(e.yaw||0),this.cy=Math.cos(e.yaw||0);let h=this.at(l.x,l.y,l.z,this.pins[6]);if(c&&s.pitch<.08&&h.d<.12||c&&s.pitch<-.15&&l.air>.92&&l.fold===0&&Math.abs(e.bank)<.31)return;let u=this.mesh,f=1-l.air,d=1.08*(1-O((l.air-.03)/.6)),g=Math.cos(d),x=Math.sin(d);for(let y=0;y<=zl;y++){let v=2*y/zl-1,w=v*v,S=Math.abs(v),E=Math.abs(Math.cos(Math.PI*3.5*v)),R=$((e.flare||0)+.94*Math.sign(v)*(e.bank||0)),b=l.arc*w*(.69+.31*w),M=l.chord*(1-.115*w),A=.025*Math.sin(3.71*a+v*Math.PI),L=v*l.half+l.x,D=l.fold*(.56*Math.sin(5.8*v)+.3*Math.sin(17*v));for(let k=0;k<gf.length;k++){let U=gf[k];k>=9&&k<=12&&(U+=(k===9?.74:k===10?.56:k===11?.7:.56)*S);let z=R*O((U-.5)/.49)*(.32+.69*S)*l.air,V=(.106*Math.sin(Math.PI*Math.sqrt(U))+.025*(1-U)+.0025)*M*(.73+.29*E),N=-(k>=13?-1:1)*V+(.053+.03*E)*M*Math.sin(Math.PI*U),X=(1-l.fold)*(N-b+.115*M*(U-.37)-.54*z+A)+l.fold*.084*E,it=M*(U-.48)+.178*w*l.air-.109*z+D;this.at(L+f*.094*Math.sin(v*38+a*14+U*18),l.y+g*X+x*it,l.z-x*X+g*it,u[y][k])}}t.save();let m=$(o/620,.52,2.4),_=l.sin*((s.x-e.x)*this.cy+(s.z-e.z)*this.sy)+(s.y-e.y)*l.cos>l.y;tn(t,u,0,8,0,zl,this.tint);for(let y=0;y<7;y++){let v=y*4,w=v+4,S=u[v][4],E=u[w][4],R=t.createLinearGradient(S.x,S.y,E.x,E.y);R.addColorStop(0,this.shade),R.addColorStop(.52,this.tint),R.addColorStop(.92,this.tint),R.addColorStop(1,this.shade),tn(t,u,0,8,v,w,R)}for(let y=0;y<2;y++)tn(t,u,0,8,y?21:0,y?28:7,Bs),tn(t,u,0,8,y?23:1,y?27:5,this.tint),tn(t,u,0,8,y?22:5,y?23:6,this.edge);tn(t,u,0,1,0,28,Bs),tn(t,u,1,2,0,28,Ul),tn(t,u,6,7,0,28,Bs),tn(t,u,9,10,7,21,Ul),tn(t,u,11,12,9,19,this.edge),_&&(tn(t,u,8,13,0,28,this.shade),tn(t,u,13,14,0,28,this.tint),tn(t,u,14,0,0,28,Bs),tn(t,u,9,10,7,21,Ul),tn(t,u,11,12,9,19,this.edge)),t.strokeStyle="rgba(45,38,52,.53)",t.lineWidth=.98*m,t.beginPath();for(let y=0;y<=28;y+=4){let v=u[y];mf(t,v[0],v[4]),mf(t,v[4],v[8])}t.stroke();for(let y=-1;y<=1;y+=2){let v=y<0?0:3,w=y<0?0:16,S=l.fold*l.fold,E=this.at(.16*y,.49-1.44*S,.042+.7*S,this.pins[v]),R=this.at(.28*y+.122*l.x,.44-1.27*S+.13*l.y,.024+.13*l.z+.58*S,this.pins[v+1]),b=this.at(y*.33,.81-.29*$((e.flare||0)+y*(e.bank||0))-1.77*S,-.19+.97*S,this.pins[v+2]);c||(t.strokeStyle=Bs,t.lineWidth=m*2.2,t.beginPath(),mf(t,E,R),t.stroke());for(let M=0;M<3;M++){t.beginPath();for(let A=w;A<=w+12;A+=4){let L=M===2?b:R,D=u[A][2<<M];Math.min(L.d,D.d)<.1||(t.moveTo(L.x,L.y),t.quadraticCurveTo((L.x+D.x)*.5,(L.y+D.y)*.5+l.fold*o*.083,D.x,D.y))}t.strokeStyle=M===0?"rgba(29,42,58,.77)":M===1?"rgba(253,246,228,.67)":this.shade,t.lineWidth=m*.78,t.stroke()}}if(l.air<.625&&h.d>.13){let y=this.at(l.x+.16*Math.sin(3.9*a),l.y+.36,l.z+.41,this.pins[0]),v=.316*o*s.focal*$(3*l.line)*(1-l.air*1.6)*(1-l.fold)/Math.max(.1,y.d);if(y.d>.25&&v>1){let w=t.createRadialGradient(-.31*v,-.45*v,.04*v,0,0,v);w.addColorStop(0,"rgba(255,249,234,.24)"),w.addColorStop(.46,"rgba(255,255,255,.06)"),w.addColorStop(1,"rgba(1,8,17,.48)"),t.translate(y.x,y.y),t.rotate(-.45+.13*Math.sin(a*3.9)),t.scale(.66,1);for(let S=0;S<8;S++)t.beginPath(),t.moveTo(0,0),t.arc(0,0,v,S*Math.PI*.25,(S+1)*Math.PI*.25),t.fillStyle=S%2?Ul:Bs,t.fill();t.beginPath(),t.arc(0,0,v,0,Math.PI*2),t.fillStyle=w,t.fill(),t.lineWidth=Math.max(.5,v*.052),t.strokeStyle=this.tint,t.stroke(),t.beginPath(),t.arc(0,0,v*.117,0,Math.PI*2),t.fillStyle=Bs,t.fill(),t.stroke()}}t.restore()}};var Um=nn.map((n,t)=>"wing-pilot-base-"+t+".webp"),xf=n=>[fa[n],Um[n]],km=8,Nl=224,Fm=2.38,CM=[.13,.36,.64,.84,1.02,1.14,1.25,1.37,1.48,1.63,1.89],RM=[0,.16,.33,.48,.73,1.25],zm=[0,.71,1.325],IM=[-.79,-.235,.345,.84,1.36];function Ol(n,t){for(let e=1;e<n.length;e++)if(t<.5*(n[e-1]+n[e]))return e-1;return n.length-1}function Go(n,t,e,i,s,r){n.drawImage(t,e%km*Nl+1,Math.floor(e/km)*Nl+1,Nl-2,Nl-2,i,s,r,r)}function PM(n,t,e,i,s,r){let o=Math.atan2(Math.sin(i.yaw-e.yaw),Math.cos(i.yaw-e.yaw));if(e.up>.5){if(e.grip<.54)return;let c=Math.min(s*1.16,r*1.03),l=O((-i.pitch-.18)/.92)*e.seat;if(l>.008){let u=.5*s-.5*c-$(o*r*i.focal,-s*.4,s*.4),f=Math.min(1,l*(2.1-1.15*Math.abs(o)));Go(n,t,46,u,r-c*(.44+f*.36),c)}let h=Math.min(s*.79,r*.994);for(let u=0;u<2;u++){let f=u*2-1,d=O((f*o+f*e.turn*.69+.55*e.sweep-.29)/.58);if(d<.005)continue;let g=u?s-h*(.68+.32*d):-h*.32*(1-d),x=r-h+.24*r*(.74-e.sweep)+.23*r*i.pitch;Go(n,t,47+u,g,Math.max(r-h,x),h)}return}let a=Math.min(.61*s,.69*r);for(let c=0;c<2;c++){let l=c*2-1,h=O((e.sweep+.064*l*e.turn-.53)/.49),u=O((o*l-.48)/.67),f=Math.max(h,u);if(f<.005)continue;let d=(.563+.326*u)*f,g=c?s-a*d:a*(d-1),x=r+a*(.025-.41*f-.436*u)+r*$(.18*(i.pitch-e.pitch),-.17,.094);Go(n,t,44+c,g,x,a)}}function LM(n,t,e){let i=e.yaw-t.yaw,s=Math.atan2(Math.sin(i),Math.cos(i));return n.phase==="ready"?$(Math.round(3-(s+.5)/.42),0,6):n.phase==="exit"?$(Math.round(6+12*t.age/.85),7,17):n.phase==="opening"?18+Ol(CM,t.age):n.phase==="canopy"?t.seat<.47?36:Math.abs(n.bank)>.32&&Math.abs(s)<.33?n.bank<0?42:43:$(Math.round(32-(s+.081)/.38),29,35):n.phase==="landed"?36+Ol(RM,t.age):n.phase==="crashed"&&t.up>.47?38:-1}function DM(n,t,e,i,s,r){let o=r.x-s.x,a=r.y-s.y,c=r.z-s.z,l=o*s.rx+a*s.ry+c*s.rz,h=-(o*s.fx+a*s.fy+c*s.fz),u=o*s.ux+a*s.uy+c*s.uz,f=Math.atan2(u,Math.hypot(l,h)),d=Math.atan2(Math.abs(l),h),g=Ol(IM,f),x=Ol(zm,d),m=zm[x]*(l<0?-1:1),p=Math.cos(m),_=Math.sin(m),y=s.rx*p+s.fx*_,v=s.ry*p+s.fy*_,w=s.rz*p+s.fz*_,S=Math.atan2(-(y*r.ux+v*r.uy+w*r.uz),y*r.rx+v*r.ry+w*r.rz),E=Fm*i;n.save(),n.translate(e.x,e.y),n.rotate(S),m<0&&n.scale(-1,1),Go(n,t,49+3*g+x,-.5*E,-.5*E,E),n.restore()}var Wo=class{constructor(t=0,e={}){this.kit=nn[t]?t:0,this.assets=e,this.pose={},this.spot={},this.tip={},this.hands={left:{},right:{}},this.frame={pilot:this.hands},this.chute=new Fl(nn[this.kit])}eyeAt(t,e=t.time||0,i={}){return Fs(t,ns(t,e,this.pose),i)}draw(t,e,i,s,r,o=e.time||0,a=!1){let c=ns(e,o,this.pose),l=this.assets[Um[this.kit]];if((c.open>0||e.phase==="opening"&&c.age>.087)&&this.chute.draw(t,e,c,i,s,r,o,a),a){l&&PM(t,l,c,i,s,r);return}let h=mn(i,e.x,e.phase==="crashed"?c.y:e.y,e.z,s,r,this.spot);if(h.d<.16)return;let u=r*i.focal/h.d,f=LM(e,c,i);if(f>=0&&l){let x=Fm*u;t.save(),t.translate(h.x,h.y),t.rotate((f===42||f===43?0:c.bank)-i.bank),Go(t,l,f,-.5*x,-.5*x,x),t.restore();return}let d=this.hands;Oi(c.yaw,c.pitch,c.bank,d),d.x=e.x,d.y=c.y,d.z=e.z;let g=i.yaw-c.yaw+.22;if(l&&(Math.cos(g)<.91||i.pitch>c.pitch+.085||i.pitch<c.pitch-.511)){DM(t,l,h,u,d,i);return}for(let x=-1;x<=1;x+=2){let m=da(e,x,o,this.tip),p=x<0?d.left:d.right;p.x=e.x+d.rx*m.x+d.ux*m.y-d.fx*m.z,p.y=c.y+d.ry*m.x+d.uy*m.y-d.fy*m.z,p.z=e.z+d.rz*m.x+d.uz*m.y-d.fz*m.z}this.frame.cam=i,xh(t,this.assets,e,this.kit,h.x,h.y,2.05*u,c.bank-i.bank,o,this.frame)}dispose(){this.assets=null}};var kM=[7835971,12026710,5145658,8358738,9673589,8561739,9926449,6783356];function vf(n){return[n>>>16&255,n>>8&255,n&255]}function zM(n,t,e,i,s){let{sun:r,trees:o,snow:a,id:c}=i,l=vf(i.stone),h=vf(i.sunlight),u=vf(kM[c]),f=c===3||c===1||c===6?[.49,.44,.61]:c===7?[.15,.284,.47]:[.412,.512,.632],{xyz:d,attrs:g}=t,x=d.length/3;for(let m=0;m<x;m++){let p=m*9,_=d[m*3],y=d[m*3+1],v=d[m*3+2],w=g[4*m]/127,S=g[4*m+1]/127,E=g[4*m+2]/127,R=(_-Ns)*.5|0,b=(ss-v)*.5|0,M=(R|b)<0||R>=ln||b>=ki?-4:(R+b*ln)*4,A=M<0?0:e[M+3]*.0022,L=M<0?0:e[M+2]*.0021,D=M<0?0:e[M+1]/255,k=M<0?0:e[M]*.0016,U=y<s,z=g[4*m+3]/127,V=$((z-.23)*1.3)*Math.max(0,w*r[0]+S*r[1]+E*r[2]),N=O((S-.37)*1.87),X=O((y-a+50-Math.max(0,.83-S)*316)/170)*O((S-.25)*1.76),it=c===1?0:O((o-y+174)/263)*O((S-.47)*2.44);n[p]=_,n[p+1]=U?s:y,n[p+2]=v,n[p+3]=_*.032+v*.017-y*.021,n[p+4]=v*.027-_*.013+y*(c===1?.058:.039);let xt=.84+.13*N+.105*Math.cos(_*.0235+y*.027+v*.0127);for(let bt=0;bt<3;bt++){let It=l[bt]*(1-.27*N)+N*39,Xt=u[bt]*(1.12-(bt===0?1:.91)*A+L*(bt===0?.33:-.28));It+=it*(Xt-It),It+=(248-It)*X,It+=D*(156-It)*.68,U&&(It=bt===0?12:bt===1?110:149);let Nt=f[bt]*(.77+S*.23)+h[bt]*.00333*V;n[p+bt+5]=Math.min(250,It*xt*(Nt*(1-k))+(U?22:8))}n[p+8]=U?2:c===1?0:N}}function Nm(n,t,e,i,s,r,o){let a=e.patches,c=n.memory,l=t(e.xyz.length*12),h=t(1089*n.point_size()),u=uf.map(({layout:f,offsets:d})=>{let g=t(f.length*4);new Uint32Array(c.buffer,g,f.length).set(f);let x=t(d.length*4);return new Uint32Array(c.buffer,x,d.length).set(d),{addr:g,n:f.length,spans:x}});zM(new Float32Array(c.buffer,l,e.xyz.length*3),e,i,s,r),n.survey(l,a.length);for(let f of a)f.v=l+36*f.offset;o.indices=u,o.scratch=h}function UM(n,t){let e=t===Re,i=t===Ie,s=e?4:i?10:6,r=e?2:i?14:8,o=new Float32Array(n.length*9*s),a=new Uint32Array(n.length*3*r),c=Dl(n,t),l=0,h=0;for(let u of n){let f=u.x,d=u.y,g=u.z,x=u.h,m=u.w,p=u.d,_=u.tile,y=(v,w,S,E,R,b,M,A,L=_)=>{o[l++]=v,o[l++]=w,o[l++]=S,o[l++]=E,o[l++]=R,o[l++]=b*u.light,o[l++]=M*u.light,o[l++]=A*u.light,o[l++]=L};if(e){let v=.25*(_%4)+.005,w=.005+.5*(1-(_>>2));y(f-m,d,g,v,w,156,170,172),y(f+m,d,g,v+.24,w,156,170,172),y(f+m,d+x,g+x*.238,v+.24,w+.49,304,323,312),y(f-m,d+x,g+x*.238,v,w+.49,304,323,312);for(let S of[0,1,2,0,2,3])a[h++]=S}else if(i){let v=x-u.roof+d,w=Math.max(1,Math.round(x/9)),S=0;for(let[E,R]of[[-m,p],[m,p],[m,-p],[-m,-p]])y(f+E,d,g+R,S++,0,146,153,191);S=0;for(let[E,R]of[[-m,p],[m,p],[m,-p],[-m,-p]])y(f+E,v,g+R,S++,w,237,211,189);y(f,d+x,g+p,.5,.5,253,150,112),y(f,d+x,g-p,2.5,.5,236,143,124);for(let E of[0,1,5,0,5,4,1,2,6,1,6,5,2,3,7,2,7,6,3,0,4,3,4,7,4,5,8,6,7,9,4,8,9,4,9,7,8,5,6,8,6,9])a[h++]=E}else{y(f,d,g,.5,0,91,97,102,0),y(f,d+x,g,.5,1,185,163,142,0),y(f-m,d+.45*x,g,0,.5,166,158,161,0),y(f+m,d+.55*x,g,1,.5,105,121,138,0),y(f,d+.6*x,g-p,.15,.21,143,137,133,0),y(f,d+.49*x,g+p,.72,.66,149,155,154,0);for(let v of[2,5,1,5,3,1,3,4,1,4,2,1,5,2,0,3,5,0,4,3,0,2,4,0])a[h++]=v}}for(let u of c)for(let f=0;f<u.count;f++){let d=(u.base+f)*r*3;for(let g=0;g<r*3;g++)a[d+g]+=s*f}return{a:o,ids:a,groups:c,stride:s,triangles:r}}function Om(n,t,e){let i=[];for(let s of[Re,Ie,is]){let{a:r,ids:o,groups:a,stride:c,triangles:l}=UM(e.filter(d=>d.type===s),s),h=t(r.byteLength),u=t(o.byteLength),f=t(Math.max(1,...a.map(d=>d.count*c))*n.point_size());new Float32Array(n.memory.buffer,h,r.length).set(r),new Uint32Array(n.memory.buffer,u,o.length).set(o);for(let d of a)d.v=h+d.base*c*36,d.ii=u+d.base*l*12,d.material=s===Re?1:s===Ie?3:0,d.scratch=f,d.elements=l*3*d.count,d.limit=s===Re?2140:s===Ie?3610:1150,i.push(d)}return i}function yf(n){return"#"+n.toString(16).padStart(6,"0")}var _f=(n,t)=>typeof OffscreenCanvas<"u"?new OffscreenCanvas(n,t):Object.assign(document.createElement("canvas"),{width:n,height:t});async function Bm(){let n=Uint8Array.from(atob("AGFzbQEAAAABMQdgAn9/AGAFfX19fX0Bf2AAAX9gBH9/f38AYAV/f39/fwBgA39/fwBgBn9/f39/fwADDAsAAQICAwQEBAUEBgQFAXABAQEFAwEAFAYJAX8BQYCAwAALB1YJBm1lbW9yeQIABnN1cnZleQAACG9jY2x1ZGVkAAEEYmFzZQACCnBvaW50X3NpemUAAwd0ZXh0dXJlAAQFYmVnaW4ABQZyZW5kZXIABgZyZWxpZWYACgrZRguLBAYCfwJ9BX8CfQN/CX1BACECQQAgADYCgIDAgABBACABQQAgAUGPBEkbIgM2AoSAwIAAAkAgA0UNAANAIAJBlAFsIgFBnIDAgABqIAAqAoAJIAAqAgAiBJNDAAAAP5QiBTgCACABQZCAwIAAaiIGIAUgBJI4AgAgAUGYgMCAAGogACoCCCAFkzgCACABQaSAwIAAaiEHQQAhCEEAIQlBACEKIAAqAgQiCyEMA0AgACAJQQN2QaDKAGwgCEEDcUGgAmxqaiENQQAhDiAAIApBA3RBGHFBJGxqIApBAXQiD0EYcUGkCWxqKgIEIgUhBANAIAUgDSAOaiIBQQRqKgIAIhCXIAFBKGoqAgAiEZcgAUHMAGoqAgAiEpcgAUHwAGoqAgAiE5cgAUGUAWoqAgAiFJcgAUG4AWoqAgAiFZcgAUHcAWoqAgAiFpcgAUGAAmoqAgAiF5cgAUGkAmoqAgAiGJchBSAEIBCWIBGWIBKWIBOWIBSWIBWWIBaWIBeWIBiWIQQgDkGkCWoiDkHE0wBHDQALIAcgD0ECdGoiASAEOAIAIAFBBGogBTgCACAIQQFqIQggCUECaiEJIAsgBZchCyAMIASWIQwgCkEBaiIKQRBHDQALIAYgCyAMk0MAAAA/lDgCECAGIAsgDJJDAAAAP5Q4AgQgAEGksgJqIQAgAkEBaiICIANHDQALCwvfBwoDfwp9AX8BfQF/BH0BfwN9DX8Be0EAIQUCQEEAKAKo4MSAACIGRQ0AQQAhBSACQQAoAqzgxIAAIgcqAgiTIQggASAHKgIEkyEJIAAgByoCAJMhCkEAKgK84MSAACELQQAqArjgxIAAIQwgBIwhDSADjCEOIAcqAiwhDyAHKgIoIRAgByoCJCERQQAoArTgxIAAIhKyIRNBACgCsODEgAAiFLIhFUMAAAAAIRZDAAAAACEXQwAAAAAhGEEAIRkDQCAQIAQgDSAZQQJxGyAJkiIClCARIAMgDiAZQQFxGyAKkiIBlJIgDyAOIAMgGUEESRsgCJIiAJSSIhpDAABIQl0NASAXIAsgByoCMEMAAIA/IBqVIhqUIhsgByoCHCAClCAHKgIYIAGUkiAHKgIgIACUkpSTIhyXIRcgFiAbIAcqAhAgApQgByoCDCABlJIgByoCFCAAlJKUIAySIgKXIRYgEyAcliETIBUgApYhFSAYIBqXIRggGUEBaiIZQQhHDQALQQEhHQJAIBP8ACIHQQIgB0ECShtBfmpBA3YiHiAX/ABBAmoiByASQX9qIBIgB0obQQhtIh9KDQAgGEMzM5M/lCECIBb8AEECaiIHIBRBf2ogFCAHShtBCG0iICAV/AAiB0ECIAdBAkobQX5qQQN2IiEgICAhShsgIWtBAWohIiAhQQN0ISMgBkECdCEkIBJBeGohJSAUQXhqISYgISAGIB5sakECdEHA4MSAAGohJ0EAIR1BACgCwODMgAAhKANAAkAgISAgSg0AICggHkEDdCIHICUgByAlSBsgFGxBAnRqISkgIyEFICchByAiIRIDQAJAIAcqAgAiASACYA0AICkgBSAmIAUgJkgbQQJ0aiIGKgIAIAJdDQQgByAG/QAAACAG/QAAEP3qASAGIBRBAnQiGWoiBv0AAAAgBv0AABD96gH96gEgBiAZaiIG/QAAACAG/QAAEP3qAf3qASAGIBlqIgb9AAAAIAb9AAAQ/eoB/eoBIAYgGWoiBv0AAAAgBv0AABD96gH96gEgBiAZaiIG/QAAACAG/QAAEP3qAf3qASAGIBlqIgb9AAAAIAb9AAAQ/eoB/eoBIAYgGWoiGf0AAAAgGf0AABD96gH96gEiKiAqICr9DQgJCgsMDQ4PAAECAwQFBgf96gEiKiAqICr9DQQFBgcAAQIDDA0ODwgJCgv96gH9HwAiATgCAAsgASACYEUNAyAFQQhqIQUgB0EEaiEHIBJBf2oiEg0ACwsgJyAkaiEnIB4gH04hHSAeIB9HIQcgHkEBaiEeIAcNAAsLIB1BAXEhBQsgBQsIAEGA48yAAAsEAEEwC5UCAwJ9An8CeyAAQThsIAFBA3RqIgFB1ODMgABqIAM2AgAgAUHQ4MyAAGogAjYCAAJAIABBAUoNACADRQ0AQzSAtztDZRniOyAAGyEEQwAABkNDAAAXQyAAGyEFIAMgA2wiAUEBIAFBAUsbIQZBACEHAkAgAUEESQ0AIAT9EyEIIAX9EyEJIAZBfHEiByEDIAIhAANAIAAgAP0AAgBBCP2tAf0M/wAAAP8AAAD/AAAA/wAAAP1O/fsBIAn95QEgCP3mAf0LAgAgAEEQaiEAIANBfGoiAw0ACyABIAdGDQELIAYgB2shAyACIAdBAnRqIQADQCAAIAAtAAGzIAWTIASUOAIAIABBBGohACADQX9qIgMNAAsLC+MBAQJ/QQAgAkEHakEIbSIFNgKo4MSAAEEAQQA2AujizIAAIANBB2pBCG0hBgJAAkACQCACQQhIDQAgA0EISA0AIAYgBWwiBUGBgAJJDQELQQBBADYCqODEgAAMAQtBwODEgABBACAFQQJ0/AsAC0EAIAA2AuzizIAAQQAgBDYCrODEgABBACABNgLA4MyAAEEAIAI2ArDgxIAAQQAgAzYCtODEgABBACACskMAAAA/lDgCuODEgABBACADskMAAAA/lDgCvODEgAAgAUEAIAIgA2xBAnQiAvwLACAAQQAgAvwLAAsnAEEAQQAoAvDizIAAQQFqNgLw4syAACAAIAEgAiADIAQQh4CAgAALnA4IDH8DfQN/AXsGfQF7BX0BeyOAgICAAEHwAGsiBSSAgICAAAJAIANFDQAgBUHoAGpBBGohBiAFQeAAakEEaiEHQQAhCANAIAJBCGooAgAiCUEwbCEKIAEgAkEEaigCACILQTBsaiEMAkAgASACKAIAIg1BMGxqIg4oAixBACgC8OLMgAAiD0YNACAOIAAgDUEkbGogBBCIgICAAAsgASAKaiEKAkAgDCgCLCAPRg0AIAwgACALQSRsaiAEEIiAgIAACwJAIAooAiwgD0YNACAKIAAgCUEkbGogBBCIgICAAAsCQCAMKAIoIgkgDigCKCILcSAKKAIoIg1xDQACQAJAIAQNAAJAIAkgC3IgDXJBAXEiEA0AIAoqAgQgDioCBCIRkyAMKgIAIA4qAgAiEpOUIAwqAgQgEZMgCioCACASk5RgDQMLAkAgDCoCJCIRQwAAgD9eIA4qAiQiEkMAAIA/XmogCioCJCITQwAAgD9eaiIUQQFNDQBBAiEUDAILAkAgFEUNAEEBIRQMAgsCQCARIBKSIBOSIhFDpptEPF9FDQBBACEUDAILQQFBAyARQ2Q7P0BgGyEUDAELIAkgC3IgDXJBAXEhECAOKgIk/AAhFAsCQCAQDQAgDiAMIAogBCAUEImAgIAADAELAkACQCALQQFxRQ0AIAUgDjYCaEEAIQsgBUHgAGohEEEBIRUgBiEWDAELIAUgDjYCYEEBIQtBACEVIAVB6ABqIRYgByEQCyAWIBAgCUEBcSIOGyAMNgIAIAVB6ABqIBUgDmoiDEECdGogBUHgAGogCyAOQQFzakECdGogDUEBcSIOGyAKNgIAAkAgDCAOakEBRw0AIAX9DLgeBT4AAAAAAAAAAAAAAAAiFyAFKAJgIgoqAgxDAACAPyAKKgIIlSIRlCAFKAJoIgwqAgwiGJNDuB4FPiAMKgIIIhmTIhogESAZk5UiEpQgGJIiG/0gASAKKgIQIBGUIAwqAhAiHJMgEpQgHJIiHf0gAv0LAjggBSAPNgJcIAVBADYCWCAFIAr9AAIYIAz9AAIYIh795QEgEv0T/eYBIB795AH9CwJIIAwqAgAhE0EAKgK44MSAACEfIAoqAgAhICAMKgIEISFBACoCvODEgAAhIiAKKgIEISMgBSAdQ2Mn9kCUOAJAIAUgG0NjJ/ZAlDgCPCAFQePO2IcENgI4IAUgIiAhICMgIpMgEZQgIZMgEpSSQ2Mn9kCUkjgCNCAFIB8gEyAgIB+TIBGUIBOTIBKUkkNjJ/ZAlJI4AjAgBSAXIBggBSgCZCIMKgIMQwAAgD8gDCoCCJUiEZQgGJMgGiARIBmTlSISlJIiGP0gASAcIAwqAhAgEZQgHJMgEpSSIhz9IAL9CwIIIAUgDzYCLCAFQQA2AiggBSAeIAz9AAIYIB795QEgEv0T/eYB/eQB/QsCGCAFICIgISAMKgIEICKTIBGUICGTIBKUkkNjJ/ZAlJI4AgQgBSAfIBMgDCoCACAfkyARlCATkyASlJJDYyf2QJSSOAIAIAVB487YhwQ2AgggBSAcQ2Mn9kCUOAIQIAUgGENjJ/ZAlDgCDCAFQTBqIAogDCAEIBQQiYCAgAAgBUEwaiAFIAwgBCAUEImAgIAADAELIAX9DLgeBT4AAAAAAAAAAAAAAAAiHiAFKAJgIgwqAgxDAACAPyAMKgIIlSIRlCIYIAUoAmgiCioCDCITk0O4HgU+IAoqAggiEpMgESASk5UiEpQgE5IiHP0gASAMKgIQIBGUIhkgCioCECITkyASlCATkiIa/SAC/QsCOCAFIA82AlwgBUEANgJYIAUgDP0AAhgiFyAK/QACGCIk/eUBIBL9E/3mASAk/eQB/QsCSCAKKgIAISFBACoCuODEgAAhEyAMKgIAIRsgCioCBCEiQQAqArzgxIAAIR8gDCoCBCEdIAUgGkNjJ/ZAlDgCQCAFIBxDYyf2QJQ4AjwgBUHjztiHBDYCOCAFIB8gIiAdIB+TIBGUIhwgIpMgEpSSQ2Mn9kCUkjgCNCAFIBMgISAbIBOTIBGUIiIgIZMgEpSSQ2Mn9kCUkjgCMCAFIB4gGCAFKAJsIgoqAgwiEpNDuB4FPiAKKgIIIiGTIBEgIZOVIhGUIBKSIhL9IAEgGSAKKgIQIiGTIBGUICGSIiH9IAL9CwIIIAUgDzYCLCAFQQA2AiggBSAXIAr9AAIYIh795QEgEf0T/eYBIB795AH9CwIYIAUgHyAcIAoqAgQiGJMgEZQgGJJDYyf2QJSSOAIEIAUgEyAiIAoqAgAiH5MgEZQgH5JDYyf2QJSSOAIAIAVB487YhwQ2AgggBSAhQ2Mn9kCUOAIQIAUgEkNjJ/ZAlDgCDCAFQTBqIAUgDCAEIBQQiYCAgAALIAJBDGohAiAIQQNqIgggA0kNAAsLIAVB8ABqJICAgIAAC4QFBAF/C30DfwJ7IABBACgC8OLMgAA2AixBACgCrODEgAAiAyoCLCEEIAMqAighBSADKgIkIQYgAyoCICEHIAMqAhwhCCADKgIYIQkgACADKgIQIAEqAgQgAyoCBJMiCpQgAyoCDCABKgIAIAMqAgCTIguUkiADKgIUIAEqAgggAyoCCJMiDJSSIAMqAjAiDZQiDjgCACAAIAggCpQgCSALlJIgByAMlJIgDYyUIgc4AgQgACAOQQAqArjgxIAAIgggBSAKlCAGIAuUkiAEIAyUkiIKjCILlF1BAXQgCkO4HgU+XSIPciAOIAggCpReQQJ0ciAHQQAqArzgxIAAIgUgCpReQQR0ciAHIAUgC5RdQQN0ciAKIAMqAjQiC0M9Cpc/lF5BBXRyNgIoQwAAAAAhBEMAAAAAQwAAgD9DAAAAACAKIAtD16OwP5SVIgtDAACAP15BAXEiEBsgC0MAAAAAXSIRGyIMIAwgCyAQGyARGyILQ1yPQr+UQ65H4T+SIAuUIQtD4XqUPiEMAkACQAJAIAJBfmoOAgEAAgsgASoCIEMAAIBBXQ0BQwrXIz8hDAsgAyoCOCAMlCEECyABKgIgIQYgA/1dAjwhEiAB/V0CFCETIAMqAkQhCSABKgIcIQwgAP0MAAAAAAAAAAAAAAAAAAAAACAK/SAAIAEqAgwiDf0gASABKgIQIASSIgT9IAL9CwIIIAAgEyASIBP95QEgC/0T/eYB/eQBIAwgCSAMkyALlJL9IAIgBv0gA/0LAhgCQCAPDQAgAEMAAIA/IAqVIgo4AgggACAEIAqUOAIQIAAgDSAKlDgCDCAAIAogB5QgBZI4AgQgACAKIA6UIAiSOAIACwuwHxEFfwF9A38BfQJ/CX0CewF9CXsBfwJ9AX8EfQR/AX0HfwF9AkBBACgCtODEgAAiBSAAIAEgACoCBCABKgIEXiIGGyIHIAIgByoCBCACKgIEXiIIGyIJKgIEIgpDAAAAv5KN/AAiCyAFIAtIGyIMIAIgByAIGyICIAEgACAGGyIBIAEqAgQgAioCBF4iBxsiDSoCBCIOQwAAAL+SjfwAIgBBACAAQQBKGyIPTA0AIAEgAiAHGyIQKgIAIhEgDSoCACISkyITIAogDpMiFJQgECoCBCIVIA6TIhYgCSoCACIXIBKTIhiUkyIZi0OuR2E9XQ0AIAn9AAIYIA39AAIYIhr95QEiG0MAAIA/IBmVIhwgE5T9EyId/eYBIBD9AAIYIBr95QEiHiAcIBiMlP0TIh/95gH95AEhICAJ/QACCCIhIA39AAIIIhr95QEiIiAd/eYBIBD9AAIIIiMgGv3lASIkIB/95gH95AEhJSAbIBwgFoyU/RMiH/3mASAeIBwgFJT9EyIb/eYB/eQBIR0gIiAf/eYBICQgG/3mAf3kASEeQwAAWEJDAAA0QkMAAKJCIANBA0YbIANBAUYbQQAoAqzgxIAAIgIqAjAgIyAa/eQBICH95AH9HwCUlSIcQwAA4D9eIBxDmplpQF5qIBxDMzPzQF5qIBxDAABoQV5qIBxDAADwQV5qIBxDAAB4Ql5qIQAgDyAMIBVDAAAAv5KN/AAiASAMIAFJGyAPIAFKGyEmIBggFJUhJwJAIAMNACAXIBGTIAogFZOVIShBBCAEQQFGIARBAkYiBhtBOGwgAEEDdCIBaiIHQdTgzIAAaigCACILQX9qIQMgB0HQ4MyAAGooAgAhKSALsiEUQwAAAD8gDpMhKkMAAAA/IBKTISsgEyAWlSEsQwAAgD8gAioCNCIKlSEXIApDZmYmP5QhLSAAQQQgAEEESRtBA3QiAEHE4syAAGooAgAiLkF/aiEvIAFBiOHMgABqKAIAITAgAEHA4syAAGooAgAhMSAuQQVssiEyQQAoAuzizIAAITNBACgCwODMgAAhNEEAKAKw4MSAACE1QQEhAQNAAkAgJiAMIAFBAXEiNhsiNyAPICYgNhsiOEwNAP0MAAAAAAAAAAAAAAAAAAAAACIhIDiyQwAAAD+SIgogDpMgJ5QgEpIiHP0gACAKIA0gECA2GyIBKgIEkyAsICggNhsiCpQgASoCAJIiE/0gASAhIBP9IAAgHP0gASAZQwAAAABeIgEbISIgISAnIAogARv9IAAgCiAnIAEb/SABISMgNSA4bCE5A0ACQCAi/QwAAAC/AAAAvwAAAL8AAAC//eQB/Wf9+AEiGv0bACIBQQAgAUEAShsiASA1IBr9GwEiACA1IABIGyIATg0AICAgKiA4spL9EyIa/eYBIB0gKyABs5L9EyIf/eYBIA39AAIY/eQB/eQBIRsgJSAa/eYBIB4gH/3mASAN/QACCP3kAf3kASEaIDUgOGwiByABaiECIAcgAGohByAzIAEgOWpBAnQiAWohACA0IAFqIQEDQAJAIBr9HwAiHCABKgIAXw0AICkgIUMAAIA/IByVIgogGv0fAZQiFiAUlP0gACAKIBr9HwKMlCIYIBSU/SAB/Wj9+AEiH/0bASADcSALbCAf/RsAIANxakECdCIIaigCACIJviETIAogF5QiEUMAAKC/lEMAAIA/kiIVQwAAAABdIQUCQAJAIARBA0YNACAJQQh2Qf8BcUGCf2qyQxe30TqUIBMgBhshEwwBCyAwIAhqKgIAIBOTQwAAgD9DAAAAACAb/R8DIjogOkMAAAAAXRsiOiA6QwAAgD9eG5QgE5IhEwtDAAAAACAVIAUbIRUCQCAGDQAgCkMAALBBYA0AIApDC7wyuZRDj8J1O5IgMSAvIBggMpSO/ABxIC5sQQJ0aiAvIBYgMpSO/ABxQQJ0ai0AAUHzfmqylCATkiETC0PNzEw9IBMgFZRDAACAP5IiEyATQ83MTD1dG/0TIBv95gH9+AEiHyAf/YUBIh8gH/1m/RsAIQUCQAJAIAogLV9FDQAgBUGAgIB4ciEFDAELIAVB////B3FDAAAAAEMAAIA/QwAAAABDPQo3QCARQz0KN0CUkyIKQwAAgD9eQQFxIgUbIApDAAAAAF0iCBsiEyATIAogBRsgCBtDAAB/Q5T8AEEYdHIhBQsgASAcOAIAIAAgBTYCAAsgAEEEaiEAIAFBBGohASAdIBv95AEhGyAeIBr95AEhGiACQQFqIgIgB0gNAAsLICIgI/3kASEiIDkgNWohOSA4QQFqIjggN0cNAAsLQQAhASA2DQAMAgsLAkAgA0EBRw0AIBcgEZMgCiAVk5UhOkMAAAA/IA6TIS1DAAAAPyASkyEyIBMgFpUhKkMAAIA/IAIqAjQiCpUhGCAKQ2ZmJj+UIREgAEEDdCIBQcThzIAAaigCACIGQX9qIQMgAUHA4cyAAGooAgAhCCAGsiITjCEUQQAoAuzizIAAITBBACgCwODMgAAhMUEAKAKw4MSAACEJIARBEEghC0EBIQEDQAJAICYgDCABQQFxIjUbIi4gDyAmIDUbIgRMDQD9DAAAAAAAAAAAAAAAAAAAAAAiISAEskMAAAA/kiIKIA6TICeUIBKSIhz9IAAgCiANIBAgNRsiASoCBJMgKiA6IDUbIgqUIAEqAgCSIhX9IAEgISAV/SAAIBz9IAEgGUMAAAAAXiIBGyEiICEgJyAKIAEb/SAAIAogJyABG/0gASEjIAkgBGwhLwNAAkAgIv0MAAAAvwAAAL8AAAC/AAAAv/3kAf1n/fgBIhr9GwAiAUEAIAFBAEobIgEgCSAa/RsBIgAgCSAASBsiAE4NACAgIC0gBLKS/RMiGv3mASAdIDIgAbOS/RMiH/3mASAN/QACGP3kAf3kASEbICUgGv3mASAeIB/95gEgDf0AAgj95AH95AEhGiAJIARsIgcgAWohAiAHIABqIQcgMCABIC9qQQJ0IgFqIQAgMSABaiEBA0ACQCAa/R8AIgogASoCAF8NACAIICFDAACAPyAKlSIcIBOUIBr9HwGU/SAAIBr9HwIgFJQgHJT9IAH9aP34ASIf/RsBIANxIAZsQQJ0aiAf/RsAIANxQQJ0aigCACIFQX9KDQBDAAAAACAcIBiUIhZDAACgv5RDAACAP5IiFSAVQwAAAABdGyEVAkACQCALDQBDAACAP0MAAAAAIAVBCHZB/wFxQfV+arJDWDm0PJQiFyAXQwAAAABdGyIXIBdDAACAP14bQ3sULj+UIAVB/wFxQYB/arJD0ETYOpSSIBWU/RP9DAAAdEMAAH9DAAB/QwAAAAAgG/3lAf3mASAb/eQBIR8MAQsgFUMnoIk7lP0TIAVB////B3H9Ef2JAf2pAf37Af3mAUMAAIA/IBWT/RP95AEgG/3mASEfCyAf/fgBIh8gH/2FASIfIB/9Zv0bACEFAkACQCAcIBFfRQ0AIAVBgICAeHIhBQwBCyAFQf///wdxQwAAAABDAACAP0MAAAAAQz0KN0AgFkM9CjdAlJMiHEMAAIA/XkEBcSIFGyAcQwAAAABdIikbIhUgFSAcIAUbICkbQwAAf0OU/ABBGHRyIQULIAEgCjgCACAAIAU2AgALIABBBGohACABQQRqIQEgHSAb/eQBIRsgHiAa/eQBIRogAkEBaiICIAdIDQALCyAiICP95AEhIiAvIAlqIS8gBEEBaiIEIC5HDQALC0EAIQEgNQ0ADAILCyADQQJGIgEgBEEPSnIhCCAXIBGTIAogFZOVITogA0EDRiAEQRBIcSEJQeABQagBIAEbIABBA3RqIgFB1ODMgABqKAIAIgZBf2ohCyAGQQJ1IgBBAyAEQQJ1a2whKSAAIARBA3FsIS8gAUHQ4MyAAGooAgAhBCAGsiIVjCEXQwAAAD8gDpMhLUMAAAA/IBKTITIgEyAWlSEqQwAAgD8gAioCNCIKlSEWIApDZmYmP5QhGEEAKALs4syAACE4QQAoAsDgzIAAITlBACgCsODEgAAhLkEBIQEDQAJAICYgDCABQQFxIjcbIjUgDyAmIDcbIjBMDQD9DAAAAAAAAAAAAAAAAAAAAAAiISAwskMAAAA/kiIKIA6TICeUIBKSIhz9IAAgCiANIBAgNxsiASoCBJMgKiA6IDcbIgqUIAEqAgCSIhP9IAEgISAT/SAAIBz9IAEgGUMAAAAAXiIBGyEiICEgJyAKIAEb/SAAIAogJyABG/0gASEjIC4gMGwhMQNAAkAgIv0MAAAAvwAAAL8AAAC/AAAAv/3kAf1n/fgBIhr9GwAiAUEAIAFBAEobIgEgLiAa/RsBIgAgLiAASBsiAE4NACAgIC0gMLKS/RMiGv3mASAdIDIgAbOS/RMiH/3mASAN/QACGP3kAf3kASEbICUgGv3mASAeIB/95gEgDf0AAgj95AH95AEhGiAuIDBsIgcgAWohAiAHIABqIQMgOCABIDFqQQJ0IgFqIQAgOSABaiEBA0ACQCAa/R8AIgogASoCAF8NAEMAAIA/IAqVIhwgGv0fApQhEyAcIBr9HwGUIRQCQAJAIAlFDQAgKSATjiATk0MQWHk+lEMIrHw+kiAVlPwAaiEHIC8gFCAUjpNDEFh5PpRD9P1UO5IgFZT8AGohBQwBCyAhIBQgFZT9IAAgEyAXlP0gAf1o/fgBIh/9GwEgC3EhByAf/RsAIAtxIQULQwAAAAAgHCAWlCIUQwAAoL+UQwAAgD+SIhMgE0MAAAAAXRshEyAEIAcgBmxBAnRqIAVBAnRqKAIAIQcCQAJAIAhFDQBDAACAP0MAAAAAIAdBCHZB/wFxQfV+arJDWDm0PJQiESARQwAAAABdGyIRIBFDAACAP14bQ3sULj+UIAdB/wFxQYB/arJD0ETYOpSSIBOU/RP9DAAAdEMAAH9DAAB/QwAAAAAgG/3lAf3mASAb/eQBIR8MAQsgE0M7x4A7lP0TIAdB////B3H9Ef2JAf2pAf37Af3mAUMAAIA/IBOT/RP95AEgG/3mASEfCyAf/fgBIh8gH/2FASIfIB/9Zv0bACEHAkACQCAcIBhfRQ0AIAdBgICAeHIhBwwBCyAHQf///wdxQwAAAABDAACAP0MAAAAAQz0KN0AgFEM9CjdAlJMiHEMAAIA/XkEBcSIHGyAcQwAAAABdIgUbIhMgEyAcIAcbIAUbQwAAf0OU/ABBGHRyIQcLIAEgCjgCACAAIAc2AgALIABBBGohACABQQRqIQEgHSAb/eQBIRsgHiAa/eQBIRogAkEBaiICIANIDQALCyAiICP95AEhIiAxIC5qITEgMEEBaiIwIDVHDQALC0EAIQEgNw0ACwsL4AMEAn8DfQN/An1BAEEAKALw4syAAEEBajYC8OLMgABBAEEAKALo4syAAEEBaiIGNgLo4syAACAAQQAoAoCAwIAAa0GksgJuIQcCQAJAAkAgBkEKSQ0AQQAoAqjgxIAARQ0AIAdBACgChIDAgABPDQAgB0GUAWwiB0GQgMCAAGoqAgAiCCAHQZSAwIAAaioCACAHQZiAwIAAaioCACIJIAdBnIDAgABqKgIAIgogB0GggMCAAGoqAgBDzcxMPZIQgYCAgAAhCwJAIANBmQNJDQAgCw0AIAVFDQIgB0GkgMCAAGohDCAKQwAAgD6UIQogBSEHA0BBASAHaCIGdEEAIAogBkEBdEEGcUF9arKUIAiSIAwgBkEDdGoiDUEEaioCACIOIA0qAgAiD5JDAAAAP5QgCSAKIAZBAXZBDnFBfWqylJMgCiAOIA+TQwAAAD+UQ83MTD2SEIGAgIAAGyAFcyEFIAdBf2ogB3EiBw0ACwsgCw0BCyAFRQ0AIAVB//8DRg0BA0AgACABIAIgBCAFaCIHQQJ0aigCACIGQQJ0aiAEIAUgB3ZBf3NoIAdqIgdBAnRqKAIAIAZrQQAQh4CAgABBfyAHdCAFcSIFDQALCw8LIAAgASACIANBABCHgICAAAs="),e=>e.charCodeAt(0)),{instance:t}=await WebAssembly.instantiate(n);return t.exports}var Bl=class{constructor(t,e){this.canvas=t,this.g=t.getContext("2d",{alpha:!1,desynchronized:!0}),this.layer=_f(1,1),this.ctx=this.layer.getContext("2d"),this.api=e,this.point={},this.projected={},this.items=[],this.mem=e.memory}init(t,e,i){let{api:s}=this,{info:r,world:o,shade:a,maps:c}=t;this.info=r,this.world=o,this.pilot=new Wo(e,i),this.leader=new Wo(1,i),this.lead={},this.smoke=_a(),this.drift=new Dr(r.id),this.fleck=yf(_l[r.id]);let l=this.puff=_f(32,32),h=l.getContext("2d"),u=h.createRadialGradient(16,16,0,16,16,16);u.addColorStop(0,"#ffde6b"),u.addColorStop(.55,"#ff913183"),u.addColorStop(1,"#ff481000"),h.fillStyle=u,h.fillRect(0,0,32,32),this.sky=t.sky,this.skyColor=yf(r.zenith),this.mist=yf(r.haze),this.horizon=[.492,.418,.441,.585,.545,.57,.401,.503][r.id],this.lights=r.sun,this.tint=r.id===7?"#c3e2ff":"#f9f5ff";let f=s.base(),d=y=>{let v=f;return f+=y+15&-16,f>s.memory.buffer.byteLength&&s.memory.grow(Math.ceil((f-s.memory.buffer.byteLength)/65536)),v},g=t.mesh||Or(o.relief,a),x=Pl(t);Nm(s,d,g,t.photo,r,o.water,this),this.tiles=new Nr(g.patches,g.xyz,{orderOnly:!0}),this.objects=Om(s,d,t.features),this.bridges=xm(s,d,x);let m=_f(1024,1024),p=m.getContext("2d",{willReadFrequently:!0});p.globalCompositeOperation="copy",p.imageSmoothingQuality="high";let _=0;for(let y of[0,1,4,5,3]){let v=c[y];for(let w=0;w<=6;w++){let S=1024>>w;p.drawImage(v,0,0,S,S);let E=d(S*S*4);new Uint8Array(s.memory.buffer,E,S*S*4).set(p.getImageData(0,0,S,S).data),s.texture(_,w,E,S)}_++}m.width=m.height=1,this.eye=d(72),this.color=f,this.w=this.h=0}resize(t,e){if(this.w===t&&this.h===e)return;this.w=this.canvas.width=this.layer.width=t,this.h=this.canvas.height=this.layer.height=e,this.depth=this.color+t*e*4;let i=this.depth+t*e*4,{mem:s}=this;i>s.buffer.byteLength&&s.grow(Math.ceil((i-s.buffer.byteLength)/65536)),this.view=new Float32Array(s.buffer,this.eye,18),this.z=new Float32Array(s.buffer,this.depth,t*e),this.frame=new ImageData(new Uint8ClampedArray(s.buffer,this.color,t*e*4),t,e)}backdrop(t,e){let i=this.w,s=this.h,r=this.g,o=t.focal*s,a=this.info.id,c=$(t.pitch,-1.3,1.3),h=a===3||a===5?1.6:a===2?1.19:1.045,u=1/Math.max(.78,Math.cos(c)),f=Math.PI*o*u,d=o/h*u,g=this.horizon+.055*(e.y-this.world.lz.y)/this.world.site.drop,x=Math.atan2(Math.sin(t.yaw),Math.cos(t.yaw)),m=f*(.5+x/Math.PI),p=d*(1-g-h*c);r.fillStyle=t.pitch<-.5?this.mist:this.skyColor,r.fillRect(0,0,i,s),r.save(),r.translate(i*.5,s*.5),r.rotate(-t.bank),r.drawImage(this.sky,-m,-p,f+.5,d),r.scale(-1,1),m<Math.max(i,s)&&r.drawImage(this.sky,m,-p,f+.75,d),f-m<Math.max(i,s)&&r.drawImage(this.sky,m-f*2,-p,f+.75,d),r.scale(-1,1);let _=r.createLinearGradient(0,d*.57-p,0,d*.969-p);if(_.addColorStop(0,this.mist+"00"),_.addColorStop(1,this.mist),r.fillStyle=_,r.fillRect(-2*i,d*.57-p,i*4,s*3+d),p<.75*s){let y=r.createLinearGradient(0,-p,0,d*.152-p);y.addColorStop(0,this.skyColor),y.addColorStop(1,this.skyColor+"00"),r.fillStyle=y,r.fillRect(-i,-p-1,i*2,d*.154)}r.restore()}drawObjects(t,e,i=0,s=1/0){let{api:r}=this;for(let o of t){let a=o.x-e.x,c=o.y-e.y,l=o.z-e.z,h=Br(o,a,c,l);h<i||h>=s||h>o.limit||!Ll(o,e,a,c,l,0)||h>90&&r.occluded(o.x,o.y,o.z,Math.max(o.rx,o.rz)+.06,o.ry+.06)||r.render(o.v,o.scratch,o.ii,o.elements,o.material)}}draw(t,e,i,s,r,o,a){this.resize(i,s);let{g:c,api:l,view:h,tiles:u,info:f}=this;h[0]=e.x,h[1]=e.y,h[2]=e.z,h[3]=e.rx,h[4]=e.ry,h[5]=e.rz,h[6]=e.ux,h[7]=e.uy,h[8]=e.uz,h[9]=e.fx,h[10]=e.fy,h[11]=e.fz,h[12]=s*e.focal,h[13]=6150,h[14]=r,h[15]=f.haze>>>16,h[16]=f.haze>>8&255,h[17]=f.haze&255,u.refresh(e),l.begin(this.color,this.depth,i,s,this.eye),this.drawObjects(this.bridges,e,0,125);for(let g of u.order){if(!g.mask)continue;let x=this.indices[g.key];l.relief(g.v,this.scratch,x.addr,x.n,x.spans,g.mask)}this.drawObjects(this.bridges,e,125),this.drawObjects(this.objects,e),this.backdrop(e,t),this.ctx.putImageData(this.frame,0,0),c.drawImage(this.layer,0,0),this.paintLanding(t,e),this.drawDrift(t,e,r);let d=va(this.track||this.world.guide,t,a,this.lead);d&&this.drawLeader(d,e,r),this.pilot.draw(c,t,e,i,s,r,o)}drawDrift(t,e,i){let{g:s,h:r,w:o,z:a,drift:c}=this,l=c.sample(t,e,i,r,o),h=c.points;if(l){s.save(),s.strokeStyle=this.fleck,s.lineCap="round";for(let u=0;u<l;u+=7){let f=h[u],d=h[u+1];if(a[(d|0)*o+(f|0)]*h[u+2]>1.001)continue;let g=h[u+3]*.37,x=h[u+4]*.37;s.globalAlpha=h[u+6]*.58,s.lineWidth=h[u+5],s.beginPath(),s.moveTo(f-g,d-x),s.lineTo(f+g,d+x),s.stroke()}s.restore()}}projectVisible(t,e){let i=mn(e,t.x,t.y,t.z,this.w,this.h,this.projected);if(i.d<1||i.x<0||i.x>=this.w||i.y<0||i.y>=this.h)return!1;let s=this.z[(i.y|0)*this.w+(i.x|0)];return s<=0||s*i.d<=1.001}drawLeader(t,e,i){let{g:s,w:r,h:o}=this,a=this.projected,c=ya(this.track||this.world.guide,t,this.smoke);for(let l=c-1;l>=0;l--){let h=this.smoke[l];if(!this.projectVisible(h,e))continue;let u=h.size*o*e.focal/a.d;s.globalAlpha=h.alpha*O((a.d-2)/6),s.drawImage(this.puff,a.x-u,a.y-u,2*u,2*u)}this.projectVisible(t,e)&&(s.globalAlpha=t.opacity,this.leader.draw(s,t,e,r,o,i,!1)),s.globalAlpha=1}paintLanding(t,e){let{lz:i}=this.world,s=this.w,r=this.h,o=this.g,a=mn(e,i.x,i.y+.088,i.z,s,r,this.projected);if(a.d<1||a.d>3850||a.x<-.5*s||a.x>s*1.5||a.y<-.7*r||a.y>1.6*r)return;let c=this.z[$(a.y|0,0,r-1)*s+$(a.x|0,0,s-1)];if(c>0&&1/c<a.d-22)return;let l=e.focal*r/a.d;o.save(),o.translate(a.x,a.y),o.rotate(-e.bank),o.scale(l,l*$((e.y-i.y)/a.d,.02,1.25)),o.fillStyle="#ef5522",o.strokeStyle="#fff",o.lineWidth=2,o.beginPath(),o.arc(0,0,9,0,Math.PI*2),o.fill(),o.stroke(),o.beginPath(),o.arc(0,0,20,0,Math.PI*2),o.stroke(),o.fillStyle="#fff";for(let h=0;h<4;h++)o.fillRect(-1,45,2,16),o.rotate(Math.PI*.5);o.restore()}dispose(){this.pilot?.dispose(),this.leader?.dispose(),this.layer.width=1,this.world=null}};/*!
fflate - fast JavaScript compression/decompression
<https://101arrowz.github.io/fflate>
Licensed under MIT. https://github.com/101arrowz/fflate/blob/master/LICENSE
version 0.8.2
*/var bn=Uint8Array,Hr=Uint16Array,FM=Int32Array,Vm=new bn([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0,0,0,0]),Hm=new bn([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,0,0]),NM=new bn([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]),Gm=function(n,t){for(var e=new Hr(31),i=0;i<31;++i)e[i]=t+=1<<n[i-1];for(var s=new FM(e[30]),i=1;i<30;++i)for(var r=e[i];r<e[i+1];++r)s[r]=r-e[i]<<5|i;return{b:e,r:s}},Wm=Gm(Vm,2),Xm=Wm.b,OM=Wm.r;Xm[28]=258,OM[258]=28;var qm=Gm(Hm,0),BM=qm.b,m4=qm.r,wf=new Hr(32768);for(le=0;le<32768;++le)zi=(le&43690)>>1|(le&21845)<<1,zi=(zi&52428)>>2|(zi&13107)<<2,zi=(zi&61680)>>4|(zi&3855)<<4,wf[le]=((zi&65280)>>8|(zi&255)<<8)>>1;var zi,le,Xo=(function(n,t,e){for(var i=n.length,s=0,r=new Hr(t);s<i;++s)n[s]&&++r[n[s]-1];var o=new Hr(t);for(s=1;s<t;++s)o[s]=o[s-1]+r[s-1]<<1;var a;if(e){a=new Hr(1<<t);var c=15-t;for(s=0;s<i;++s)if(n[s])for(var l=s<<4|n[s],h=t-n[s],u=o[n[s]-1]++<<h,f=u|(1<<h)-1;u<=f;++u)a[wf[u]>>c]=l}else for(a=new Hr(i),s=0;s<i;++s)n[s]&&(a[s]=wf[o[n[s]-1]++]>>15-n[s]);return a}),qo=new bn(288);for(le=0;le<144;++le)qo[le]=8;var le;for(le=144;le<256;++le)qo[le]=9;var le;for(le=256;le<280;++le)qo[le]=7;var le;for(le=280;le<288;++le)qo[le]=8;var le,Ym=new bn(32);for(le=0;le<32;++le)Ym[le]=5;var le;var VM=Xo(qo,9,1);var HM=Xo(Ym,5,1),Mf=function(n){for(var t=n[0],e=1;e<n.length;++e)n[e]>t&&(t=n[e]);return t},Xn=function(n,t,e){var i=t/8|0;return(n[i]|n[i+1]<<8)>>(t&7)&e},bf=function(n,t){var e=t/8|0;return(n[e]|n[e+1]<<8|n[e+2]<<16)>>(t&7)},GM=function(n){return(n+7)/8|0},WM=function(n,t,e){return(t==null||t<0)&&(t=0),(e==null||e>n.length)&&(e=n.length),new bn(n.subarray(t,e))};var XM=["unexpected EOF","invalid block type","invalid length/literal","invalid distance","stream finished","no stream handler",,"no callback","invalid UTF-8 data","extra field too long","date not in range 1980-2099","filename too long","stream finishing","invalid zip data"],qn=function(n,t,e){var i=new Error(t||XM[n]);if(i.code=n,Error.captureStackTrace&&Error.captureStackTrace(i,qn),!e)throw i;return i},qM=function(n,t,e,i){var s=n.length,r=i?i.length:0;if(!s||t.f&&!t.l)return e||new bn(0);var o=!e,a=o||t.i!=2,c=t.i;o&&(e=new bn(s*3));var l=function(dt){var vt=e.length;if(dt>vt){var I=new bn(Math.max(vt*2,dt));I.set(e),e=I}},h=t.f||0,u=t.p||0,f=t.b||0,d=t.l,g=t.d,x=t.m,m=t.n,p=s*8;do{if(!d){h=Xn(n,u,1);var _=Xn(n,u+1,3);if(u+=3,_)if(_==1)d=VM,g=HM,x=9,m=5;else if(_==2){var S=Xn(n,u,31)+257,E=Xn(n,u+10,15)+4,R=S+Xn(n,u+5,31)+1;u+=14;for(var b=new bn(R),M=new bn(19),A=0;A<E;++A)M[NM[A]]=Xn(n,u+A*3,7);u+=E*3;for(var L=Mf(M),D=(1<<L)-1,k=Xo(M,L,1),A=0;A<R;){var U=k[Xn(n,u,D)];u+=U&15;var y=U>>4;if(y<16)b[A++]=y;else{var z=0,V=0;for(y==16?(V=3+Xn(n,u,3),u+=2,z=b[A-1]):y==17?(V=3+Xn(n,u,7),u+=3):y==18&&(V=11+Xn(n,u,127),u+=7);V--;)b[A++]=z}}var N=b.subarray(0,S),X=b.subarray(S);x=Mf(N),m=Mf(X),d=Xo(N,x,1),g=Xo(X,m,1)}else qn(1);else{var y=GM(u)+4,v=n[y-4]|n[y-3]<<8,w=y+v;if(w>s){c&&qn(0);break}a&&l(f+v),e.set(n.subarray(y,w),f),t.b=f+=v,t.p=u=w*8,t.f=h;continue}if(u>p){c&&qn(0);break}}a&&l(f+131072);for(var it=(1<<x)-1,xt=(1<<m)-1,bt=u;;bt=u){var z=d[bf(n,u)&it],It=z>>4;if(u+=z&15,u>p){c&&qn(0);break}if(z||qn(2),It<256)e[f++]=It;else if(It==256){bt=u,d=null;break}else{var Xt=It-254;if(It>264){var A=It-257,Nt=Vm[A];Xt=Xn(n,u,(1<<Nt)-1)+Xm[A],u+=Nt}var j=g[bf(n,u)&xt],rt=j>>4;j||qn(3),u+=j&15;var X=BM[rt];if(rt>3){var Nt=Hm[rt];X+=bf(n,u)&(1<<Nt)-1,u+=Nt}if(u>p){c&&qn(0);break}a&&l(f+131072);var q=f+Xt;if(f<X){var et=r-X,st=Math.min(X,q);for(et+f<0&&qn(3);f<st;++f)e[f]=i[et+f]}for(;f<q;++f)e[f]=e[f-X]}}t.l=d,t.p=bt,t.b=f,t.f=h,d&&(h=1,t.m=x,t.d=g,t.n=m)}while(!h);return f!=e.length&&o?WM(e,0,f):e.subarray(0,f)};var YM=new bn(0);var ZM=function(n){(n[0]!=31||n[1]!=139||n[2]!=8)&&qn(6,"invalid gzip data");var t=n[3],e=10;t&4&&(e+=(n[10]|n[11]<<8)+2);for(var i=(t>>3&1)+(t>>4&1);i>0;i-=!n[e++]);return e+(t&2)},JM=function(n){var t=n.length;return(n[t-4]|n[t-3]<<8|n[t-2]<<16|n[t-1]<<24)>>>0};function Zm(n,t){var e=ZM(n);return e+8>n.length&&qn(6,"invalid gzip data"),qM(n.subarray(e,-8),{i:2},t&&t.out||new bn(JM(n)),t&&t.dictionary)}var $M=typeof TextDecoder<"u"&&new TextDecoder,KM=0;try{$M.decode(YM,{stream:!0}),KM=1}catch{}var Vs=new Map;function Jm(n,t){for(let e of Vs.keys())e!==n&&!ha.includes(e)&&!t.includes(e)&&Vs.delete(e)}function Vl(n){if(!Vs.has(n)){let t=new Promise((e,i)=>{let s=new Image;s.decoding="async",s.onload=async()=>{s.decode&&await s.decode().catch(()=>{}),e(s)},s.onerror=()=>{Vs.get(n)===t&&Vs.delete(n),i(Error("Could not load "+n))},s.src=pn(n)});Vs.set(n,t)}return Vs.get(n)}async function jM(n){if(globalThis.packed?.[n]){let e=atob(globalThis.packed[n].split(",")[1]),i=new Uint8Array(e.length);for(let s=0;s<e.length;s++)i[s]=e.charCodeAt(s);return i}let t=await fetch(pn(n));if(!t.ok)throw Error("Site data "+t.status);return new Uint8Array(await t.arrayBuffer())}async function $m(n){let t=await jM(od(n)),e;if(t[0]===87)e=t;else if(typeof DecompressionStream=="function"){let a=new Blob([t]).stream().pipeThrough(new DecompressionStream("gzip"));e=new Uint8Array(await new Response(a).arrayBuffer())}else e=Zm(t);let{dem:i,shade:s,guide:r}=rp(e,n),o=Ca(new Qs(n),new sr(i));return o.guide=r,{world:o,shade:s}}function Km(n,t,e){let i=En[n],s=Ca(new Qs(n),new sr(t)),r=Or(s.relief,e),{features:o,paths:a}=nf(s,e),c=sf(s,o,a,i);return{world:s,features:o,mesh:r,photo:c,info:i}}function jm(n){let t=new Array(n.length/10);for(let e=0,i=0;e<n.length;e+=10,i++)t[i]={type:n[e],x:n[e+1],y:n[e+2],z:n[e+3],w:n[e+4],h:n[e+5],d:n[e+6],tile:n[e+7],roof:n[e+8],light:n[e+9]};return t}var QM=["x","y","z","vx","vy","vz","yaw","tuck","flare","brake","bank","rollRate","time","aoa","suitLift","suitDrag"];function Qm(n,t){let e=n.world,i=e.lz;if(n.phase!=="canopy"||n.clearance<2.5||n.y>i.y+190||n.y<i.y-10||(n.x-i.x)**2+(n.z-i.z)**2>530**2)return!1;let s=t.state??(t.state={phase:"canopy",opening:1,wind:{}});for(let u of QM)s[u]=n[u];let r=n.y-n.clearance+1;for(let u=0;u<270&&(e.wind(s.x,s.y,s.z,s.time,s.wind),wa(s),Sa(s,0,0),s.x+=(s.vx+.5*s.ax*ce)*ce,s.y+=(s.vy+.5*s.ay*ce)*ce,s.z+=(s.vz+.5*s.az*ce)*ce,s.vx+=s.ax*ce,s.vy+=s.ay*ce,s.vz+=s.az*ce,s.time+=ce,s.y-r<3&&u%8===0&&(r=e.height(s.x,s.z)+1),!(s.y<=r));u++);let o=Math.sin(s.airYaw),a=Math.cos(s.airYaw),c=1/Math.tan(Kr);for(let u=0;u<24&&s.y>r;u++){let f=jd(s.y),d=s.y-r;e.wind(s.x,s.y,s.z,s.time,s.wind);let g=Math.min(2,d/(f-s.wind.y));if(s.x+=(o*c*f+s.wind.x)*g,s.y+=(s.wind.y-f)*g,s.z+=(-a*c*f+s.wind.z)*g,s.time+=g,r=e.height(s.x,s.z)+1,Math.abs(s.y-r)<.005)break}if(Math.abs(r-1-i.y)>19||Math.abs(s.y-r)>3||e.wet(s.x,s.z))return!1;t.x=s.x,t.z=s.z,t.y=r-1;let l=i.x-s.x,h=i.z-s.z;return t.error=Math.hypot(l,h),!0}var tb=[297,254,304,272,292,256,310,269];function t1(n){let t=n.world,e=t.lz;if(n.phase!=="flight"||n.autoDeploy||n.clearance<80||n.y-e.y<90||n.y-e.y>155||Math.abs(n.bank)>.34||n.vy<=-24||n.vy>=0)return!1;let i=e.x-n.x,s=e.z-n.z,r=Math.hypot(i,s);return r<tb[t.theme]&&r>120&&n.horizontal>0&&i*n.vx+s*n.vz>.9*r*n.horizontal}var K=n=>document.getElementById(n),as=n=>Math.round(n).toLocaleString("en-US"),e1=n=>String(n).padStart(2,"0"),ai=n=>e1(Math.floor(n/60))+":"+e1(Math.floor(n%60)),Ui=n=>n>=1e3?(n/1e3).toFixed(2)+" km":Math.round(n)+" m",n1=n=>(n*180/Math.PI%360+360)%360,Pe=(n,t)=>{n.hidden===t&&(n.hidden=!t)},de=(n,t)=>{let e=K(n),i=String(t);e.textContent!==i&&(e.textContent=i)};function eb(n,t){n.style.transform="rotate("+t.toFixed(1)+"deg)"}function Yo(n,t,e=!0,i=!1){let r=["\uC544\uCE58 "+Th(n)+"\uD68C","\uADFC\uC811 "+gs(n)+" m","\uCC29\uB959 "+ba+" m"];return'<div class="ribbons'+(e?"":" tiny")+(i?" ace":"")+'" aria-label="\uB3C4\uC804 '+Jr(t)+' / 3">'+["vault","skim","precision"].map((o,a)=>'<div class="'+(t&1<<a?"won":"")+'"><i>'+se(o)+"</i>"+(e?r[a]:"")+"</div>").join("")+"</div>"}var i1={exit:"",flight:"",stall:"\uC2E4\uC18D  \xB7  \uC2A4\uD2F1\uC744 \uC911\uB9BD\uC73C\uB85C",recover:"\uAE30\uB958 \uD68C\uBCF5",deploy:"\uB099\uD558\uC0B0 \uC804\uAC1C",canopy:"\uC88C\uC6B0\uB85C \uCC29\uC9C0 \uC9C0\uC810 \uC870\uC815",crash:"",landed:""},Hl=class{constructor(){this.p={},this.gatePoint={},this.prediction={},this.projected={},this.fp={},this.movement={},this.bankCue=new ea,this.time=0,this.message="",this.stamp=0,this.stalled=!1}notify(t,e=1.7,i=""){let s=K("beacon");s.hidden=!t,s.textContent=t,s.className=i,this.message=t,this.time=t?e:0}reset(t,e,i,s){this.notify(""),this.stamp=0;let r=xs(t.theme);this.lastBest=r.speed,this.flareTip=!1,this.lastChance=!1,this.stalled=!1,this.lastPhase="",K("hud").dataset.phase=i==="ready"?"ready":"exit",K("hud").classList.remove("low"),this.world=t,this.cadence=0,this.input=s,this.sync(e),K("takeoff").hidden=!!this.run||i!=="ready",K("deploy").hidden=!0,this.markerVisible=!1,this.readyToOpen=!1,this.bankCue.reset(),this.stickHelp="",K("nudge").hidden=K("split").hidden=!0,this.lastZ=null,this.redoUntil=0,this.redoTime=null,this.nextForecast=-1,this.hasForecast=!1,this.pullPrompt=!1;let o=i==="ready";for(let l of["another","nav-gate","fpm","guide-stick","pace","proximity","prediction","drift"])K(l).hidden=!0;K("guide").hidden=!!this.run||!o||!t.guide,K("ghost").hidden=!o||!this.best,K("section").hidden=!t.spans?.length,K("goals").hidden=!o||!e.challenges,o&&(K("arch-best").hidden=!r.speed,r.speed&&de("arch-best","\uCD5C\uACE0 "+Math.round(this.lastBest*3.6)+" km/h"),K("goals").innerHTML=Yo(t.theme,r.mask,!0,r.perfect)),K("skim-limit").textContent=" / "+gs(t.theme)+" m",K("aim").hidden=!0,K("way").hidden=!0,K("tape").hidden=i!=="replay",K("edge-name").textContent=t.site.name,K("edge-alt").textContent=as(t.site.altitude)+" m";let a=t.wind(0,t.exit.y,-174,0);K("edge-wind").innerHTML=se("wind")+Math.hypot(a.x,a.z).toFixed(1)+" m/s";let c=i==="replay";K("pause").innerHTML=se(c?"close":"pause"),K("pause").setAttribute("aria-label",c?"\uB9AC\uD50C\uB808\uC774 \uB2EB\uAE30":"\uC77C\uC2DC\uC815\uC9C0"),de("velocity",0),de("timer","00:00"),de("clearance",1),K("surface").hidden=!0,K("height-readout").firstElementChild.hidden=!1,de("sink","0"),de("msl",as(t.exit.y)),de("glide","\u2013"),K("meter").textContent=""}showTrack(t,e){this.best=t,this.chasing=!!t&&e,K("ghost").setAttribute("aria-pressed",String(this.chasing)),K("ghost").hidden=!t||K("guide").hidden,K("split").hidden=!0,t&&de("ghost-name","\uB0B4 \uAE30\uB85D \xB7 "+Ui(t.near))}sync(t){if(K("hud").dataset.view=t.first?"first":"quarter",K("hud").classList.toggle("clean",!t.hud),K("camera").setAttribute("aria-label",t.first?"\uCFFC\uD130\uBDF0\uB85C \uC804\uD658":"1\uC778\uCE6D\uC73C\uB85C \uC804\uD658"),K("camera").innerHTML=se(t.first?"perspective":"pilot"),K("toggle").setAttribute("aria-pressed",String(t.hud)),K("meter").hidden=!t.fps,K("guide").setAttribute("aria-pressed",String(t.guide&&!this.chasing)),de("wingman",t.guide||this.chasing?"\uC120\uB3C4 \uBE44\uD589":"\uB2E8\uB3C5 \uBE44\uD589"),this.input){K("goals").hidden=!t.challenges;let e=this.input.touched?"\uC67C\uCABD \uC2A4\uD2F1":"\uBC29\uD5A5\uD0A4",i=K("launch-actions").classList.contains("approach")&&this.world?this.world.site.name+" \xB7":e;de("launch-tip",i+(t.reverse?" \uC544\uB798\uB85C \uAE09\uAC15\uD558 \xB7 \uC704\uB85C \uC0C1\uC2B9":" \uC704\uB85C \uAE09\uAC15\uD558 \xB7 \uC544\uB798\uB85C \uC0C1\uC2B9"))}if(this.stickHelp=null,!t.hud||!t.challenges)for(let e of["another","nav-gate","fpm","guide-stick","proximity","prediction","drift","nudge","split"])K(e).hidden=!0}event(t,e){if(t.type==="pass"&&e?.challenges&&e.hud){let i=t.total>1?" "+t.passes+" / "+t.total:"",s=this.lastBest>0&&t.speed>=this.lastBest+.28?"  \xB7  \uCD5C\uACE0 \uAE30\uB85D":"";this.notify("\uC544\uCE58 \uD1B5\uACFC"+i+"  \xB7  "+Math.round(t.speed*3.6)+" km/h"+s,2,"pass")}else t.type==="goal"&&e?.hud&&!(this.time>0&&this.message?.startsWith("\uC544\uCE58 \uD1B5\uACFC"))?this.notify("\uADFC\uC811 \uBE44\uD589 "+t.length+" m \uB2EC\uC131",1.65,"pass"):t.type==="record"&&e?.hud&&this.time<=0?this.notify("\uADFC\uC811 \uBE44\uD589 \uAC1C\uC778 \uAE30\uB85D \uB3CC\uD30C",1.5,"pass"):t.type==="line"&&e?.hud&&this.time<=0&&t.gap?this.notify((t.side<0?"\uC67C\uCABD":"\uC624\uB978\uCABD")+" \uADFC\uC811 \uBE44\uD589  \xB7  "+t.gap.toFixed(1)+" m",1.35,"calm"):t.type==="line"&&e?.hud&&this.time<=0&&t.length>=95?this.notify("\uC5F0\uC18D \uADFC\uC811 \uBE44\uD589  "+Math.round(t.length)+" m",1.25,"calm"):t.type==="deploy"&&t.auto?this.notify("\uB099\uD558\uC0B0 \uC790\uB3D9 \uC804\uAC1C",1.85):i1[t.type]&&this.notify(i1[t.type],t.type==="canopy"?2.8:1.75,t.type==="stall"?"warn":"")}update(t,e,i,s,r,o,a){let c=o==="replay",l=t.phase==="ready",h=this.world.lz;if(this.time>0&&(this.time-=s)<=0&&(K("beacon").hidden=!0),l||this.run&&o==="ready")return;if(Pe(K("pace"),o==="flying"&&t.phase==="canopy"&&t.clearance>24),this.run?!c&&e&&i.hud&&this.section(t,e,i,a):i.hud&&i.challenges&&o!=="benchmark"&&e&&this.challenge(t,e,i,c,a),!c&&t.phase==="flight"&&t.clearance>10&&t.y-h.y<260&&!this.lastChance&&(this.lastChance=!0,this.readyToOpen=!!t.passes&&t.clearance>160&&t.vertical<23&&(i.guide||this.chasing),this.notify(i.autoDeploy?"\uD3C9\uC9C0\uC5D0\uC11C \uB099\uD558\uC0B0 \uC790\uB3D9 \uC804\uAC1C":this.readyToOpen?"\uB099\uD558\uC0B0 \uC804\uAC1C \uC900\uBE44":"\uB099\uD558\uC0B0\uC744 \uC804\uAC1C\uD558\uC138\uC694",2.7,i.autoDeploy?"":"warn")),!c&&!this.pullPrompt&&!i.autoDeploy&&t.phase==="flight"&&(i.guide||this.chasing)&&i.hud&&(t1(t)||this.readyToOpen&&(t.clearance<108||t.vertical>25))&&(this.pullPrompt=!0,this.notify("\uC9C0\uAE08 \uB099\uD558\uC0B0 \uC804\uAC1C",1.25,"pass")),!c&&t.phase==="canopy"&&t.clearance<12&&!this.flareTip&&(this.flareTip=!0,this.notify(i.reverse?"\uC704\uB85C \uBC00\uC5B4 \uAC10\uC18D":"\uC544\uB798\uB85C \uB2F9\uACA8 \uAC10\uC18D",2.4,"calm")),t.phase!==this.lastPhase&&(K("hud").dataset.phase=t.phase,K("deploy").hidden=!!this.run||c||t.phase!=="flight",this.lastPhase=t.phase),a-this.stamp>63||this.stamp===0){if(K("deploy").classList.toggle("now",!i.autoDeploy&&(this.pullPrompt||t.y-h.y<(this.readyToOpen?110:225))),this.stamp=a,!i.hud)return;let m=this.run?.line.id==="mesa"&&t.terrainDistance<32;Pe(K("surface"),m),Pe(K("height-readout").firstElementChild,!m);let p=Math.max(0,m?t.terrainDistance:t.clearance);de("velocity",Math.round(t.v*3.6)),de("clearance",p<10||m?p.toFixed(1):as(p)),de("sink",Math.abs(t.vertical).toFixed(1)),K("vsi").classList.toggle("up",t.vertical<-.2),de("glide",t.vertical>.8?Math.min(t.glide,99).toFixed(1):"\u2013"),de("msl",as(t.y)),de("timer",ai(Math.max(0,t.time-(this.run?.line.start||0)))),K("hud").classList.toggle("low",p<20);let _=n1(t.yaw);de("bearing",String(Math.round(_)%360).padStart(3,"0")+"\xB0"),K("ticks").style.transform="translate3d("+(-_%30*2-13)+"px,0,0)"}if(!i.hud||!e||this.run)return;if(!(t.opening>.35||t.y-h.y<315)){this.markerVisible&&(Pe(K("aim"),!1),Pe(K("way"),!1),this.markerVisible=!1);return}this.markerVisible=!0;let f=mn(e,h.x,h.y+2,h.z,innerWidth,innerHeight,this.p),d=f.d>2&&f.x>38&&f.x<innerWidth-38&&f.y>89&&f.y<innerHeight-36&&t.clearance>13,g=Math.hypot(h.x-t.x,h.z-t.z);Pe(K("aim"),d),d&&(K("aim").style.transform="translate3d("+f.x.toFixed(1)+"px,"+f.y.toFixed(1)+"px,0)",de("range",Ui(g)));let x=!d&&g>35&&t.clearance>10;if(Pe(K("way"),x),x){let m=K("way"),p=Ui(g);m.lastElementChild.textContent!==p&&(m.lastElementChild.textContent=p),eb(m.firstElementChild,n1(Math.atan2(h.x-t.x,t.z-h.z)-e.yaw))}}approach(t,e){let i=this.prediction;if(t.time>=this.nextForecast&&(this.nextForecast=t.time+.14,this.hasForecast=Qm(t,i),this.hasForecast)){let o=i.error<=ba;K("drift").classList.toggle("inside",o),K("prediction").classList.toggle("inside",o),de("miss",Math.round(i.error)+" m")}if(Pe(K("drift"),this.hasForecast),!this.hasForecast){Pe(K("prediction"),!1);return}let s=mn(e,i.x,i.y+.4,i.z,innerWidth,innerHeight,this.projected),r=s.d>1&&s.x>12&&s.x<innerWidth-12&&s.y>70&&s.y<innerHeight-35;Pe(K("prediction"),r),r&&(K("prediction").style.transform="translate3d("+s.x.toFixed(1)+"px,"+s.y.toFixed(1)+"px,0)")}challenge(t,e,i,s,r){!s&&t.phase==="canopy"&&t.phaseTime>.35?this.approach(t,e):(Pe(K("prediction"),!1),Pe(K("drift"),!1));let o=t.phase==="flight"&&t.time>2;if(!s&&o&&this.lastZ!==null&&t.z<this.lastZ&&this.lastZ-t.z<18)for(let m of t.world.spans??[]){let p=m.z-m.depth*.5-2;this.lastZ<=p||t.z>p||t.passMask&1<<m.id||t.y<m.y||Math.abs(t.x-m.x)>m.half+20||(this.redoTime=$(bh[t.world.theme][m.id][0]-3,t.time-9,t.time-5),this.redoUntil=t.time+3.6)}this.lastZ=t.z;let a=o&&!s&&t.time<this.redoUntil;Pe(K("another"),a),a&&(K("another").lastElementChild.style.transform="scaleX("+((this.redoUntil-t.time)/3.6).toFixed(3)+")");let c=o?Xd(t):null,l=c?t.z-c.z:1/0,h=o&&!s&&l<465&&l>75,u=K("nav-gate");if(h){let m=mn(e,c.x,c.y-15,c.z,innerWidth,innerHeight,this.gatePoint),p=m.d>5&&m.x>30&&m.x<innerWidth-30&&m.y>95&&m.y<innerHeight-80;Pe(u,p),p&&(u.style.transform="translate3d("+m.x.toFixed(1)+"px,"+m.y.toFixed(1)+"px,0)",u.style.opacity=String($((l-75)/80)),(this.stamp===0||r-this.stamp>63)&&de("arch-dist",Math.round(l/5)*5+" m"))}else Pe(u,!1);if(o&&l<395&&l>9&&!s){let m=l/Math.max(.01,-t.vz),p=mn(e,t.x+t.vx*m,t.y+t.vy*m,c.z,innerWidth,innerHeight,this.fp),_=p.d>3&&p.x>15&&p.x<innerWidth-15&&p.y>58&&p.y<innerHeight-55;Pe(K("fpm"),_),_&&(K("fpm").style.transform="translate3d("+p.x.toFixed(1)+"px,"+p.y.toFixed(1)+"px,0)")}else Pe(K("fpm"),!1);let d=o&&!s;if(Pe(K("proximity"),d),d&&(!this.stamp||r-this.stamp>63)){let m=t.terrainDistance<=10;K("proximity").classList.toggle("active",m);let p=$(t.nearDistance/gs(t.world.theme));K("proximity").classList.toggle("complete",p>=1),K("gap-bar").firstElementChild.style.transform="scaleX("+p.toFixed(3)+")";let _=t.terrainSide<-.62?"\u2190 ":t.terrainSide>.62?"\u2192 ":"";if(de("slip-tag",m?_+t.terrainDistance.toFixed(1)+" m":"\uADFC\uC811"),de("skimmed",Math.floor(t.nearDistance)),Pe(K("split"),this.chasing),this.chasing){let y=Math.round(t.nearDistance-Bd(this.best,t.time));de("difference",(y>0?"+":"")+y+" m"),K("split").classList.toggle("ahead",y>=0)}}let g="",x=0;if(!s&&o&&i.guide&&!this.chasing&&t.world.guide&&Math.abs(t.yaw)<.35){let m=Ud(t.world,t.time,this.movement);m&&Math.abs(t.x-m.x)<28&&Math.abs(t.y-m.y)<32&&Math.abs(t.z-m.z)<25?(g=m.action,x=m.remaining):m||(g=this.bankCue.update(t,this.input),x=this.bankCue.remaining)}this.stickAdvice(g,x,i)}section(t,e,i,s){let r=this.run,o=r.line,a=-t.z;this.stickAdvice(r.advice,r.remaining,i);let c=o.id==="mesa",l=!this.stamp||s-this.stamp>63,h=!1;if((o.id==="towers"||c)&&!r.done){let m=a>2106,p=c?-14:m?-33:-.5,_=c?1576:m?1199:1299,y=c?1320:m?2304:2029,v=y-a;if(v>42){let w=mn(e,p,_,-y,innerWidth,innerHeight,this.gatePoint);if(h=w.d>5&&w.x>42&&w.x<innerWidth-42&&w.y>145&&w.y<innerHeight-35,h){let S=K("nav-gate");S.style.transform="translate3d("+w.x.toFixed(1)+"px,"+w.y.toFixed(1)+"px,0)",S.style.opacity=String($((v-42)/40)),l&&de("arch-dist",Math.round(v/5)*5+" m")}}}if(Pe(K("nav-gate"),h),!l)return;let u=K("line-course"),f=m=>Math.floor(m)+"/"+o.goal+" m";de("line-count-a",c?Math.floor(r.peak)+" km/h":f(r.right)),de("line-count-b",c?r.left?"\uD1B5\uACFC":r.right?"\uC9C4\uC785":"\uB300\uAE30":f(r.left)),K("line-count-a").parentElement.classList.toggle("hit",!!r.markA),K("line-count-b").parentElement.classList.toggle("hit",!!r.markB);let d=!c&&t.terrainDistance<=10&&!r.done,g=K("line-range"),x=t.terrainSide>.58?"\uC624\uB978\uCABD ":t.terrainSide<-.58?"\uC67C\uCABD ":"";g.classList.toggle("close",d),de("line-range",d?x+t.terrainDistance.toFixed(1)+" m":Math.max(0,Math.round(o.finish-a))+" m \uB0A8\uC74C"),u.firstElementChild.style.transform="scaleX("+$((a-r.entry)/(o.finish-r.entry)).toFixed(3)+")"}stickAdvice(t,e,i){if(t!==this.stickHelp){this.stickHelp=t,K("guide-stick").hidden=!t;let s=t==="left"||t==="right";K("nudge").hidden=!s,s&&(K("nudge").dataset.side=t);let r=this.input?.analog??this.input?.touched,o={ready:"\uAE09\uAC15\uD558 \uC900\uBE44",up:"\uB05D\uAE4C\uC9C0 \uBC00\uAE30",down:"\uB05D\uAE4C\uC9C0 \uB2F9\uAE30\uAE30",release:"\uB193\uAE30",bank:this.run?"\uC120\uD68C \uC900\uBE44":r?"\uC2A4\uD2F1 \uC808\uBC18\uB9CC":"\uC9E7\uAC8C \uC120\uD68C",left:r?"\uC67C\uCABD \uC808\uBC18\uB9CC":"\uC67C\uCABD \uC9E7\uAC8C",right:r?"\uC624\uB978\uCABD \uC808\uBC18\uB9CC":"\uC624\uB978\uCABD \uC9E7\uAC8C"};t&&(K("guide-stick").dataset.action=i.reverse&&["down","up"].includes(t)?t==="up"?"down":"up":t,de("move-advice",o[K("guide-stick").dataset.action]))}t&&(K("cue-time").style.transform="scaleX("+e.toFixed(3)+")")}stats(t,e){if(K("meter").hidden||e-this.cadence<500)return;this.cadence=e;let i=t.summary();i.count>5&&de("meter",i.hz.toFixed(1)+" FPS \xB7 P95 "+i.p95.toFixed(1)+" ms")}};var Sf=()=>new Promise(requestAnimationFrame),Gl="",Tf=()=>{let n=document.createElement("canvas");return n.id="scene",n.setAttribute("aria-label","3D \uC719\uC288\uD2B8 \uBE44\uD589"),K("world").replaceChildren(n),n};async function nb(n){let t={};for(let[e,i]of Object.entries(n))t[e]=await createImageBitmap(i);return t}var Wl=class{constructor(t){this.engine=null,this.error=t,this.gen=0,this.scenery=-1,this.clock=new tr,this.follow=new Vr,this.eye={},this.pose={},this.stats={},this.received=0,this.pending=null,this.delay=0,this.revision=0}resize(){this.w=innerWidth,this.h=innerHeight,this.aspect=this.w/this.h,this.viewport?.resize(this.w,this.h),this.scale=Math.min(devicePixelRatio||1,2,Math.sqrt(1048576/(this.w*this.h))),this.pw=Math.round(this.w*this.scale),this.ph=Math.round(this.h*this.scale)}init(){if(!this.engine){if(Gl!=="cpu"&&Gl!=="local"){let t=Tf(),e={powerPreference:"high-performance",alpha:!1,antialias:!0,depth:!0,stencil:!1},i=t.getContext("webgl2",e);if(i){let s=i.getExtension("WEBGL_debug_renderer_info"),r=s?i.getParameter(s.UNMASKED_RENDERER_WEBGL):"";!/swiftshader|llvmpipe|softpipe|lavapipe|software rasterizer|microsoft basic render/i.test(r)||Gl==="gpu"?(this.viewport=new kl(t,a=>{t===this.canvas&&this.viewport&&this.onLost(a)}),this.canvas=t,this.engine="webgl"):i.getExtension("WEBGL_lose_context")?.loseContext()}}if(this.viewport||(this.canvas=Tf(),this.engine=Gl!=="local"&&typeof Worker<"u"&&typeof OffscreenCanvas<"u"&&typeof createImageBitmap=="function"?"worker":"local",this.engine==="worker"&&(this.mail=this.canvas.getContext("bitmaprenderer",{alpha:!1}),this.mail||(this.blit=this.canvas.getContext("2d",{alpha:!1})))),typeof Worker<"u"&&this.engine!=="local")try{this.workerUrl=URL.createObjectURL(new Blob([`(()=>{var K=(s,t=0,n=1)=>Math.max(t,Math.min(n,s)),J=(s,t,n)=>s+(t-s)*n,w=s=>(s=K(s),s*s*(3-2*s));function bt(s){return()=>(s=Math.imul(s,1664525)+1013904223>>>0)/4294967296}var Ms=Math.PI*2;function It(s,t,n,e,o,i,c,r,h,f,a,l=3){return{id:s,style:t,x:n,z:-e,y:o,depth:i,top:c,half:r,radius:h,pier:f,rise:a,count:l,angle:0}}var dn=[[It(0,"stone",9,984,2172,7,3.9,142,36,9,30)],[It(0,"rock",-15,960,1715,20,11,154,34,19,40)],[It(0,"steel",18,560,1036,12,7,148,39,7,30)],[It(0,"steel",-12,1200,1564,14.5,6,155,23,6,24,5)],[It(0,"rock",19,1080,2619,20,10.2,162,35,21,32)],[It(0,"rock",-10,760,844,18,10,171,39,19,45)],[It(0,"stone",0,600,2053,8.8,5.4,138,31,11,24),It(1,"steel",19,1080,1876,11,6,142,22,7,21,5)],[It(0,"rock",-24,1240,1755,16,9,165,36,17,37)]];function Ut(s){return dn[s.theme]||[]}function At(s,t){return s.y+s.top+(s.style==="rock"?1.75*Math.sin(t*.093+.8)+1.31*Math.sin(t*.157-1.1)+2.95*Math.sin(t*.042-.35):0)}var l0=.38,zt=.85,vt=32;function o0(s,t,n){let e=Math.PI*(n/vt-.5),o=Math.sin(e),i=Math.cos(e),c=t*(s.radius*2+s.pier)+s.radius*o,r=s.y-s.rise*(1-i);if(s.style==="rock"&&n>0&&n<vt){let h=s.z*.039+t*2.41,f=t?1:.56,a=Math.sin(h+e*3)+.47*Math.sin(h*3-e*8);c+=i*i*f*(t?4.25:4.6*o)*a;let l=Math.sin(h*2+n*.76)+.47*Math.cos(n*1.9-h),u=t?3.4+Math.sin(h)*3.75:0;r+=i*(f*(t?1:o)*2.7*l-u)}return{u:c,y:r}}var Xt=[[1310,1585.5,-.94],[1320,1576,-.98],[1340,1556,-.98],[1360,1539,-.7],[1380,1528,-.46],[1400,1520,-.3],[1420,1515,-.13],[1440,1513,-.03],[1460,1513,-.05],[1470,1512.5,-.08]],Yt=Xt[0][0],m0=Xt[Xt.length-1][0],gn=5,Qt=40,{sin:ht,cos:St,PI:d1,fround:Pt}=Math,z1=s=>2*d1*s/Qt-d1*.5,V0=100;function Z0(s){return s.theme===1&&!!s.slot}function w1(s){let t=1;for(;Xt[t][0]<s;)t++;let[n,e,o]=Xt[t-1],[i,c,r]=Xt[t],h=(s-n)/(i-n);return e+(c-e)*w(h)+h*(1-h)*(i-n)*(o*(1-h)-r*h)}function k1(s,t){let n=z1(t),e=St(n),o=ht(n),i=w((1340-s)/30),c=w((s-1430)/40),r=.78*ht(3*n+s*.092)+.54*ht(5*n-s*.054)+.34*St(9*n+s*.087)+.17*ht(13*n-s*.21),h=13.7+2.8*i+2.3*c+1.18*St(s*.1)+r,f=18.6+3.3*i+3.1*c+.65*ht(s*.08)+r,a=-14+h*e+.8*ht(s*.071)+1.65*o*ht(s*.045)+.62*ht(4*n+s*.12),l=w1(s)+f*o+.66*ht(2*n-s*.13);return[Pt(a),Pt(l),-s,V0*t/Qt]}var u0;function bn(){if(!u0){u0=[];for(let s=Yt;s<=m0;s+=gn)u0.push(Array.from({length:Qt},(t,n)=>k1(s,n)))}return u0}function I1(s,t){let n=St(s),e=ht(s),o=(t-Yt)/(m0-Yt),c=-13+Math.sign(n)*Math.abs(n)**.7*(149+10*ht(t*.083+1.8*n)+5*ht(t*.123+n*3)),r=1642-46*o+11*ht(.07*t+2.5*n)+3.5*St(.13*c)+8*St(5*s),h=w1(t),f=h+(e<0?e*(h-1040):(r-h)*e**.72);return[c,f,-t]}function g1(s,t,n,e){let o=k1(t,n),i=I1(s,t),c=o[0]+(i[0]-o[0])*e,r=o[1]+(i[1]-o[1])*e,h=Math.min(e*9,1),f=2.6*ht(r*.22+c*.057)+1.1*St(r*.43+.6*ht(c*.15)),a=8*ht(c*.094)+5*St(c*.28+r*.016)+6*St(s*4+t),l=h*(10+5*e+f+a*(.2+.8*e));return[Pt(c),Pt(r),Pt(-t+(t===Yt?l:-l))]}function zn(){let s=[],t=bn(),n=r=>Array.from({length:Qt},(h,f)=>r(z1(f),f)),e=(r,h,f)=>{for(let a=0;a<Qt;a++){let l=(a+1)%Qt;s.push(b1(r[a],r[l],h[l],f),b1(r[a],h[l],h[a],f))}};for(let r=1;r<t.length;r++)e(t[r-1],t[r],0);let o=t[0],i=t[t.length-1];for(let r of[.018,.04,.068,.108,.16,.22,.29,.38,.49,.61,.75,.88,1]){let h=n((a,l)=>g1(a,Yt,l,r)),f=n((a,l)=>g1(a,m0,l,r));e(h,o,1),e(i,f,1),o=h,i=f}let c=o;for(let r=1;r<=20;r++){let h=r/20,f=r===20?i:n((a,l)=>{let u=-(o[l][2]*(1-h)+i[l][2]*h),x=I1(a,Yt*(1-h)+m0*h);return[Pt(x[0]),Pt(x[1]),Pt(-u)]});e(f,c,2),c=f}return s}function b1(s,t,n,e){let o=t[0]-s[0],i=t[1]-s[1],c=t[2]-s[2],r=n[0]-s[0],h=n[1]-s[1],f=n[2]-s[2],a=i*f-c*h,l=c*r-o*f,u=o*h-i*r,x=Math.hypot(a,l,u);return{a:s,b:t,c:n,side:e,nx:a/x,ny:l/x,nz:u/x,x0:Math.min(s[0],t[0],n[0]),x1:Math.max(s[0],t[0],n[0]),y0:Math.min(s[1],t[1],n[1]),y1:Math.max(s[1],t[1],n[1]),z0:Math.min(s[2],t[2],n[2]),z1:Math.max(s[2],t[2],n[2])}}function B0(s){let t=1/0,n=1/0,e=1/0,o=-1/0,i=-1/0,c=-1/0;for(let h of s)t=Math.min(h.x0,t),o=Math.max(h.x1,o),n=Math.min(h.y0,n),i=Math.max(h.y1,i),e=Math.min(h.z0,e),c=Math.max(h.z1,c);let r={x0:t,y0:n,z0:e,x1:o,y1:i,z1:c};if(s.length<=8)r.faces=s;else{let h=o-t,f=i-n,a=c-e,l=h>f&&h>a?0:f>a?1:2,u=l===0?t+o:l===1?n+i:e+c,x=[],m=[];for(let y of s)((l===0?y.x0+y.x1:l===1?y.y0+y.y1:y.z0+y.z1)<u?x:m).push(y);!x.length||!m.length?r.faces=s:(r.left=B0(x),r.right=B0(m))}return r}function W0(s,t,n,e,o,i){let c=t[0]-s[0],r=t[1]-s[1],h=t[2]-s[2];return e-=s[0],o-=s[1],i-=s[2],(r*i-h*o)*n.nx+(h*e-c*i)*n.ny+(c*o-r*e)*n.nz>=-1e-8}function v1(s,t,n,e){return W0(s.a,s.b,s,t,n,e)&&W0(s.b,s.c,s,t,n,e)&&W0(s.c,s.a,s,t,n,e)}function p0(s,t,n,e,o){s.t=t,s.kind="rock",s.nx=n,s.ny=e,s.nz=o}function D0(s,t,n,e,o,i,c,r,h,f){n-=s[0],e-=s[1],o-=s[2];let a=t[0]-s[0],l=t[1]-s[1],u=t[2]-s[2],x=a*a+l*l+u*u,m=(a*n+l*e+u*o)/x,y=(a*i+l*c+u*r)/x;for(let M=0;M<2;M++){M&&(n-=m*a,e-=m*l,o-=m*u,i-=y*a,c-=y*l,r-=y*u);let p=n*n+e*e+o*o-h*h,b=-(n*i+e*c+o*r),d=p*(i*i+c*c+r*r),g=b*b-d;if(p>0&&(b<=0||g<-8*Number.EPSILON*(b*b+d)))continue;let z=p<=0?0:p/(b+Math.sqrt(Math.max(0,g)));if(z>1||z>=f.t)continue;let I=m+z*y;if(M&&(I<0||I>1))continue;let L=n+z*i,_=e+z*c,v=o+z*r,k=Math.hypot(L,_,v);k>1e-9&&p0(f,z,L/k,_/k,v/k)}}function y0(s,t,n,e,o,i,c,r,h,f){if(!(s.x0-r>t+Math.max(o,0)||s.x1+r<t+Math.min(o,0)||s.y0-r>n+Math.max(i,0)||s.y1+r<n+Math.min(i,0)||s.z0-r>e+Math.max(c,0)||s.z1+r<e+Math.min(c,0))){if(!s.faces){y0(s.left,t,n,e,o,i,c,r,h,f),y0(s.right,t,n,e,o,i,c,r,h,f);return}for(let a of s.faces){let{nx:l,ny:u,nz:x,a:m}=a,y=l*(t-m[0])+u*(n-m[1])+x*(e-m[2]),M=l*o+u*i+x*c,p=y<0?-1:1,b=Math.abs(y)<=r?0:M?(p*r-y)/M:1/0;b<0||b>1||b>=h.t||(v1(a,t+b*o,n+b*i,e+b*c)?f?p0(h,b,l,u,x):p0(h,b,p*l,p*u,p*x):r>0&&(D0(m,a.b,t,n,e,o,i,c,r,h),D0(a.b,a.c,t,n,e,o,i,c,r,h),D0(a.c,m,t,n,e,o,i,c,r,h)))}}}function N0(s,t,n){let e=t[0]-s[0],o=t[1]-s[1],i=t[2]-s[2],c=s[0]-n.x,r=s[1]-n.y,h=s[2]+n.n,f=K(-(c*e+r*o+h*i)/(e*e+o*o+i*i)),a=c+f*e,l=r+f*o,u=h+f*i,x=a*a+l*l+u*u;x<n.best&&(n.best=x,n.east=a,n.north=-u)}function G0(s,t){let n=Math.max(0,s.x0-t.x,t.x-s.x1),e=Math.max(0,s.y0-t.y,t.y-s.y1),o=Math.max(0,s.z0+t.n,-t.n-s.z1);if(!(n*n+e*e+o*o>=t.best)){if(!s.faces){G0(s.left,t),G0(s.right,t);return}for(let i of s.faces){let{a:c,b:r,c:h}=i,f=i.nx*(c[0]-t.x)+i.ny*(c[1]-t.y)+i.nz*(c[2]+t.n);f*f>=t.best||(v1(i,t.x,t.y,-t.n)?(t.best=f*f,t.east=f*i.nx,t.north=-f*i.nz):(N0(c,r,t),N0(r,h,t),N0(h,c,t)))}}}var x0;function K0(){if(x0)return x0;let s=zn(),t=B0(s),n={};return x0={faces:s,bounds:t,sweep(e,o,i,c,r,h,f,a){if(i>=t.z0&&i<=t.z1&&o<=t.y1&&o>=t.y0&&e>=t.x0&&e<=t.x1&&(n.t=2,y0(t,e,o,i,0,t.y1+1-o,0,0,n,!0),n.t<=1&&n.ny>0)){p0(a,0,n.nx,n.ny,n.nz);return}y0(t,e,o,i,c-e,r-o,h-i,f,a,!1)},nearest(e){G0(t,e)}},x0}var wn=[[-55,1978,24,26,1291,11,1],[24,2056,18,27,1345,9,2],[-56,2146,20,24,1329,8,2],[-41,2234,22,23,1181,10,1],[14,2250,10,23,1336,11,2],[-55,2330,16,26,1232,9,1],[42,2440,17,24,1192,10,1],[-57,2472,15,23,1213,9,2],[36,2538,23,24,1138,11,1],[-13,2638,31,25,1012,8,1]];function A1(s,t,n,e,o){let i=bt(92912),c=[],r=t.length;function h(a,l,u,x,m,y,M=0){let p=-l,b=s.ground(a,p);for(let g=-1;g<2;g+=2)for(let z=-1;z<2;z+=2)b=Math.min(b,s.ground(a+g*u,p+z*x));b-=3;let d=m-b;if(!(d<10||b<s.water-2)){if(c.push({x:a,n:l,w:u,d:x}),e(o,a,b,p,u,d,x,y),M){let g=2.8+5*i();e(o,a,m-.15,p,u*.48,g,x*.56,1),M>1&&(e(o,a,m+g-.16,p,u*.32,2.8,x*.33,y),e(o,a+(a>0?u:-u),b,p,u*.23,d*.68,x*.86,y===11?8:11))}n.push([a-u-5,p-x-6,a+u+5,p-x-6,9],[a-u-5,p+x+6,a-u-5,p-x-6,9])}}for(let a of wn)h(...a);for(let a=-5;a<=5;a++){let l=61*a-14;for(let u=0;u<12;u++){let x=1982+u*68;if(Math.abs(a)<=1||i()<.19)continue;let m=s.ground(l,-x)+30+i()**1.5*(281-12*u);h(l,x,17+i()*7,18+i()*7,m,8+Math.floor(i()*4),i()<.47?1:0)}}for(let a=0;a<12;a++){let l=1951+a*68;n.push([-366,-l,352,-l,11.6])}for(let a=-5;a<5;a++){let l=61*a+16.5;n.push([l,-1951,l,-2699,10])}let f=0;for(let a=0;a<t.length;a++){let l=t[a];a<r&&l.y<s.lz.y+80&&l.z<-1925&&l.z>-2770&&Math.abs(l.x)<365&&c.some(u=>Math.abs(u.x-l.x)<u.w+l.w+2&&Math.abs(u.n+l.z)<u.d+l.d+2)||(t[f++]=l)}t.length=f}var kn=[["peak",12048626,1461900,[-.86,.75,-.31],12103590,16773594,2150,2630],["wing-canyon",15510915,4274539,[-.83,.36,-.52],13528651,16763529,1300,4900],["wing-fjord",11918054,2253728,[.74,.63,-.58],9013650,16773844,1e3,1390],["newyork",16169902,7821223,[.63,.34,-.69],11506309,16759941,1830,2690],["himalaya",12049395,1071006,[-.86,.79,.18],11838617,16773339,2150,2090],["sydney",12969194,2258356,[-.73,.86,-.24],13473645,16773069,1310,2600],["wing-maple",15382943,3230329,[.78,.42,-.31],9602419,16761221,2030,2590],["night",3431310,597058,[.49,.54,-.84],8166081,8043263,1040,1390]],M0=kn.map(([s,t,n,e,o,i,c,r],h)=>({id:h,sky:s+".webp",preview:"wing-site-"+h+".webp",haze:t,zenith:n,sun:e.map(f=>f/Math.hypot(...e)),stone:o,sunlight:i,trees:c,snow:r}));var e0=15,S1=.48,d0=["x","y","z","pitch","bank","yaw","tuck","flare","opening","brake","v","clearance","phaseTime","g"],T1=[64,8,8,1e4,1e4,1e4,3e4,3e4,3e4,3e4,256,16,250,1024],In=["exit","flight","opening","canopy","landed"],yt=d0.length+1;function vn(s,t,n){let e=K(t*e0,0,s.length/yt-1),o=Math.floor(e)*yt,i=Math.min(s.length-yt,o+yt),c=e-Math.floor(e);n.time=t,n.phase=In[s[o]];for(let r=0;r<d0.length;r++)n[d0[r]]=d0[r]==="phaseTime"&&s[o]!==s[i]?s[o+1+r]/T1[r]+c/e0:J(s[o+1+r],s[i+1+r],c)/T1[r];return n}function E1(s,t,n,e){if(!s||!n||t.phase==="ready"||t.phase==="crashed"||t.phase==="landed"||t.time+S1>=s.length/(e0*yt))return null;vn(s,t.time+S1,e);let o=e.x-t.x,i=e.y-t.y,c=e.z-t.z,r=Math.sqrt(o*o+i*i+c*c),h=e.opening>.15?9:2.4;return e.opacity=w((r-h)/Math.max(1,h))*(1-w((r-140)/95))*(1-w((e.time-(s.length/(e0*yt)-2))/1.5)),e.opacity>.005?e:null}var g0=26;function L1(s,t,n){if(!t||t.time<1.7||t.phase!=="flight")return 0;let e=w((t.time-1.7)/1.6)*t.opacity;for(let o=0;o<g0;o++){let i=o/(g0-1),c=t.time-i*.32,r=K(c*e0,0,s.length/yt-1),h=r|0,f=h*yt,a=Math.min(s.length-yt,f+yt),l=r-h,u=c*4.5+o*.35,x=Math.sin(u*.68+c*5.45)*i,m=J(s[f+5],s[a+5],l)/1e4,y=J(s[f+6],s[a+6],l)/1e4,M=J(s[f+4],s[a+4],l)/1e4,p=.49+.05*Math.sin(u)+.62*x,b=.94+.35*i,d=n[o];d.x=J(s[f+1],s[a+1],l)/64+p*Math.cos(m)-b*Math.sin(y),d.y=J(s[f+2],s[a+2],l)/8-p*Math.sin(m)-b*Math.sin(M)+.61*i+.38*Math.sin(1.67*u)*i,d.z=J(s[f+3],s[a+3],l)/8+b*Math.cos(M),d.size=(.115+i*.62)*(.96+.16*Math.sin(u*1.94)),d.alpha=e*(.4+.13*Math.sin(u*1.1))*(1-w(i))*.54}return g0}var P1=()=>Array.from({length:g0},()=>({}));var rt=32,st=rt+1,C1=st*st,H1=526,An=-8192,Sn=-4096,Tn=16384;function En(){let s=[];function t(e,o,i){let c=Math.max(0,Math.abs(e+i*.5)-i*.5),r=o+i;if(c<16&&r>-12&&o<30&&i>8||c<48&&r>-16&&o<64&&i>16||c<128&&r>-32&&o<160&&i>32||c<240&&r>-96&&o<320&&i>64||c<448&&r>-128&&o<2048&&i>128||c<832&&r>-256&&o<2816&&i>256||c<1800&&r>-768&&o<4608&&i>512||c<3328&&r>-1024&&o<5632&&i>1024||i>2048){let f=i*.5;return{x:e+f,z:o+f,c:[t(e,o,f),t(e+f,o,f),t(e,o+f,f),t(e+f,o+f,f)]}}let h={x:e,z:o,size:i,id:s.length,step:i/rt,offset:s.length*C1};return s.push(h),h}let n=t(An,Sn,Tn);if(s.length!==H1)throw Error("Survey format mismatch");return{root:n,leaves:s}}function j1(s,t,n){let e=s;for(;e.c;)e=e.c[(t>=e.x?1:0)+(n>=e.z?2:0)];return e}var z0=H1*C1,b0=class{constructor(t){Object.assign(this,En()),this.dem=t}tile(t,n){return j1(this.root,t,n)}ground(t,n){let e=-n,o=j1(this.root,t,e),i=this.dem,c=Math.max(0,Math.min(rt,(t-o.x)/o.step)),r=Math.max(0,Math.min(rt,(e-o.z)/o.step)),h=Math.min(rt-1,c|0),f=Math.min(rt-1,r|0),a=c-h,l=r-f,u=o.offset+f*st+h;return a+l<1?i[u]+a*(i[u+1]-i[u])+l*(i[u+st]-i[u]):i[u+st+1]+(1-a)*(i[u+st]-i[u+st+1])+(1-l)*(i[u+1]-i[u+st+1])}},Us=z0*2;function F1(s,t){return s.ground=t.ground.bind(t),s.relief=t,s}var lt=0,wt=1,w0=2;function Ln(s,t){return s+t*4096}function _1(s,t){let n=s.theme,e=M0[n],o=bt(779+n*34057),i=[],c=[],r=s.lz,h=s.relief,f=(v,k)=>{let A=h.tile(v,-k);return .535+.465*(t[A.offset+Math.round((v-A.x)/A.step)+st*Math.round((-k-A.z)/A.step)]>>3)/31},a=(v,k,A,T,E,j,O,D,Z=0)=>i.push({type:v,x:k,y:A,z:T,w:E,h:j,d:O,tile:D,roof:Z,light:f(k,T)*(.84+.25*o())}),l=n===1,u=n===7,x=n===4,m=n===3,y=n===5,M=u||x,p=new Set,b=(v,k)=>Ln(Math.floor(v/8),Math.floor(k/8)),d=(v,k)=>{let A=Math.abs(v-r.x);return Math.abs(k-r.z)<195&&A<175||k>-2150&&k<0&&Math.abs(v)<34};function g(v,k,A=!1){if(d(v,k))return!1;let T=s.ground(v,k);if(T<s.water+1.7||T>r.y+(A?121:245))return!1;let E=A?8.8+o()*6:3+o()*3.25,j=A?8.7+o()*5.6:3+o()*4.65,O=T,D=T;for(let U=-1;U<=1;U+=2)for(let Y=-1;Y<=1;Y+=2){let et=s.ground(v+U*E,k+Y*j);O=Math.min(et,O),D=Math.max(et,D)}if(D-O>(A?10.5:4.95)||O<s.water+1)return!1;for(let U=-E-2;U<E+9;U+=6)for(let Y=-j-2;Y<j+9;Y+=6)if(p.has(b(v+U,k+Y)))return!1;let Z=A?0:1.8+o()*2.85,X=A?14+Math.pow(o(),2.8)*Math.max(28,259-Math.abs(k-r.z+500)*.118):(o()<.72?4:7.35)+Z+o()*1.55;for(let U=-E;U<E+5;U+=7.5)for(let Y=-j;Y<j+5;Y+=7.5)p.add(b(v+U,k+Y));return a(wt,v,O-.6,k,E,D-O+X+.6,j,A?Math.floor(o()*4)+8:[0,3,4,5,7,12][Math.floor(o()*6)],Z),!0}let z=u?3:l?9:m?17:M?9:32;for(let v=0;v<z;v++){let k=r.x+(v%2?-1:1)*(232+o()*1020),A=r.z+621-o()*1640;v<2&&(k=r.x+(v%2?-247:272),A=r.z-110);let T=o()*Math.PI,E=Math.cos(T),j=Math.sin(T),O=7+Math.floor(o()*11),D=null;for(let Z=-O;Z<=O;Z++){let X=k+E*Z*16+j*9*Math.cos(Z*.41),U=A+j*Z*16-E*9*Math.cos(Z*.41),Y=s.ground(X,U);if(Y<s.water+1||Y>r.y+165){D=null;continue}if(!d(X,U)){D&&!d(D.x,D.z)&&c.push([D.x,D.z,X,U,5.3]),D={x:X,z:U};for(let et=-1;et<=1;et+=2){if(o()<.38)continue;let q=et*(11+18*o());g(X-j*q,U+E*q)}}}}if(m)for(let v=-33;v<34;v++)for(let k=-31;k<=18;k++){if(o()<.36)continue;let A=v*44-18,T=r.z+k*46;T>r.z-181&&Math.abs(A)<355||g(A,T,!0)&&c.push([A-21,T+21,A+22,T+21,8],[A-21,T+21,A-21,T-26,8])}for(let v=0;v<1290;v++){let k=v<440,A=(o()-.5)*(k?135:660),T=k?10-o()*247:-100-o()*1800;if(Math.abs(A)<3.9&&T>-37)continue;let E=s.ground(A,T);if(E<s.water+7)continue;let j=(k?.32:.87)+o()**2*(k?2.8:6.2);Math.max(Math.abs(s.ground(A+j,T)-E),Math.abs(s.ground(A,T-j)-E))>j*1.8||Math.abs(A)<3.2||a(w0,A,E-.65*j,T,j,1.4*j+j*o(),j*(.65+o()*.57),Math.floor(o()*32))}let I=u?0:l?160:M?440:m?575:1520;for(let v=0;v<I;v++){let k=(o()-.5)*2430,A=60-o()*6070,T=v%3===0;T&&(k=(o()-.5)*756,A=-345-o()*1875);let E=18+o()*100;for(let j=0;j<(T?35:45);j++){let O=k+E*(o()+o()-1),D=A+E*(o()+o()-1);if(d(O,D)||p.has(b(O,D)))continue;let Z=s.ground(O,D);if(Z<s.water+1.2||Z>e.trees+72*o())continue;let X=s.ground(O+4,D),U=s.ground(O,D+4);if(Math.abs(Z-X)+Math.abs(Z-U)>5.15)continue;let Y=x?2:n===6?o()<.12?0:3+Math.floor(o()*4):y?6+(o()>.81?1:0):l?6:o()<.56?0:o()<.79?1:7,et=(l?2:5)+(l?4:16)*(.07+o()**1.38)*(.62+.48*K((e.trees-Z)/140)),q=et*(Y>=4?.43:.268);a(lt,O,Z-et*.11,D,q,et,q,Y)}}let L=i.length;for(let v=0;v<L;v++){let k=i[v];if(k.type!==lt||Math.abs(k.x)<34||Math.abs(k.x)>=68||k.z>-1360||k.z<=-2147)continue;let A=k.x-Math.sign(k.x)*34,T=k.z+2.7;if(p.has(b(A,T))||T<r.z+600)continue;let E=s.ground(A,T);if(E<s.water+1.2||E>Math.min(r.y+145,e.trees)||Math.abs(s.ground(A+4,T)-E)+Math.abs(s.ground(A,T+4)-E)>5.15)continue;let j=.63+o()*.49;a(lt,A,E-k.h*j*.11,T,k.w*j,k.h*j,k.d*j,k.tile)}m&&A1(s,i,c,a,wt);let _=Ut(s);return{features:i.filter(v=>{for(let k of _)if(Math.abs(v.z-k.z)<k.depth*.5+v.d+4&&Math.abs(v.x-k.x)<k.half+v.w+5)return!1;return!0}),paths:c}}var ut=2048,Rt=3072,Wt=-2048,jt=256;function O1(s,t,n,e){let o=new Uint8Array(ut*Rt*4),i=bt(1997+s.theme),c=s.lz;if(![1,4,7].includes(s.theme)){let x=Math.round((jt-c.z)/2),m=(i()-.5)*1.12;for(let y=0;y<21;y++){let M=x-265+y*53,p=360;for(;p<1720;){let b=22+(80*i()|0),d=55+(200*i()|0);if(i()>.23)for(let g=M;g<M+51;g++){let z=p+Math.round(m*(g-x));for(let I=z;I<z+b-2;I++)I>0&&I<ut&&g>0&&g<Rt&&(o[(g*ut+I)*4+2]=d-((I&3)===1?19:0))}p+=b}}}function h(x,m,y,M,p){let b=(x-Wt)*.5,d=(jt-m)*.5,g=Math.max(0,Math.ceil(b-y)),z=Math.min(ut-1,b+y|0),I=Math.max(0,Math.ceil(d-y)),L=Math.min(Rt-1,d+y|0),_=1/(y*y);for(let v=I;v<=L;v++){let k=(v-d)*(v-d);for(let A=g;A<=z;A++){let T=(v*ut+A)*4+M,E=1-((A-b)*(A-b)+k)*_;E>0&&(o[T]=Math.max(o[T],Math.min(1,2.5*E)*p))}}}function f(x,m,y,M,p){let b=Math.ceil(Math.hypot(y-x,M-m)/1.42);for(let d=0;d<b;d++){let g=d/b;h(x+g*(y-x),m+g*(M-m),p*.34,1,236)}}for(let x of n)f(...x);for(let x=-1;x<=1;x+=2){let m,y;for(let M=c.z+990;M>c.z-2560;M-=10){let p=c.x+x*(283+97*Math.cos(.0048*M+x)+43*Math.sin(M*.007)+18*Math.sin(M*.012+x)),b=s.ground(p,M);if(b<s.water+2||b>c.y+115){m=null;continue}m!=null&&f(m,y,p,M,x===1?7.1:5.6),m=p,y=M}}let[a,l,u]=e.sun;for(let x of t){let m=x.type===lt,y=x.type===wt,M=x.h/l,p=Math.max(1,m?x.w*.58:y?Math.max(x.w,x.d)*.65:x.w*.51),b=m?5:y?Math.max(4,Math.ceil(M/p*.7)):3;for(let d=0;d<b;d++){let g=d/b,z=p*(m&&x.tile<4?1.17-.63*g:1);h(x.x-a*g*M,x.z-u*g*M,z,0,y?219:183)}m&&h(x.x,x.z,1.3+p*2.19,3,137),y&&h(x.x,x.z,p+.6,1,156)}return o}function R1(s,t){let n=new Int16Array(13312),e=0;for(let o of s){if(o.step!==4||-o.z<384)continue;let i=(o.x-o.rx- -512)/16,c=(-o.z-o.rx-384)/16;if(i<0||c<0||i+8>64||c+8>104)return null;for(let r=0;r<8;r++)for(let h=0;h<8;h++){let f=(c+r)*64+i+h,a=1/0,l=-1/0,u=3*(o.offset+4*(33*r+h))+1;for(let x=0;x<=4;x++,u+=99)for(let m=0;m<=4;m++){let y=t[u+3*m];a=Math.min(a,y),l=Math.max(l,y)}n[f]=Math.floor(a),n[f+6656]=Math.ceil(l),e++}}return e===6656?n:null}function X0(s,t,n,e,o,i){let c=Math.floor((t-o)/16),r=Math.floor((t+o)/16),h=Math.floor((n-o)/16),f=Math.floor((n+o)/16);if(c<0||r>=64||h<0||f>=104)return!1;if(i){for(let a=h;a<=f;a++)for(let l=a*64+c;l<=a*64+r;l++)if(s[l]<e)return!1}else for(let a=h;a<=f;a++)for(let l=6656+a*64+c;l<=6656+a*64+r;l++)if(s[l]>e)return!1;return!0}function U1(s,t,n,e,o,i,c,r,h=.5){let f=t.x- -512,a=-t.z-384,l=t.y;for(let u=h;u>=.0625;u*=.5){if(!X0(s,f+n*u,a+e*u,l+o*u+r,i*u+r,!0))continue;if(X0(s,f+n/32,a+e/32,l+c/32-r,i/32+r,!1))return!0;let x=u*.5;if(X0(s,f+n*x,a+e*x,l+c*x-r,i*x+r,!1))return!0}return!1}function W1(s,t,n,e,o,i,c){if(!s||e.d<64||e.d>2080)return s;let r=Math.abs(o)+e.rx,h=Math.abs(i)+e.ry,f=Math.abs(c)+e.rx;if(r*r+h*h+f*f>2730*2730)return s;if(U1(t,n,o,-c,i+e.ry,e.rx,i-e.ry,10))return 0;if(e.key===4)return s;let a=e.rx*.25;for(let l=s;l;l&=l-1){let u=31-Math.clz32(l&-l),x=o+((u&3)*2-3)*a,m=-c+((u>>2)*2-3)*a;U1(t,n,x,m,i+e.boxes[u*2+1],a,i+e.boxes[u*2],e.mask&1<<u?10:6)&&(s^=1<<u)}return s}var Q0=[];for(let s=1;s<=16;s*=2){let e=function(o,i){let c=n(o,i),r=c+s,h=c+s*st,f=h+s;if(s===1||o&&i&&o+s!==rt&&i+s!==rt){t.push(c,r,h,h,r,f);return}let a=n(o+(s>>1),i+(s>>1));function l(u,x,m,y){if(!y){t.push(u,x,a);return}for(let M=0;M<s;M++,u+=m)t.push(u,u+m,a)}l(c,r,1,i===0),l(r,f,st,o+s===rt),l(f,h,-1,i+s===rt),l(h,c,-st,o===0)},t=[],n=(o,i)=>i*st+o;for(let o=0;o<rt;o+=s)for(let i=0;i<rt;i+=s)e(i,o);Q0.push(Uint16Array.from(t))}function Pn(s,t){let n=[...s.leaves].sort((e,o)=>o.step-e.step);for(let e of n){let o=e.step,i=e.size*.5;for(let c=0;c<4;c++){let r=c===0?-1:c===1?1:0,h=c===2?-1:c===3?1:0,f=s.tile(e.x+i+r*(i+.001),e.z+i+h*(i+.001));if(f.step<=o)continue;let a=c===1?rt:0,l=c===3?rt:0,u=r?st:1,x=(e.offset+a+l*st)*4,m=(e.x+a*o-f.x)/f.step,y=(e.z+l*o-f.z)/f.step,M=r?y:m,p=f.offset+(r?m:y*st);for(let b=0;b<=rt;b++,M+=o/f.step,x+=4*u){let d=Math.floor(M),g=M-d,z=4*(p+d*u),I=4*(p+Math.ceil(M)*u);for(let L=0;L<4;L++)t[x+L]=Math.round((1-g)*t[z+L]+g*t[I+L])}}}}function I0(s,t){let{leaves:n,dem:e}=s,o=new Float32Array(z0*3),i=new Int8Array(z0*4),c=[];for(let r of n){let h=-1e9,f=1e9,a=r.step;for(let u=0;u<=rt;u++)for(let x=0;x<=rt;x++){let m=r.offset+u*st+x,y=r.x+a*x,M=r.z+a*u,p=e[m];o[m*3]=y,o[m*3+1]=p,o[m*3+2]=-M,h=Math.max(h,p),f=Math.min(f,p);let b=x?e[m-1]:s.ground(y-a,-M),d=x<rt?e[m+1]:s.ground(y+a,-M),g=u?e[m-st]:s.ground(y,a-M),z=u<rt?e[m+st]:s.ground(y,-M-a),I=b-d,L=z-g,_=127/Math.sqrt(I*I+L*L+4*a*a);i[m*4]=Math.round(I*_),i[m*4+1]=Math.round(a*2*_),i[m*4+2]=Math.round(L*_),i[m*4+3]=Math.round(((t[m]>>3)/31*.75+.25)*(1-(t[m]&7)*.062)*127)}let l=r.size*.5;c.push({offset:r.offset,x:r.x+l,y:(h+f)*.5,z:-r.z-l,rx:l,ry:(h-f)*.5,rz:l,step:a})}return Pn(s,i),{xyz:o,attrs:i,patches:c}}function Y0(s,t,n,e,o,i=12){let c=n*t.fx+e*t.fy+o*t.fz,r=n*t.rx+e*t.ry+o*t.rz,h=n*t.ux+e*t.uy+o*t.uz,f=Math.abs,a=t.hw,l=t.hh,u=s.rx,x=s.ry,m=s.rz;return c+f(t.fx)*u+f(t.fy)*x+f(t.fz)*m>=-i&&r+c*a+f(t.rx+a*t.fx)*u+f(t.ry+a*t.fy)*x+f(t.rz+a*t.fz)*m>=-i&&-r+c*a+f(t.rx-a*t.fx)*u+f(t.ry-a*t.fy)*x+f(t.rz-a*t.fz)*m>=-i&&h+c*l+f(t.ux+l*t.fx)*u+f(t.uy+l*t.fy)*x+f(t.uz+l*t.fz)*m>=-i&&-h+c*l+f(t.ux-l*t.fx)*u+f(t.uy-l*t.fy)*x+f(t.uz-l*t.fz)*m>=-i}function v0(s,t,n,e){let o=Math.max(0,Math.abs(t)-s.rx),i=Math.max(0,Math.abs(n)-s.ry),c=Math.max(0,Math.abs(e)-s.rz);return Math.sqrt(o*o+i*i+c*c)}var J0=Q0.map((s,t)=>{let n=t===4?1:4,e=Array.from({length:n*n},()=>[]),o=rt/n;for(let r=0;r<s.length;r+=3){let h=s[r],f=s[r+1],a=s[r+2],l=Math.min(h%st,f%st,a%st),u=Math.floor(Math.min(h,f,a)/st),x=Math.floor(u/o)*n+Math.floor(l/o);e[x].push(h,f,a)}let i=new Uint16Array(s.length),c=[0];for(let r of e)i.set(r,c[c.length-1]),c.push(c[c.length-1]+r.length);return{layout:i,offsets:c}});function jn(s,t){let n=new Float32Array(32);for(let e=0;e<4;e++)for(let o=0;o<4;o++){let i=1/0,c=-1/0,r=s.offset+8*(o+e*st);for(let f=0;f<=8;f++,r+=st)for(let a=0;a<=8;a++){let l=t[3*(r+a)+1];i=Math.min(i,l),c=Math.max(c,l)}let h=(o+e*4)*2;n[h]=i-s.y,n[h+1]=c-s.y}return n}function Cn(s,t){let{fx:n,fy:e,fz:o,rx:i,ry:c,rz:r,ux:h,uy:f,uz:a}=t,l=t.hw+.034*(1+t.hw*t.hw)+.036*t.hh+.018,u=t.hh+.034*(1+t.hh*t.hh)+.036*t.hw+.018;r0(s,0,n,e,o),r0(s,5,l*n+i,l*e+c,l*o+r),r0(s,10,l*n-i,l*e-c,l*o-r),r0(s,15,u*n+h,u*e+f,u*o+a),r0(s,20,u*n-h,u*e-f,u*o-a)}function r0(s,t,n,e,o){s[t]=n,s[t+1]=e,s[t+2]=o,s[t+3]=Math.abs(n)+Math.abs(o),s[t+4]=Math.abs(e),s[25+t/5]=5.5*Math.sqrt(n*n+e*e+o*o)+.25}function Hn(s,t,n,e,o,i,c){let r=0;for(let h=0;h<25;h+=5){let f=t*s[h]+n*s[h+1]+e*s[h+2]+c,a=o*s[h+3]+i*s[h+4];if(f<-a)return-1;f<a&&(r|=1<<h/5)}return r}function Fn(s,t,n,e,o,i){let c=65535,r=n.rx*.25,h=n.boxes;for(let f=0;s;f++,s>>=1)if(s&1){let a=f*5,l=e*t[a]+o*t[a+1]+i*t[a+2]+r*t[a+3]+t[f+25],u=r*t[a],x=-r*t[a+2],m=t[a+1],y=l-3*(u+x);for(let M=0;M<16;M+=4,y+=2*x){let p=M*2+(m>0?1:0),b=0;y+h[p]*m<0&&(b=1),y+2*u+h[p+2]*m<0&&(b|=2),y+4*u+h[p+4]*m<0&&(b|=4),y+6*u+h[p+6]*m<0&&(b|=8),c&=~(b<<M)}}return c}function _n(s){if(s.cache===s.key)return;let{layout:t,offsets:n}=J0[s.key],e=s.ids=new Uint32Array(t.length);for(let o=0;o<t.length;o++)e[o]=t[o]+s.offset;if(s.cache=s.key,s.parts=n.length>2?new Array(16):null,s.parts)for(let o=0;o<16;o++)s.parts[o]=e.subarray(n[o],n[o+1])}function On(s,t){for(let n=0;n<25;n+=5){let e=s[n],o=s[n+1],i=s[n+2],c=e*t.fx+o*t.fy+i*t.fz,r=e*t.rx+o*t.ry+i*t.rz,h=e*t.ux+o*t.uy+i*t.uz;if(c<=t.hw*Math.abs(r)+t.hh*Math.abs(h))return!1}return!0}var D1=[0,89,195,392,737],Un=(s,t)=>s.d-t.d,k0=class{constructor(t,n=null,{orderOnly:e=!1,occlusion:o=!1}={}){this.patches=t,this.order=[],this.used=0,this.keys=new Int8Array(t.length).fill(-1),this.indices=e?null:new Uint32Array(3*352*1024),this.planes=new Float64Array(30),this.crop=!!n,n&&(this.patches=t.map(i=>({offset:i.offset,x:i.x,y:i.y,z:i.z,rx:i.rx,ry:i.ry,rz:i.rz,step:i.step,v:i.v,boxes:jn(i,n),cache:-1,ids:null,parts:null,d:0,key:-1,mask:0,next:0}))),this.ridge=n&&o&&!e?R1(this.patches,n):null}refresh(t){let n=!1,{keys:e,patches:o,order:i,indices:c,planes:r}=this;if(this.cx!==void 0){let l=(t.x-this.cx)**2+(t.y-this.cy)**2+(t.z-this.cz)**2,u=t.fx*this.fx+t.fy*this.fy+t.fz*this.fz,x=t.ux*this.ux+t.uy*this.uy+t.uz*this.uz;if(l<28&&u>.9997&&x>.9997&&t.hw<=this.hw+.01&&t.hh<=this.hh+.01&&t.hw>=this.hw-.06&&t.hh>=this.hh-.06&&On(r,t))return!1}this.cx=t.x,this.cy=t.y,this.cz=t.z,this.fx=t.fx,this.fy=t.fy,this.fz=t.fz,this.ux=t.ux,this.uy=t.uy,this.uz=t.uz,this.hw=t.hw,this.hh=t.hh,Cn(r,t);let h=t.z<=-240&&t.z>=-1700?this.ridge:null,f=0;for(let l=0;l<o.length;l++){let u=o[l],x=u.x-t.x,m=u.y-t.y,y=u.z-t.z,M=v0(u,x,m,y),p=-1,b=M<6665?Hn(r,x,m,y,u.rx,u.ry,17):-1;if(b>=0){let d=M/u.step;if(p=d<82?0:d<177?1:d<356?2:d<670?3:4,M>1200&&(p=Math.max(p,M>3700?3:M>2150?2:1)),e[l]>=0&&p===e[l]+1&&d<D1[p]&&M<1340&&(p=e[l]),u.key=p,u.d=M,i[f++]=u,this.crop){let g=b&&p!==4?Fn(b,r,u,x,m,y):65535;h&&(g=W1(g,h,t,u,x,m,y)),g&~u.mask&&(n=!0),u.next=g}}p<0&&u.cache>=0&&u.cache<4&&M>u.step*D1[u.cache+1]+32&&(u.ids=null,u.parts=null,u.cache=-1),e[l]!==p&&(e[l]=p,n=!0)}if(i.length=f,!n)return!1;if(i.sort(Un),!c){if(this.crop)for(let l of i)l.mask=l.next;return!0}let a=0;for(let l of i)if(this.crop){if(!l.next){l.mask=0;continue}if(l.mask=l.next,_n(l),l.mask===65535)c.set(l.ids,a),a+=l.ids.length;else for(let u=l.mask;u;u&=u-1){let x=l.parts[31-Math.clz32(u&-u)];c.set(x,a),a+=x.length}}else{let u=Q0[l.key];if(a+u.length>c.length)throw Error("Terrain index capacity exceeded");for(let x=0;x<u.length;x++)c[a++]=l.offset+u[x]}return this.used=a,!0}};var Rn=[[[-49,24,42,95,-.22,18,.35,.74],[100,64,83,165,.23,45,.39,.66],[-164,237,129,371,-.34,176,.35,.66],[289,344,204,385,.07,112,.23,.45],[142,602,92,270,-.34,389,.34,.52],[-224,869,165,560,.11,326,.42,.48],[280,1088,239,574,.24,561,.35,.38],[-152,1328,131,344,-.31,625,.26,.44],[305,1502,327,506,.36,696,.43,.58],[-537,1360,395,788,-.4,454,.36,.42],[-803,420,384,928,-.4,-79,.31,.25],[438,295,203,535,-.19,-87,.61,.19],[-666,995,168,421,.37,90,.76,.2],[242,1219,192,593,.58,577,.412,.34],[892,558,468,999,.48,35,.31,.3],[-1453,2030,696,1510,-.64,224,.39,.26],[1328,1030,753,1127,.34,-134,.61,.22]],[[62,31,59,99,.18,9,.11,.86],[-53,1,32,50,-.38,-3,.13,.84],[-134,215,90,193,-.18,109,.16,.82],[247,284,154,300,.55,191,.18,.8],[-377,538,281,410,-.51,233,.09,.76],[127,649,62,235,-.36,383,.11,.8],[444,778,203,426,.51,211,.15,.69],[-158,949,82,355,.28,466,.23,.74],[237,1072,159,240,.24,475,.22,.81],[99,1390,47,184,-.32,639,.29,.69],[-292,1526,231,663,-.27,562,.25,.7],[590,1617,501,506,.06,595,.25,.67],[786,806,323,476,.58,92,.24,.75],[-1120,884,709,1202,.23,33,.11,.73],[1301,2741,395,770,-.22,408,.08,.76],[-723,3079,280,479,.77,519,.04,.68]],[[-54,35,43,103,-.12,2,.35,.76],[68,9,48,65,.25,37,.34,.68],[-236,242,176,560,-.07,14,.48,.59],[168,345,120,369,.3,234,.38,.55],[-154,675,106,322,.17,387,.25,.61],[679,883,212,411,.48,562,.49,.51],[-341,978,209,540,-.27,322,.34,.43],[176,1196,107,293,-.19,548,.47,.58],[-144,1377,117,357,.48,642,.29,.56],[-573,1556,418,920,.25,446,.5,.57],[-852,2316,455,386,.26,833,.45,.53],[-1062,865,553,1534,-.42,29,.27,.44],[971,2027,302,341,.43,958,.17,.28],[1529,2390,346,762,.24,1106,.04,.31],[2088,1231,852,1788,.54,-70,.24,.27]],[[47,20,41,94,.1,-2,.33,.72],[-65,21,44,91,-.31,27,.53,.74],[-152,327,102,410,-.15,105,.39,.38],[242,296,165,493,.12,108,.23,.34],[127,565,87,175,-.36,357,.4,.54],[-213,731,143,314,.29,348,.35,.53],[247,917,149,415,-.29,342,.27,.51],[-113,1131,58,183,-.34,507,.27,.61],[-431,1211,101,235,.6,589,.43,.51],[244,1487,174,465,.44,571,.25,.52],[481,1598,243,612,-.21,762,.48,.36],[865,1903,414,709,.59,699,.61,.27],[-894,202,611,1075,-.29,-42,.4,.33],[1077,864,789,1176,.19,-67,.31,.33],[-1398,1665,344,527,-.26,746,.28,.31]],[[-47,27,39,118,-.13,4,.63,.73],[108,47,81,175,.35,-36,.43,.67],[-200,278,153,416,-.3,47,.47,.52],[229,352,127,404,-.13,178,.29,.46],[-111,597,55,304,.21,337,.37,.58],[451,661,234,639,.48,75,.46,.36],[-268,856,178,464,-.24,240,.54,.43],[199,1016,151,491,-.2,478,.41,.52],[-187,1330,144,428,.39,549,.34,.49],[187,1527,110,435,-.34,681,.45,.46],[-456,1454,262,671,-.4,509,.49,.34],[486,1703,364,719,.63,716,.44,.44],[-802,786,460,1443,.28,-177,.23,.22],[916,942,378,1598,.19,-294,.47,.25],[-1371,2076,702,1525,-.58,-106,.36,.22],[1514,2366,469,1481,.38,219,.25,.2]],[[64,38,49,149,.22,19,.47,.76],[-42,6,29,64,-.21,21,.21,.8],[-196,337,148,417,-.42,214,.38,.72],[152,329,76,345,.12,99,.47,.61],[369,612,298,662,.48,186,.37,.62],[-164,682,128,319,-.36,419,.38,.73],[137,890,84,271,-.31,428,.46,.67],[-318,793,141,320,.45,468,.4,.52],[264,1307,215,601,.07,487,.54,.59],[-224,1214,71,214,.23,559,.38,.72],[587,1669,410,591,.33,577,.38,.55],[913,594,598,1230,.28,19,.39,.5],[-668,1339,133,184,-.77,776,.17,.72],[-913,1854,124,137,.58,992,.05,.69],[-623,2373,121,293,.53,1082,.11,.62],[-361,1600,115,186,.11,991,.17,.71],[-576,1545,83,157,.45,939,.18,.64],[-477,1436,68,85,-.11,1075,.15,.54],[-1372,3108,543,210,.21,1002,.18,.61]],[[56,24,49,98,.23,16,.51,.67],[-67,31,47,120,-.25,-2,.46,.72],[194,296,137,366,-.07,123,.32,.53],[-257,357,176,520,-.35,51,.32,.4],[-115,586,54,261,.29,369,.48,.65],[255,712,182,281,-.14,327,.44,.49],[-390,962,290,343,.4,388,.45,.41],[152,1049,88,348,.29,488,.46,.55],[-126,1272,77,369,-.31,552,.27,.49],[283,1448,225,492,-.45,616,.18,.53],[-522,1588,337,602,-.46,588,.39,.37],[864,785,467,933,.47,11,.25,.24],[-967,744,550,1215,-.45,46,.28,.25],[1257,1616,603,925,.21,501,.32,.31],[-1050,2427,505,901,.18,572,.29,.32]],[[-57,34,43,133,-.29,-3,.47,.78],[48,14,36,82,.29,15,.54,.71],[183,265,136,376,.29,136,.49,.62],[-184,361,96,401,.14,83,.42,.54],[136,602,79,359,-.24,359,.39,.68],[-309,758,239,555,-.1,304,.42,.63],[354,961,261,435,.21,361,.47,.6],[-140,1018,84,249,.26,481,.31,.71],[132,1309,87,426,-.3,573,.4,.56],[-253,1539,189,568,.35,596,.45,.58],[347,1662,235,421,.22,675,.29,.53],[-727,1274,442,1154,-.36,181,.42,.49],[1021,1124,551,1303,.36,-12,.31,.41],[-1251,437,754,1123,.62,-151,.37,.32],[1271,2464,504,533,-.24,797,.39,.58],[1952,3106,476,363,.48,913,.2,.42]]],Wn=[[[-22,56,21,66,.06,30,.56,.23],[-46,122,42,102,-.19,90,.43,.32],[42,212,45,105,-.09,137,.46,.19],[57,297,45,97,.14,155,.49,.28],[-32,338,36,99,.13,208,.28,.22]],[[26,39,22,49,-.04,25,.43,.24],[52,124,53,114,.27,89,.44,.21],[-74,303,67,180,.04,167,.33,.24]],[[-55,116,52,134,.05,91,.41,.25],[89,195,74,125,.04,109,.48,.38]],[[-34,77,33,83,.08,34,.5,.17],[69,214,57,153,-.06,101,.36,.24],[-102,336,82,162,.04,202,.29,.27]],[[34,101,37,78,.09,40,.76,.21],[65,167,52,88,.3,71,.43,.31],[-48,265,44,150,-.07,164,.36,.18]],[],[[-27,91,26,92,-.04,62,.64,.22],[60,173,55,135,.04,101,.39,.41],[-65,310,62,174,-.12,136,.32,.23]],[[56,120,50,119,.15,52,.48,.36],[-89,216,71,130,-.06,129,.42,.31],[79,308,76,128,-.07,149,.35,.22]]];function Dn(s,t,n,e,o,i,c){let r=1.37*$(.053*n+.011*t,o)+.61*$(.221*n,o+.009*t);for(let h of Wn[s]){let f=n-h[1],a=f/h[3];if(Math.abs(a)>1.02)continue;let l=(t-h[0]-f*h[4]+r)/h[2],u=Math.max(Math.abs(l+a*.22),Math.abs(a-l*.16)*1.11,Math.sqrt(.92*l*l+a*a));if(u>=1)continue;let x=.68-.07*Math.abs(a)+.065*i,m=w((u-x)/(1-x)),y=-h[5]-f*h[6]-Math.abs(l)*h[2]*h[7]-h[2]*(.265*u*u+.57*m)+i*4.8+c*1.65+1.17*r,M=J(y,e,m);M>e&&(e=Jt(e,M,1.6*(1-m)+.001))}return e}var Nn=[[[-195,1644,325,287,.44,779,.31,.68],[11,1679,112,304,-.16,817,.37,.54],[86,1802,413,460,-.32,913,.4,.59],[68,2015,342,258,-.43,988,.46,.42],[-304,1726,167,328,.58,364,.18,.39],[-206,1693,124,310,.02,410,.62,.46],[-170,1578,116,211,.18,584,.53,.57],[-148,1848,103,180,-.37,685,.55,.36],[-27,1655,47,219,.05,662,.42,.42],[-33,1730,44,178,-.1,731,.06,.61],[97,1589,94,258,-.22,766,.53,.65],[331,1889,246,448,-.37,498,.23,.32],[235,1845,136,296,.21,654,.71,.35],[183,2005,74,174,-.14,731,.32,.33],[65,1969,65,227,-.09,721,.53,.41],[57,2040,53,175,-.01,841,.15,.45],[-18,2082,143,185,.31,933,.25,.71],[-152,2048,162,238,.39,784,.14,.48]],[[165,1693,377,264,-.68,923,.13,.81],[-42,1872,319,214,-.11,975,.09,.73],[294,1660,218,248,-.34,523,.1,.85],[148,1613,76,203,-.11,566,.05,.79],[164,1813,113,155,.28,714,.18,.77],[25,1624,28,201,-.06,638,.13,.81],[26,1725,36,118,.1,722,.23,.78],[-80,1617,110,206,-.18,771,.26,.79],[-184,1791,131,249,.18,678,.1,.73],[-192,1890,97,153,-.41,588,.15,.81],[-39,1882,115,137,.21,869,.19,.86],[-46,1901,22,124,.1,832,.27,.78],[174,1906,181,192,.45,822,.22,.71],[331,1954,125,146,-.43,633,.11,.74]],[[-182,1764,509,333,-.52,877,.49,.65],[-331,1839,262,460,-.12,404,.54,.33],[-282,1678,266,367,-.49,624,.63,.47],[-123,1738,119,251,.24,684,.56,.54],[21,1656,156,251,-.31,765,.37,.76],[164,1776,137,181,.37,934,.32,.59],[79,1942,162,298,-.12,955,.28,.62],[64,1923,39,217,-.04,715,.26,.53],[67,1997,52,186,.03,817,.62,.43],[191,1904,83,198,-.38,846,.41,.35],[-241,2268,467,426,.47,1024,.33,.46],[-208,2237,204,275,.5,719,.29,.47],[-117,2281,121,175,-.12,839,.63,.43],[-2,2234,31,171,.01,884,.28,.48],[7,2237,157,161,-.41,978,.21,.65],[143,2298,133,193,-.24,1023,.34,.52],[336,2160,114,161,-.14,970,.25,.61]],[[-226,1603,512,342,.39,838,.38,.71],[-296,1520,225,272,-.23,542,.51,.56],[-198,1635,112,273,.29,655,.64,.59],[147,1611,295,260,.42,848,.48,.61],[35,1552,55,180,.08,679,.84,.65],[43,1620,61,153,.19,716,.38,.67],[224,1638,175,248,.31,583,.74,.52],[-152,1771,235,191,-.62,854,.31,.58],[-18,1778,145,159,.4,839,.34,.69],[-75,1723,101,163,.23,820,.27,.68],[-53,1762,52,143,.07,786,.33,.7],[106,1737,89,199,.31,824,.39,.57]],[[78,1874,438,433,-.2,913,.43,.65],[-196,2127,601,541,.52,1055,.44,.61],[183,2352,584,423,-.48,1106,.43,.71],[-457,1980,264,476,.59,284,.63,.28],[-286,1755,158,345,-.17,507,.46,.31],[-159,1913,104,371,.14,486,.25,.26],[-117,2032,86,308,.06,680,.58,.45],[52,1846,58,269,-.08,683,.94,.26],[71,1739,47,193,-.09,817,.57,.34],[51,1928,48,173,.15,808,.27,.49],[447,1981,328,419,-.72,285,.47,.29],[239,1972,156,360,.13,627,.61,.38],[196,2020,131,276,-.25,759,.49,.33],[-26,2149,41,205,.05,855,.73,.37],[-216,2323,194,292,-.59,714,.16,.31],[-124,2443,121,313,.18,841,.35,.41],[57,2282,163,165,.36,1036,.48,.63],[126,2307,106,278,-.12,992,.53,.29],[167,2503,264,253,-.43,1063,.49,.61],[48,2438,55,199,-.04,1004,.53,.52],[46,2337,66,128,-.09,979,.48,.59],[168,2611,185,245,.63,1078,.16,.39]],[[77,1620,330,301,-.31,853,.54,.75],[287,1777,216,297,-.24,593,.41,.57],[171,1589,92,200,-.15,712,.22,.62],[20,1666,159,202,-.49,771,.31,.71],[-109,1670,81,128,-.42,810,.26,.64],[-74,1602,57,95,-.31,645,.12,.79],[-218,1725,93,136,-.13,804,.14,.71],[43,1790,92,181,.25,911,.47,.59],[39,1821,62,127,.18,728,.21,.72],[20,1827,41,94,-.05,702,.16,.7],[177,2072,357,272,.71,963,.33,.67],[184,2186,111,230,.05,799,.41,.65],[-137,2159,195,231,-.49,1067,.22,.6],[-70,2135,38,157,.06,826,.24,.64],[-143,2103,59,154,-.38,927,.07,.73],[-245,2013,88,131,-.41,835,.14,.64],[-278,2211,103,116,.72,992,.28,.73]],[[57,1573,391,249,-.52,806,.25,.69],[108,1830,452,263,.69,912,.42,.71],[-72,1953,359,201,-.61,970,.34,.63],[244,1603,171,232,-.32,661,.64,.62],[-214,1618,144,186,.45,631,.37,.67],[-118,1590,42,112,.08,646,.42,.7],[31,1574,142,171,.69,774,.42,.82],[92,1623,117,145,-.52,817,.63,.65],[-72,1776,151,196,-.42,860,.21,.71],[-25,1753,50,185,-.02,784,.52,.67],[-28,1809,41,121,.09,766,.48,.65],[-107,1798,149,188,.24,843,.54,.76],[7,1552,122,141,.11,767,.46,.67],[225,1811,156,226,.33,639,.42,.68],[121,1905,121,173,-.47,871,.44,.66],[23,1941,132,123,.35,903,.37,.72],[41,1949,21,122,-.03,862,.42,.62],[50,1909,87,152,-.18,901,.33,.72],[-184,1917,146,211,.34,729,.53,.6]],[[-178,1794,509,316,-.93,928,.44,.81],[159,1978,629,299,-.72,957,.38,.77],[-116,2210,514,282,-1.21,1043,.45,.78],[-82,2406,566,262,.87,1189,.43,.68],[198,1800,214,259,-.38,774,.49,.74],[119,1713,71,124,-.42,668,.56,.74],[-16,1703,157,201,-.86,801,.5,.75],[-65,1841,43,133,-.02,756,.56,.68],[-64,1806,27,114,-.03,713,.44,.71],[-322,1851,156,289,-.67,603,.36,.66],[156,1984,94,257,.14,655,.39,.68],[95,1993,51,217,-.12,769,.61,.54],[15,2067,46,130,-.07,868,.45,.63],[13,2121,30,169,.03,866,.4,.63],[-170,2082,117,252,-.32,815,.33,.69],[-254,2251,171,243,.15,676,.41,.67],[-32,2266,176,113,-.23,1016,.26,.77],[-52,2303,22,128,.01,962,.22,.68],[-148,2382,99,178,.26,899,.46,.65],[135,2468,116,212,-.19,981,.16,.6],[-73,2493,209,167,.47,1094,.14,.76]]];function Bn(s,t,n,e,o,i,c,r,h){let f=t*.016+n*.006+o,a=n*.019-t*.004-o,l=Math.abs(A0(f,a)+.14),u=Math.abs(A0(2.67*f-a,1.93*a+.51*f)-.12),x=6.8*c-4.4*l+1.5*r,m=10*i+5.5*u+1.65*h,y=s===4?.85:s===0?.38:s===6?.3:.1,M=N1(Nn[s],t+x,n+m,e,y),p=w((M-e)/27),b=s===4||s===7,d=6.8*at(l/.19)+3.7*at(u/.17),g=5*r+1.9*h+7.5*i+3.1-d;return M+=p*(b?.66:1)*g,s===1&&(M+=p*(4.8*Math.sin(.103*M+.0011*t)+2.6*Math.sin(.244*M-.0011*n))),M}var Gn=[[31,346,847,1460,1,1.08],[26,458,972,1330,-1,.57],[38,536,775,1610,1,.93],[34,394,960,1445,-1,.64],[30,487,1130,1760,1,1.33],[23,480,809,1310,-1,.38],[34,325,1045,1405,-1,.75],[26,487,835,1625,1,.89]],xt;function Vn(){xt=new Float32Array(65536);for(let s=0,t=2047237946;s<xt.length;s++)t^=t<<13,t^=t>>>17,t^=t<<5,xt[s]=t/2147483648}function $(s,t){let n=Math.floor(s),e=Math.floor(t),o=n+(e<<8)&65535,i=s-n,c=t-e,r=i*i*(3-2*i),h=c*c*(3-2*c),f=xt[o],a=xt[o+256&65535],l=f+r*(xt[o+1&65535]-f),u=a+r*(xt[o+257&65535]-a);return l+h*(u-l)}function A0(s,t){let n=Math.floor(s),e=Math.floor(t),o=n+(e<<8)&65535,i=xt[o],c=xt[o+1&65535],r=xt[o+256&65535],h=xt[o+257&65535],f=s-n,a=t-e;return f+a<=1?i+f*(c-i)+a*(r-i):h+(1-f)*(r-h)+(1-a)*(c-h)}function at(s){let t=K(1-s*s);return t*t}function Jt(s,t,n){let e=Math.max(0,n-Math.abs(s-t));return Math.max(s,t)+.25*e*e/n}function N1(s,t,n,e,o){let i=e;for(let c=0;c<s.length;c++){let r=s[c],h=n-r[1];if(Math.abs(h)>r[3])continue;let f=t-r[0]-h*r[4];if(Math.abs(f)>r[2])continue;let a=f*f/(r[2]*r[2])+h*h/(r[3]*r[3]);if(a>=1)continue;let l=r[7],u=f/r[2],x=h/r[3],m=(c%3-1)*.16,y=Math.abs(u+.45*x),M=Math.abs((.84+m)*x-(.54-m)*u),p=Math.abs(x-(.15+m)*u),b=Math.max(Math.sqrt(a),y,M*1.18,p*1.1);if(b>=1)continue;let d=Math.abs(f)/r[2]*.6+Math.abs(h)/r[3]*.4,g=Math.min(r[2],r[3]),z=-r[5]-h*r[6]-(b*.28+a*.72+o*d)*g*(1.17-l),I=w((z-e-1.2*g)/(3.4*g)),L=l*(1-.38*I),_=1-w((b-L)/(1-L)),v=z-g*(1-_)*(l>.55?1.6:1.15),k=J(e,v,_);k>e&&(i=Jt(i,k,Math.min(12,g*.06)*_+.001))}return i}function Zn(s,t,n,e,o,i,c){let r=s===2,h=s===5,f=r||h,a=h?-t:r?t:t*o,l=197*$(n*.0011,s*13+3)+39*$(n*.004,s*16+87),u=220*at((n-e-470)/624),x=at((n-1120)/1170),m=h?584-373*x:r?667-386*x:720,y=a-m-l+(f?u:0),M=254+110*$(t*.001+n*.0014,17+s),p=f?w((y+181)/(h?202:326)):at(y/M),b=310*$(t*9e-4+1,n*53e-5-s)+119*$(t*.0018,n*.0019+s),d=Math.abs(t+b)-701,g=w((n-e+864)/2150),I=Math.abs(t+.68*b+238*o)-609-g*(973+.42*Math.max(0,n-3890)),L=J(d,I,g),_=y+(a-m-y)*w((n-e)/1286),v=h?1-w((_-236)/856):r?1-w((_+521)/394)*w((1540-_)/854):1,k=Math.max(L/1560,-n/965);s===3&&(k*=.32+.68*w((e+875-n)/1800));let A=i*w(k)*v*(1-.57*g-.21*w((n-5250)/2320)),T=t*72e-5+$(t*94e-5+2,n*.00113+s)*.33+3.74*s,E=n*57e-5+$(n*.00132-3,t*.00106)*.24,j=$(T,E),O=1-Math.abs($(T*.65+E*1.97,E*.93-T*1.67)),D=1-Math.abs($(E*4.61+T*1.12,T*3.23-E*2.16)),Z=1-Math.abs($(T*6.12+E*5.48,E*7.91-T*6.28)),X=A*(1260-715*j+O*(438+341*D+101*Z)+36*c),U=c*12.5+7.1*$(t*.0021,n*.002+s),Y=1-w((n-e-93)/2875),et=(8.7*c+21*$(.0016*n,s-t*.0013))*w((n-e+320)/1031),q=w((Math.abs(t)-1090)/1120)*g,it=O*(D+.4)*q*(f?105:272)*v,mt=p*(f?152:117),Mt=(f?92:22)*w((n-e-457+b)/(2039+s*113));return X+U*Y+et+it-mt-Mt}function B1(s,t,n){xt||Vn();let e=s.theme,o=Gn[e],i=-s.lz.z,c=s.exit.y,r=17.91*e,h=t*.0147+n*.0064+r,f=n*.0113-t*.0079-r,a=$(h*.41,f*.41),l=$((h+f*.8)*2.9,(f-h*.66)*2.9),u=$((h-f*.36)*9,(f+h*.25)*9),x=Math.abs(t),m=$(n*.0068+r,t*.0041),y=w(x/520)*64,M=1-.48*w((x-135)/243),p=t+18*$(f*.73,h*.77)+M*(3.8*l+.73*u)+y*$(f*.18,h*.23),b=n+31*$(f*.39+3,h*.45)+7*$(h-.5,f*.84)+1.52*u+y*$(h*.22,f*.15),d=o[4],g=Zn(e,p,b,i,d,o[5],a),z=g-s.site.drop;if(n<5200&&x<4200){let j=o[3]-b+145*Math.sin(p*.006+r)+91*m,O=1-w((x-280)/940);if(e===2||e===5||e===3){let Kt=e===2?p:-p,n0=at((n-(e===2?763:1090))/945),s0=e===3?190:97;O*=1-w((Kt+69*a-s0)/(e===3?242:156))*Math.min(1,n0*2.65)}let D=-387-.37*n+118*a+56*m+24*l;z=Jt(z,J(z-40,D,O*w((j+481)/559)),24);let Z=e===4?1.16:e===0?.65:e===7?.32:e===6?.27:0,X=w((x-34)/107)*w((3120-n)/910),U=t*.009+n*.0041+r+.075*a,Y=n*.0088-t*.0051-r+.055*m,et=1-Math.abs(A0(U,Y)-.24),q=1-Math.abs(A0(2.82*U+.43*Y,U*.52-2.73*Y)+.19),it=X*(18*et+8*q-16);z=N1(Rn[e],p+it,b-.63*it,z,Z);let mt=d*(p*.7+t*.3),Tt=43*Math.sin(n*.0056+r)+34*m,Mt=e===2||e===5,P=(e===4?107:e===6?252:e===1?156:e===3?175:e===7?126:190)+74*a+55*m,H=(mt-Tt)/Math.max(82,P),W=at((n-o[1]-p*.53)/181),G=at((n-o[2]+p*.72)/205),R=n-o[3]+68*a+112*m+p*d*.52,N=.355*n+205+42*W+33*G+19*m-12*a-24*w((2200-c)/650),S=Mt||e===3?w((mt-59)/139)*w((n-315)/250):0,C=-N-130*H*H-S*(Mt?1320:1010),B=at((p*d-125-93*m)/84)*at((n-o[1])/261),F=at((p*d+141+52*a)/116)*at((n-o[2]-253)/309),V=B+F;z=Jt(z,J(z-17,-.39*n-136,Math.min(1,V*1.65)),11),z=Jt(z,J(z-34,C,(1-w((R+67)/150))*w((n+112)/161)),19);let Q=w((x-33)/88),tt=at((p*d-167-85*m+.18*(b-o[1]))/93),ct=at((p*d+143-57*a-.24*(b-o[2]))/68);z-=Q*(tt*118+ct*86)*w((n-35)/135)*w((o[3]+216-n)/318);let dt=e===4||e===7,gt=(dt?3.6:5.5)*l+(dt?1.5:2.4)*u;e===1&&(z+=6.2*Math.sin(.103*z+.0011*p)+2.6*Math.sin(z*.244-.0011*b)),z+=gt*w((z+s.site.drop-4)/65);let kt=X*w((z+s.site.drop-74)/270),Ft=kt*(e===1?21:37),pt=at((et-1)/.185),Et=at((q-1)/.085);z+=Ft*(.33-.59*pt-.24*Et+.64*a+.27*m);let Lt=(z+p*.095+b*.051+16*m)*(e===1?.033:.014),Ot=Lt-Math.floor(Lt);z+=kt*(w((Ot-.38)/.16)-Ot)*(e===1?7:14);let Vt=w((5200-n)/500)*w((4200-x)/500);z=J(g-s.site.drop,z,Vt);let Zt=(1-w((x-20-w(n/1200)*18)/58))*w((n+240)/171)*w((o[3]+258-n)/255),t0=-.357*n-190-8*a+11*m+gt+24*w((2200-c)/650);z>t0&&(z=J(z,t0,Zt))}if(n<355&&x<994){let j=w((x-1.35)/21),O=21*$(t*.028,r+5)+2.6*$(t*.165,r)-7,D=.12+j*(O+w((x-31)/300)*(117*$(t*.004+11,r)-49)),Z=Math.max(0,n-D),X=K(Z/o[0]),U=1-(1-X)*(1-X),Y=w((x-1.35)/5)+w((-n-2)/6),et=26*j*a+28*w((-n-2)/118)*m+3*j*l+105*w((-n-3)/340)+Math.min(1,Y)*(.62*u+.27*$(.77*t,r+n*.81)),q=$(.48*t-.14*n,r+n*.19),it=(9*l+4*u+1.6*q+1.1*$(t*1.31,n*.32))*U,mt=et+it-(245+22*a+31*m)*U,Tt=1-w((x-62)/204),Mt=1-w((x-240)/675),qt=(1-w((Z-o[0]*.81)/115))*w((n+990)/626);z=J(z,Jt(z,mt,5),Mt*qt),z=J(z,mt,Tt*(1-w((Z-2)/18))*w((n+298)/250))}if(n>0&&n<495&&x<230){let j=Dn(e,t,n,z,r,l,u);z=J(z,j,w(n/24)*w((495-n)/52)*w((230-x)/44))}let I=w((Math.abs(t-s.lz.x)-221)/219),L=1-w((Math.abs(n-i)-253)/642),_=(1-I)*L,v=w((Math.abs(t-s.lz.x)+Math.abs(n-i)*.51-178)/425),k=(3.1*a+1.2*l)*v,A=J(z,k-s.site.drop,_),T=e===3?1920:i-690;if(n>1430&&n<T&&x<970){let j=w((n-1430)/107)*w((T-n)/121)*w((970-x)/130);e===4&&(A-=11*at((t+12*m)/63)*at((n-1592-.4*t)/132));let O=Bn(e,t,n,A,r,a,m,l,u);A=J(A,O,j)}let E=c+A;return n<300||n>1500||x>510?E:Kn(s,t,n,E,a,l,u)}function Kn(s,t,n,e,o,i,c){let r=Ut(s);for(let h=0;h<r.length;h++){let f=r[h],a=n+f.z;if(Math.abs(a)>238)continue;let l=t-f.x,u=f.half-Math.abs(l);if(u>18){let v=l-(.065*a+o*13+3*i),k=1-w((Math.abs(v)-9)/47),A=s.theme===0&&a>0?65:110,T=1-w((Math.abs(a)-16)/A),E=f.style==="rock"?15:6,j=f.y-32-E-.34*a+4*o+2.5*i+1.3*c;e=J(e,Math.min(e,j),k*T)}if(u>80||u<-270)continue;let x=f.style==="rock",m=.18*a*Math.sign(l)+14*o+5.6*i+1.2*c,y=u+m*w((Math.abs(a)-f.depth*.48)/40),M=1-w((y-(x?12:6))/52),p=w((u+260)/195),b=1-w((Math.abs(a+.23*u)-14)/213),d=w((9-u)/10)*(1-w((Math.abs(a)-f.depth*.65)/13))*w((u+65)/54),g=At(f,Math.sign(l)*f.half),z=g+(x?32:15)+27*o+9*i+3*c-.28*a-.23*u,I=M*b*p,L=e+Math.max(0,z-e)*I,_=x?Math.max(L,g+4+2*i):g+Math.max(0,-u*.024);e=J(L,_,d)}return e}var V1=[["\\uBCA8\\uB8E8\\uC544 \\uCCA8\\uBD09","\\uC11C\\uC54C\\uD504\\uC2A4",2700,1260,62,2993,1389,.35,.76],["\\uCF54\\uD37C \\uBA54\\uC0AC","\\uBBF8\\uAD6D \\uB0A8\\uC11C\\uBD80",2250,1190,13,2787,1021,-.52,.45],["\\uC194\\uBE44\\uD06C \\uD53C\\uC624\\uB974","\\uB178\\uB974\\uC6E8\\uC774 \\uC11C\\uD574\\uC548",1402,1390,3,3384,0,.59,.63],["\\uC2DC\\uD2F0 \\uD06C\\uB808\\uC2A4\\uD2B8","\\uBD81\\uBBF8 \\uC11C\\uBD80",2180,1300,-68,3083,862,-.38,.24],["\\uB8E8\\uB9C8 \\uC124\\uBD09","\\uB3D9\\uD788\\uB9D0\\uB77C\\uC57C",3210,1460,68,3512,1717,.15,.38],["\\uCF54\\uB784 \\uD5E4\\uB4DC","\\uD638\\uC8FC \\uB0A8\\uB3D9\\uBD80",1288,1280,-2,3092,0,-.62,.82],["\\uC544\\uCE74\\uB124 \\uB2A5\\uC120","\\uC77C\\uBCF8 \\uC911\\uBD80",2450,1210,-27,2825,1214,.48,.27],["\\uB178\\uB974\\uB2EC \\uBE59\\uBCBD","\\uBD81\\uADF9\\uAD8C",2390,1410,12,3411,963,-.59,.62]],G1=V1.map(([s,t,n,e],o)=>({name:s,origin:t,theme:o,altitude:n,drop:e})),S0=class{constructor(t=0){this.theme=Number.isInteger(t)&&G1[t]?t:0,this.site=G1[this.theme];let[,,n,e,o,i,c,r,h]=V1[this.theme];this.exit={x:0,y:n,z:0,yaw:0},this.lz={x:o,y:n-e,z:-i,r:this.theme===3?90:110},this.water=c,this.drift=r,this.tail=h}ground(t,n){return B1(this,t,-n)}height(t,n){return Math.max(this.water,this.ground(t,n))}wet(t,n){return this.ground(t,n)<this.water}wind(t,n,e,o,i={}){let c=t*.0027-e*.0031+n*.0039+o*.14+this.theme*41,r=.22*Math.sin(c),f=(.16+.84*w((n-this.lz.y)/82))*(.3+.7*w(-e/155));return i.x=f*(this.drift+r),i.y=f*(.065*Math.sin(c*2.17-.006*e)+.07*Math.cos(c*.73)),i.z=f*(-this.tail+r-.1*Math.cos(.18*o+e*.0017)),i}};function Z1(s,t,n){let e=M0[s],o=F1(new S0(s),new b0(t)),i=I0(o.relief,n),{features:c,paths:r}=_1(o,n),h=O1(o,c,r,e);return{world:o,features:c,mesh:i,photo:h,info:e}}function K1(s){let t=new Float64Array(10*s.length);for(let n=0,e=0;n<s.length;n++,e+=10){let o=s[n];t[e]=o.type,t[e+1]=o.x,t[e+2]=o.y,t[e+3]=o.z,t[e+4]=o.w,t[e+5]=o.h,t[e+6]=o.d,t[e+7]=o.tile,t[e+8]=o.roof,t[e+9]=o.light}return t}var Xn=[.65,.69,.59,.33,1,.57,.86,1],X1=[16773852,16764049,15006463,16768429,15333375,16773578,16757573,12446463],i0=36;function $0(s){return s-i0*Math.floor(s/i0+.5)}var T0=class{constructor(t){let n=bt(727+t*31);this.id=t,this.snow=t===4||t===7,this.leaf=t===6;let e=Math.round(560*Xn[t]);this.seeds=new Float32Array(e*5);for(let o=0;o<5*e;o++)this.seeds[o]=n();this.points=new Float32Array(e*7)}sample(t,n,e,o,i){if(t.phase!=="flight"||e===0||t.v<16)return 0;let c=w((30-t.terrainDistance)/26),h=w((t.v-16)/30)*(this.snow?.78:.16+.64*c+.3*t.tuck);if(h<.035)return 0;let f=o*n.focal,a=this.seeds,l=this.points,u=t.vx*n.fx+t.vy*n.fy+t.vz*n.fz,x=t.vx*n.rx+t.vy*n.ry+t.vz*n.rz,m=t.vx*n.ux+t.vy*n.uy+t.vz*n.uz,y=this.leaf?.7:1,M=0;for(let p=0;p<a.length;p+=5){let b=a[p+3],d=a[p+4],g=$0(a[p]*i0+e*(1.25+.8*d)-n.x),z=$0(a[p+1]*i0-e*(.24+.78*b)-n.y),I=$0(a[p+2]*i0-e*.52-n.z),L=g*g+z*z+I*I;if(L>310)continue;let _=g*n.fx+z*n.fy+I*n.fz;if(_<1.25)continue;let v=(g*n.rx+z*n.ry+I*n.rz)/_,k=(g*n.ux+z*n.uy+I*n.uz)/_,A=i*.5+f*v,T=o*.5-f*k;if(A<0||T<0||A>i||T>o)continue;let E=h*(.38+.56*b)*w((310-L)/160)*w((_-1.25)/1.9)*(.14+.86*w((v*v+k*k)/.11));if(E<.035)continue;let j=(.004+d*.004)*f/_;l[M++]=A,l[M++]=T,l[M++]=_,l[M++]=(x-v*u)*j,l[M++]=(k*u-m)*j,l[M++]=Math.min(5,Math.max(o*9e-4,(this.leaf?.047:.018)*(.35+b)*f/_)),l[M++]=E*y}return M}};var Ht=0,c0=1,ot=2,Ct=3,a0=4,Dt=5,q0=6,Q1=7,t1=8,E0=9,n1=10,Qn={1:[11297355,9387308],4:[14280940,7901616],5:[14195050,9853250],7:[10932709,5273765]};function Yn(s,t){let{world:n,info:e}=s,{half:o,radius:i,pier:c,rise:r,top:h,count:f}=t,a=t.depth/2,l=i*2+c,u=bt(521+n.theme*97+t.id*3),x=t.style==="rock",m=t.style==="steel",[y,M]=Qn[n.theme]||[e.stone,e.stone],p=m?2569802:13078631,b=m?16732964:16770747,d=m?1.78:2.2,g=h-(m?1.56:1.3),[z,I,L]=e.sun,_=e.sunlight,v=n.theme===7,k=[],A=[],T=-r;function E(P,H,W,G,R,N,S=1,C=S){let B=H[0]-P[0],F=H[1]-P[1],V=H[2]-P[2],Q=G[0]-P[0],tt=G[1]-P[1],ct=G[2]-P[2],dt=F*ct-V*tt,gt=V*Q-B*ct,kt=B*tt-F*Q,Ft=Math.hypot(dt,gt,kt);if(Ft<1e-6)return;let pt=k.length/9,Et=(v?.51:.75)+.14*gt/Ft,_t=Math.max(0,(dt*z+gt*I+kt*L)/Ft)*(v?.48:.6),Lt=Math.abs(gt)>Math.abs(kt)&&Math.abs(gt)>Math.abs(dt)?1:Math.abs(dt)>Math.abs(kt)?0:2,Ot=(R>>16)*(N===Dt?1:Et*(v?.65:.95)+_t*(_>>16)/255),Vt=(R>>8&255)*(N===Dt?1:Et*(v?.88:1)+_t*(_>>8&255)/255),Zt=(R&255)*(N===Dt?1:Et*1.12+_t*(_&255)/255),t0=N===q0||N===t1||N===Q1;function Kt(n0,s0,yn,Mn){let y1=n0[0],M1=n0[1],R0=n0[2];k.push(t.x+y1,t.y+M1,t.z+R0,t0?yn:Lt===0?R0:y1,t0?Mn:Lt===1?R0:M1,Math.min(255,Ot*s0),Math.min(255,Vt*s0),Math.min(255,Zt*s0),N)}Kt(P,S,0,0),Kt(H,S,1,0),Kt(W,C,1,1),Kt(G,C,0,1),A.push(pt,pt+1,pt+2,pt,pt+2,pt+3)}function j(P,H,W,G,R,N,S,C,B){E([P,W,R],[H,W,R],[H,W,G],[P,W,G],N,S,C,B)}function O(P,H,W,G,R,N,S,C,B=-a,F=a){E([P,H,G>0?F:B],[P,H,G>0?B:F],[P,W,G>0?B:F],[P,W,G>0?F:B],R,N,S,C)}function D(P,H,W,G){let R=Math.floor((P+o)*.5)+1,N=F=>{let V=Math.floor((F+o)*.5)*2-o,Q=At(t,V)-t.y;return Q+(At(t,V+2)-t.y-Q)*(F-V)*.5},S=P,C=W,B=N(P);for(;S<H;){let F=Math.min(H,R++*2-o),V=W+(G-W)*(F-P)/(H-P),Q=N(F);if(F-S>1e-6){E([S,B,a],[F,Q,a],[F,Q,-a],[S,B,-a],y,Ht);let tt=.65+K((C+r)/r)*.29;X([S,C],[F,V],[F,Q],[S,B],y,Ht,tt,1.08)}S=F,C=V,B=Q}}function Z(P,H,W,G){let R=-r-5;for(let B=0,F=Math.ceil((H-P)/3);B<=F;B++)for(let V=0;V<=4;V++)R=Math.min(R,n.ground(t.x+P+(H-P)*B/F,t.z-a+a*V/2)-t.y-12);T=Math.min(T,R);let N=-r,S=x?M:m?10003882:p,C=x?Ht:c0;O(P,R,W?At(t,P)-t.y:N,-1,S,C,.61,.95),O(H,R,G?At(t,H)-t.y:N,1,S,C,.61,.95),x?D(P,H,R,R):et(P,H,W,G,R)}function X(P,H,W,G,R,N,S=1,C=S,B=0){let F=a+B,V=tt=>[tt[0],tt[1],F],Q=tt=>[tt[0],tt[1],-F];E(V(P),V(H),V(W),V(G),R,N,S,C),E(Q(H),Q(P),Q(G),Q(W),R,N,S,C)}function U(P,H,W,G,R,N,S=1,C=S,B=0){X([P,H],[W,H],[W,G],[P,G],R,N,S,C,B)}function Y(P,H,W,G,R,N,S){let C=R*.5/Math.hypot(W-P,G-H),B=(G-H)*C,F=(P-W)*C;X([P+B,H+F],[W+B,G+F],[W-B,G-F],[P-B,H-F],N,ot,.74,1.26,S)}function et(P,H,W,G,R){let N=P+(W?0:d),S=H-(G?0:d),C=-r-2.5,B=m?10003882:p,F=(N+S)/2,V=Math.min(m?2.1:2.54,(H-P)*.36);if(U(P,R,H,C,B,c0,.48,1.14),U(P,C,H,C+.46,m?3753557:7096115,ot),U(P,C+.46,H,-r-.34,m?15915201:b,Ct),U(P,-r-.34,H,-r,m?7679009:9004370,ot),U(N,-r,S,g,p,m?E0:c0,1,.76),W||G)return;let Q=V*.66;if(m){for(let tt of[-1,1]){let ct=F+tt*V;U(ct-.56,R,ct+.56,C,5465717,ot,.64,1.12,.034),U(ct-.34,R,ct-.13,C,10993084,ot,.67,1.14,.086)}U(P,C-3.72,H,C-2.7,b,ot,.85,1.11,.11),U(P,C-2.7,H,C-2.26,16775131,ot,1,1,.11),U(F-Q,-r,F+Q,g,b,ot,.79,1.1,.055),U(F-Q*.32,-r,F+Q*.32,g,7743002,ot,1,.79,.11);for(let tt=-r+2.8;tt<g-.45;tt+=6)U(F-Q,tt,F+Q,tt+.36,15114092,ot,1,1,.128)}else{X([F-V,C],[F+V,C],[F+Q,g],[F-Q,g],16175018,Ct,.76,1.04,.041);let tt=-r+1,ct=g-4;U(F-Q*.71,tt,F+Q*.71,ct,6502441,Ct,.73,.86,.071),U(F-Q*.48,tt+.34,F+Q*.48,ct-.34,11363139,Ct,1,.78,.106),U(F-V,ct,F+V,ct+.58,7029814,ot,1,1,.118),U(F-V,ct+.58,F+V,ct+1.04,b,ot,1.11,1.13,.118),U(F-1,g-2.55,F+1,g-.63,4271144,ot,.91,1.15,.086),U(F-.67,g-2.21,F+.67,g-.92,16755508,Dt,1,1,.124),U(F-.48,g-2.04,F+.48,g-1.09,16773078,Dt,1,1,.14)}}function q(P){let H=i+d,W=i>32?6:4,G=R=>-r+(r+d)*Math.sqrt(1-(R/H)**2);for(let R of[-1,1])for(let N=0;N<W;N++){let S=H*N/W,C=H*(N+1)/W,B=G(S),F=G(C),V=P+R*S,Q=P+R*C,tt=n.theme===6?15486501:16738869;Y(V,B+.09,Q,g-.25,.74,tt,.075),Y(Q,F-.24,Q,g,.87,b,.095),U(Q-.66,g-1.22,Q+.66,g,16757867,q0,1,.86,.115),N>0&&U(V-.65,B-.41,V+.65,B+1.03,tt,q0,.84,1.1,.121)}Y(P,d,P,g,.63,b,.126)}function it(P,H){let[W,G]=P(H,0),[R,N]=P(H+1,0),[S,C]=P(H,d),[B,F]=P(H+1,d),V=m?11947571:11767667,Q=m?Q1:t1,tt=m?.64:.54;E([W,G,-a],[R,N,-a],[R,N,0],[W,G,0],V,m?E0:Ct,.98,tt),E([W,G,0],[R,N,0],[R,N,a],[W,G,a],V,m?E0:Ct,tt,.98);let ct=H===vt/2||H===vt/2-1,dt=m?1:.79+u()*.27,gt=ct?m?16772546:13586473:b,kt=[W,G],Ft=[R,N],pt=[S,C],Et=[B,F];if(X(kt,Ft,Et,pt,gt,Q,dt,dt*1.04),X(pt,Et,[B,g],[S,g],p,m?E0:c0,m?1.16:1,.64),ct){let _t=H===vt/2?0:1,[Lt,Ot]=P(H+_t*.61,.64),[Vt,Zt]=P(H+1-(1-_t)*.61,.64);X([Lt,Ot],[Vt,Zt],[Vt,Zt+.72],[Lt,Ot+.72],16760152,Dt,1,1,.092)}}function mt(){let P=-o,H=o,W=a-l0,G=m?3356998:7824471;function R(S,C,B=G,F=a0,V=1,Q=V){j(P,H,h,S,C,B,F,Q,V)}for(let S of[-1,1]){let C=m?W-1.41:1.47,B=W-.53,F=L*S>0?.54:.75;if(R(S<0?-W:B,S<0?-B:W,G,a0,S<0?F:.97,S<0?.97:F),R(S<0?-B:C,S<0?-C:B,m?7564390:11773071,a0,.78),m)R(S<0?-C:C-.154,S<0?-C+.154:C,15853006,ot),R(S<0?-C+.154:.105,S<0?-.105:C-.154);else{let V=S*.74;R(S<0?-C:V+.104,S<0?V-.104:C,G,n1),R(V-.104,V-.051,3681061,ot),R(V-.051,V+.051,14145233,ot),R(V+.051,V+.104,4403241,ot)}}if(m)for(let S=P;S<H;S+=10){let C=Math.min(H,S+5.4);j(S,C,h,-.105,.105,16770209,ot),C<H&&j(C,Math.min(S+10,H),h,-.105,.105,G,a0)}else R(-.636,.636,G,n1);U(P,g,H,g+.25,m?7867657:5714724,ot),U(P,g+.25,H,h-.24,m?b:13735786,m?ot:Ct,.93,1.12),U(P,h-.24,H,h,4666670,ot),U(P,h,H,h+zt,m?16308926:16175012,ot,.83,1.29);for(let S of[-1,1]){let C=S*o,B=-C,F=S*W,V=h+zt;E([C,h,F],[B,h,F],[B,V,F],[C,V,F],11182999,ot,.6,1),j(P,H,h+zt,S===1?W:-a,S===1?a:-W,15194044,ot),O(o*S,h,h+zt,S,b,ot,1,1,-a,-W),O(o*S,h,h+zt,S,b,ot,1,1,W,a)}let N=Math.floor((o-.5)/7);for(let S=-N;S<=N;S++){let C=7*S;U(C-.4,h-.24,C+.4,h+zt,m?3684415:6374971,ot,.88,1.06,.033),U(C-.29,h+.07,C+.29,h+.61,16764021,Dt,1,1,.121)}}function Tt(P,H){let W=vt;function G(R,N){if(N===0){let C=o0(t,H,R);return[C.u,C.y-t.y]}let S=Math.PI*(R/W-.5);return[P+(i+N)*Math.sin(S),-r+(r+N)*Math.cos(S)]}m&&q(P);for(let R=0;R<W;R++){if(!x){it(G,R);continue}let[N,S]=G(R,0),[C,B]=G(R+1,0);E([N,S,-a],[C,B,-a],[C,B,0],[N,S,0],M,Ht,.93,.56),E([N,S,0],[C,B,0],[C,B,a],[N,S,a],M,Ht,.56,.93),D(N,C,S,B)}}let Mt=-o;for(let P=0;P<f;P++){let H=(P-(f-1)*.5)*l;Z(Mt,H-i,P===0,!1),Tt(H,P-(f-1)*.5),Mt=H+i}Z(Mt,o,!1,!0),x||mt();let qt=h+(x?6.1:zt);return{vertices:Float32Array.from(k),indices:Uint16Array.from(A),bounds:{x:t.x,y:t.y+(T+qt)/2,z:t.z,rx:o,ry:(qt-T)/2,rz:a+.2}}}function Jn(s){let t=Math.ceil(4*s.half),n=(s.count-1)/2,e=new Float32Array(2*t+1),o=new Float32Array(e.length);e.fill(-1/0);for(let i=-n;i<=n;i++){let c=o0(s,i,0);for(let r=1;r<=vt;r++){let h=o0(s,i,r),f=(h.y-c.y)/(h.u-c.u);for(let a=Math.ceil(c.u*4);a<h.u*4;a++)e[t+a]=c.y+(a*.25-c.u)*f;c=h}}for(let i=-t;i<=t;i++)o[i+t]=At(s,i*.25);return{half:t,base:e,top:o}}function $n({world:s,photo:t,info:n},e){let[o,i,c]=n.sun,{half:r,base:h,top:f}=Jn(e),a=e.style==="rock",l=e.y+e.top+(a?6:zt),u=e.x-Wt,x=jt-e.z,m=e.depth*.5,y=335,M=1/c,p=m*Math.abs(M),b=Math.max(0,Math.ceil((x-m+Math.min(0,c*y))*.5)),d=Math.min(Rt-1,Math.floor((x+m+Math.max(0,c*y))*.5));for(let g=b;g<=d;g++){let z=x-2*g,I=Math.max(0,-z*M-p),L=Math.min(y,-z*M+p),_=Math.max(0,Math.ceil((u-e.half-Math.max(o*I,o*L))*.5)),v=Math.min(ut-1,Math.floor((u+e.half-Math.min(o*I,o*L))*.5));for(let k=_;k<=v;k++){let A=s.ground(Wt+k*2,jt-g*2),T=Math.min(L,(l-A)/i);if(I>T)continue;let E=k*2-u,j=Math.max(1,Math.ceil((T-I)*.33));for(let O=0;O<=j;O++){let D=I+(T-I)*O/j,Z=E+o*D;if(Math.abs(Z)>e.half)continue;let X=A+D*i,U=r+Math.round(Z*4);if(X<h[U]||X>f[U]&&(a||Math.abs(z+D*c)<m-l0))continue;let Y=4*(g*ut+k);t[Y]=Math.max(t[Y],204*K((y-D)/104));break}}}}function Y1(s){let t=Ut(s.world).map(n=>($n(s,n),Yn(s,n)));return Z0(s.world)&&t.push(ts(s)),t}function J1(s,t,n){if(!n.length)return[];let e=t(Math.max(...n.map(o=>o.vertices.length/9))*s.point_size());return n.map(({vertices:o,indices:i,bounds:c})=>{let r=t(o.byteLength),h=t(i.length*4),f=new Float32Array(s.memory.buffer,r,o.length);f.set(o);for(let a=0;a<f.length;a+=9){f[a+3]*=.0625,f[a+4]*=.0625;let l=f[a+8];l===Ht&&(f[a+3]*=.41,f[a+4]*=.56),f[a+8]=l===Ht?0:l===c0||l===Ct||l===a0||l===t1||l===n1?1:2}return new Uint32Array(s.memory.buffer,h,i.length).set(i),{...c,v:r,ii:h,scratch:e,elements:i.length,material:0,limit:5700}})}function qn({world:s,info:t,photo:n},e){let[o,i,c]=t.sun,r=i/o,h=c/o,f=512,a=512,l=new Float32Array(f*a).fill(1/0),u=(y,M)=>y+1640-M*h,x=(y,M)=>y-1230-M*r;for(let{a:y,b:M,c:p}of e){let b=u(y[2],y[0]),d=x(y[1],y[0]),g=u(M[2],M[0]),z=x(M[1],M[0]),I=u(p[2],p[0]),L=x(p[1],p[0]),_=(g-b)*(L-d)-(z-d)*(I-b);if(Math.abs(_)<1e-6)continue;let v=Math.max(0,Math.ceil(Math.min(b,g,I))),k=Math.min(f-1,Math.floor(Math.max(b,g,I))),A=Math.max(0,Math.ceil(Math.min(d,z,L))),T=Math.min(a-1,Math.floor(Math.max(d,z,L)));for(let E=A;E<=T;E++)for(let j=v;j<=k;j++){let O=((j-b)*(L-d)-(E-d)*(I-b))/_,D=((g-b)*(E-d)-(z-d)*(j-b))/_;if(O<0||D<0||O+D>1)continue;let Z=j+E*f;l[Z]=Math.min(l[Z],y[0]+O*(M[0]-y[0])+D*(p[0]-y[0]))}}function m(y,M,p){let b=Math.round(u(p,y)),d=Math.round(x(M,y));return b<0||b>=f||d<0||d>=a?-1/0:y-l[b+d*f]}for(let y=-1510;y<=-1090;y+=2)for(let M=-172;M<=440;M+=2){let p=m(M,s.ground(M,y),y);if(p<1)continue;let b=2*((jt-y)*ut+(M-Wt));n[b]=Math.max(n[b],211*K((325-p)/130))}return m}function ts(s){let{faces:t,bounds:n}=K0(),e=qn(s,t),[o,i,c]=s.info.sun,r=[],h=[],f=new Map;for(let p of t)for(let b of[p.a,p.b,p.c]){let d=f.get(b);d||(d={x:0,y:0,z:0,slots:[]},f.set(b,d)),d.x+=p.nx,d.y+=p.ny,d.z+=p.nz}for(let[p,b]of f){let d=Math.hypot(b.x,b.y,b.z)||1;b.x/=d,b.y/=d,b.z/=d;let[g,z,I]=p,L=z+1.7*Math.sin(.07*g+.032*I)+.86*Math.sin(.11*I+.045*g);b.silt=.9+.105*Math.sin(L*.46)+.053*Math.sin(L*1.34),b.glaze=Math.max(0,Math.cos(L*.16-.008*g))**7,b.light=K(1.2-e(g,z,I)*.21)}function a(p,b){let d=f.get(p),g=b.side===0,z=g&&p[3]<b.a[3],I=z?3:b.side;if(d.slots[I]!==void 0){h.push(d.slots[I]);return}let[L,_,v]=p,{x:k,y:A,z:T}=d,E=Math.max(0,k*o+A*i+T*c)*d.light,j=Math.max(0,A),O=g?.66*Math.exp((v+1310)/18)+Math.exp((-v-1470)/21)*(1.2+.47*k+.17*A):0,D=g?.17+O*.74:.64+.135*A+.12*j,Z=d.glaze+.28*j,X=d.silt,U=g?-v+L*.24:b.side===1?L:L*.8+_*.18,Y=g?z?V0:p[3]:b.side===1?_:-v,et=(202+39*Z)*(D+.65*E)+O*58,q=(96+45*Z)*(D+.59*E)+O*37+(g?6:3),it=(63+23*Z)*(D+.42*E)+(g?20:17);d.slots[I]=r.length/9,h.push(d.slots[I]),r.push(L,_,v,U,Y,Math.min(255,et*X),Math.min(255,q*X),Math.min(255,it*X),Ht)}for(let p of t)a(p.a,p),a(p.b,p),a(p.c,p);let{x0:l,x1:u,y0:x,y1:m,z0:y,z1:M}=n;return{vertices:Float32Array.from(r),indices:Uint16Array.from(h),bounds:{x:(l+u)/2,y:(x+m)/2,z:(y+M)/2,rx:(u-l)/2,ry:(m-x)/2,rz:(M-y)/2}}}function P0(s,t,n,e={}){let o=Math.cos(s),i=Math.sin(s),c=Math.cos(t),r=Math.sin(t),h=Math.cos(n),f=Math.sin(n);return e.fx=i*c,e.fy=r,e.fz=-o*c,e.rx=h*o+f*i*r,e.ry=-f*c,e.rz=h*i-f*o*r,e.ux=f*o-h*i*r,e.uy=h*c,e.uz=f*i+h*o*r,e.yaw=s,e.pitch=t,e.bank=n,e}function Nt(s,t,n,e,o,i,c={}){t-=s.x,n-=s.y,e-=s.z;let r=c.d=t*s.fx+n*s.fy+e*s.fz,h=i*s.focal/Math.max(.1,r);return c.x=o*.5+h*(t*s.rx+n*s.ry+e*s.rz),c.y=i*.5-h*(t*s.ux+n*s.uy+e*s.uz),c}function s1(s,t,n){return s*(Math.sin(n*(t<0?9.2:8.4))+.48*Math.sin(n*(t<0?19.3:23.1)))}var L0=w(.188/.86);function $1(s,t){let n=K(s.bank*1.3,-1,1),{tuck:e,flare:o}=s;return t.cx=-n*.016*(1-.47*L0),t.cy=-.005+.117*o+e*.048,t.cz=-.182+(e*.52-o*.132)*(1-.9*L0),t.hx=.946-(.219*Math.pow(e,1.4)-.031*o)*(1-.47*L0),t.hy=-n*.096,t.hz=n*.047*(1-.9*L0),t}var $t=[{name:"\\uC560\\uD504\\uD130\\uBC88",color:16737303,accent:16773584},{name:"\\uBCFC\\uD2B8",color:13039672,accent:1170621},{name:"\\uB9C8\\uB9B0",color:55551,accent:16646143},{name:"\\uC624\\uB85C\\uB77C",color:10706431,accent:6681087},{name:"\\uD50C\\uB808\\uC5B4",color:16068437,accent:16766528},{name:"\\uD3F4\\uB77C",color:16120831,accent:3321066}],Go=$t.map((s,t)=>"wing-pilot-kit-"+t+".webp"),sn=$t.map((s,t)=>"wing-pilot-flight-"+t+".webp"),ns=2*Math.PI,q1=s=>Math.max(-1,Math.min(1,s));function e1(s,t,n,e){let o=(1+Math.min(1,(s.v||0)/88))*.006;return $1(s,e),e.x=e.cx+t*e.hx,e.y=e.cy+t*e.hy+s1(o,t,n),e.z=e.cz+t*e.hz,e}var ss=288,tn=6,on=.806;function os(s){let t=0,n=.34,e=0,o=0;if(s<25){t=(s%5-2)*.445;let r=(Math.floor(s/5)-2)*.5;n=Math.max(0,-r),e=Math.max(0,r)}else o=(s-24)*ns/12;let i=.5+s*.08,c=1.57+.7*e-.67*n;return{bank:t,tuck:n,flare:e,spin:o,v:64,time:i,rise:c,reach:4.26,fit:on*1.28}}var o1=[];function nn(s,t){let n=e1(s,t,s.time,{}),e=s.bank+s.spin,o=Math.cos(e),i=Math.sin(e),c=n.x*o+n.y*i,r=-n.x*i+n.y*o,h=s.side||0,f=Math.hypot(h,s.reach),a=Math.hypot(s.rise,f),l=(c*s.reach-n.z*h)/f,u=(c*h+n.z*s.reach)/f,x=(r*f-u*s.rise)/a,m=a-(r*s.rise+u*f)/a,y=s.fit*a/(2.48*m);return{x:(l*o-x*i)*y,y:-(l*i+x*o)*y}}function es(s){let t=os(s),n=nn(t,-1),e=nn(t,1),o=e.x-n.x,i=e.y-n.y,c=1/(o*o+i*i);return{x:n.x,y:n.y,dx:o*c,dy:i*c}}function rs(s,t,n,e,o,i){let c=t.cam,r=t.pilot,h=r.left,f=r.right,a=r.x-c.x,l=r.y-c.y,u=r.z-c.z,x=a*c.fx+l*c.fy+u*c.fz,m=(a*c.rx+l*c.ry+u*c.rz)/x,y=(a*c.ux+l*c.uy+u*c.uz)/x,M=h.x-c.x,p=h.y-c.y,b=h.z-c.z,d=f.x-c.x,g=f.y-c.y,z=f.z-c.z,I=M*c.fx+p*c.fy+b*c.fz,L=d*c.fx+g*c.fy+z*c.fz;if(Math.min(I,L,x)<.25)return!1;let _=i*x/2.05,v=(M*c.rx+p*c.ry+b*c.rz)/I,k=(M*c.ux+p*c.uy+b*c.uz)/I,A=(d*c.rx+g*c.ry+z*c.rz)/L,T=(d*c.ux+g*c.uy+z*c.uz)/L,E=(A-v)*_,j=(k-T)*_,O=o1[n]??(o1[n]=es(n)),D=E*O.dx+j*O.dy,Z=j*O.dx-E*O.dy,X=e+_*(v-m)-D*O.x+Z*O.y,U=o+_*(y-k)-Z*O.x-D*O.y;return s.transform(D,Z,-Z,D,X,U),!0}function en(s,t,n,e,o,i,c,r,h,f){let a=ss,l=t[sn[e]];if(!l||c<=0)return;let u=Math.round(2*q1((n.bank||0)/.89)),m=12+Math.round(2*q1((n.flare||0)-(n.tuck||0)))*5+u;if(s.save(),!(f?.pilot?.left&&rs(s,f,m,o,i,c))){let y=c/on;s.translate(o,i),s.rotate(r),s.scale(y,y)}s.drawImage(l,m%tn*a,Math.floor(m/tn)*a,a,a,-.5,-.5,1,1),s.restore()}var r1=Math.PI/2;function i1(s,t,n){let e=s.phase,o=e==="exit",i=e==="landed",c=e==="crashed",r=s.phaseTime??s.time??0,h=e==="ready"?0:o?w(r/.85):1,f=i||e==="canopy"?1:K(s.opening||0),a=w((f-.035)/.82),l=i?w((r-.14)/.94):0,u=i?Math.sin(Math.PI*K(r/.55)):0,x=1-h,m=s.bank||0,y=a*w(((s.clearance??100)-1.2)*.51)*(1-l),M=m*(1-a*.58)*(1-l),p=c?w(r/.36):0,b=.12+.085*(s.flare||0),d=J(r1,s.pitch||0,h)*(1-a)+r1*a+b*y;n.up=J(Math.max(x,a),1,l)*(1-p),n.pitch=J(J(d,r1,l),-.055,p),n.bank=J(M,Math.sign(m||1)*.23,p),n.yaw=s.yaw||0,n.grip=a*(1-l),n.turn=m,n.age=r,n.open=f,n.seat=y,n.lift=o?Math.sin(Math.PI*K(r/.7)):0,n.sink=u*.115,n.lean=(.17+.024*Math.sin(2.2*t))*x+.19*n.lift+.05*l+u*.22,n.shake=.009*Math.sin(t*2.57)*x,n.y=s.y-n.sink,c&&s.impact?.kind==="ground"&&(n.y-=p*K((s.clearance||0)-.28)),n.crash=p,n.pressure=K(((s.v||0)-45)/22),n.extract=e==="opening"?w(r/.126)*(1-w((r-.126)/.264)):0;let g=s.flare||0,z=K(Math.max((s.tuck||0)+g,.74*Math.abs(m))),I=J(n.pressure*.48,1,z*(2-z))*(1-a);return n.sweep=Math.max(g,I,.73*n.lift)*(1-n.extract),n}function rn(s,t,n){P0(t.yaw,t.pitch,t.bank,t);let e=t.up,o=.023*t.turn*(1-e),i=J(.204,-.17-t.lean*.65,e),c=J(.793,.722,e);return n.x=s.x+t.rx*o+t.ux*i+t.fx*c,n.y=t.y+t.ry*o+t.uy*i+t.fy*c,n.z=s.z+t.rz*o+t.uz*i+t.fz*c,n}function cn(s,t){let n=s.phase==="canopy"||s.phase==="landed"?1:s.opening||0,e=w((n-.035)/.82),o=w((n+.035)/.91),i=w(n/.925),c=s.phase==="landed"||s.phase==="crashed",r=s.phaseTime??0,h=c?w((r-.08)/1.72):0,f=s.phase==="opening"?w((r-.09)/.72):1,a=(s.bank||0)*.65*(1-h)*e;return t.sin=Math.sin(a),t.cos=Math.cos(a),t.x=-h*1.28,t.y=(.24+f*(1.8+4.55*o))*(1-h)-.846*h,t.z=(.08+f*(3.5-3.64*o))*(1-h)+5.56*h,t.arc=(.16+1.14*i)*(1-h),t.half=(.118+3.582*i)*(1-h*.29),t.chord=.14+3.06*w((n-.01)/.64),t.air=i,t.fold=h,t.line=f,t}var j0=28,c1=(s,t=1)=>"rgb("+[16,8,0].map(n=>Math.round((s>>n&255)*t)).join(",")+")",Bt="#182431",C0="#fff8ec";function a1(s,t,n){t.d>.08&&n.d>.08&&(s.moveTo(t.x,t.y),s.lineTo(n.x,n.y))}function ft(s,t,n,e,o,i,c){s.beginPath();for(let r=o;r<=i;r++){let h=t[r][n];if(h.d<.08)return;r===o?s.moveTo(h.x,h.y):s.lineTo(h.x,h.y)}for(let r=i;r>=o;r--){let h=t[r][e];if(h.d<.08)return;s.lineTo(h.x,h.y)}s.closePath(),s.fillStyle=c,s.fill()}var h1=[0,.05,.09,.26,.5,.78,.87,.97,1,.27,.36,.46,.53,.46,.09],H0=class{constructor(t){this.frame={},this.mesh=Array.from({length:j0+1},()=>h1.map(()=>({}))),this.pins=Array.from({length:7},()=>({})),this.tint=c1(t.color),this.shade=c1(t.color,.76),this.edge=c1(t.accent)}at(t,n,e,o){let i=this.frame,c=i.cos*t+i.sin*n;return Nt(this.cam,this.f.x+c*this.cy-e*this.sy,this.f.y+i.cos*n-i.sin*t,this.f.z+c*this.sy+e*this.cy,this.w,this.h,o)}draw(t,n,e,o,i,c,r,h){this.cam=o,this.f=n,this.w=i,this.h=c;let f=cn(n,this.frame);this.sy=Math.sin(n.yaw||0),this.cy=Math.cos(n.yaw||0);let a=this.at(f.x,f.y,f.z,this.pins[6]);if(h&&o.pitch<.08&&a.d<.12||h&&o.pitch<-.15&&f.air>.92&&f.fold===0&&Math.abs(n.bank)<.31)return;let l=this.mesh,u=1-f.air,x=1.08*(1-w((f.air-.03)/.6)),m=Math.cos(x),y=Math.sin(x);for(let d=0;d<=j0;d++){let g=2*d/j0-1,z=g*g,I=Math.abs(g),L=Math.abs(Math.cos(Math.PI*3.5*g)),_=K((n.flare||0)+.94*Math.sign(g)*(n.bank||0)),v=f.arc*z*(.69+.31*z),k=f.chord*(1-.115*z),A=.025*Math.sin(3.71*r+g*Math.PI),T=g*f.half+f.x,E=f.fold*(.56*Math.sin(5.8*g)+.3*Math.sin(17*g));for(let j=0;j<h1.length;j++){let O=h1[j];j>=9&&j<=12&&(O+=(j===9?.74:j===10?.56:j===11?.7:.56)*I);let D=_*w((O-.5)/.49)*(.32+.69*I)*f.air,Z=(.106*Math.sin(Math.PI*Math.sqrt(O))+.025*(1-O)+.0025)*k*(.73+.29*L),X=-(j>=13?-1:1)*Z+(.053+.03*L)*k*Math.sin(Math.PI*O),U=(1-f.fold)*(X-v+.115*k*(O-.37)-.54*D+A)+f.fold*.084*L,Y=k*(O-.48)+.178*z*f.air-.109*D+E;this.at(T+u*.094*Math.sin(g*38+r*14+O*18),f.y+m*U+y*Y,f.z-y*U+m*Y,l[d][j])}}t.save();let M=K(c/620,.52,2.4),b=f.sin*((o.x-n.x)*this.cy+(o.z-n.z)*this.sy)+(o.y-n.y)*f.cos>f.y;ft(t,l,0,8,0,j0,this.tint);for(let d=0;d<7;d++){let g=d*4,z=g+4,I=l[g][4],L=l[z][4],_=t.createLinearGradient(I.x,I.y,L.x,L.y);_.addColorStop(0,this.shade),_.addColorStop(.52,this.tint),_.addColorStop(.92,this.tint),_.addColorStop(1,this.shade),ft(t,l,0,8,g,z,_)}for(let d=0;d<2;d++)ft(t,l,0,8,d?21:0,d?28:7,Bt),ft(t,l,0,8,d?23:1,d?27:5,this.tint),ft(t,l,0,8,d?22:5,d?23:6,this.edge);ft(t,l,0,1,0,28,Bt),ft(t,l,1,2,0,28,C0),ft(t,l,6,7,0,28,Bt),ft(t,l,9,10,7,21,C0),ft(t,l,11,12,9,19,this.edge),b&&(ft(t,l,8,13,0,28,this.shade),ft(t,l,13,14,0,28,this.tint),ft(t,l,14,0,0,28,Bt),ft(t,l,9,10,7,21,C0),ft(t,l,11,12,9,19,this.edge)),t.strokeStyle="rgba(45,38,52,.53)",t.lineWidth=.98*M,t.beginPath();for(let d=0;d<=28;d+=4){let g=l[d];a1(t,g[0],g[4]),a1(t,g[4],g[8])}t.stroke();for(let d=-1;d<=1;d+=2){let g=d<0?0:3,z=d<0?0:16,I=f.fold*f.fold,L=this.at(.16*d,.49-1.44*I,.042+.7*I,this.pins[g]),_=this.at(.28*d+.122*f.x,.44-1.27*I+.13*f.y,.024+.13*f.z+.58*I,this.pins[g+1]),v=this.at(d*.33,.81-.29*K((n.flare||0)+d*(n.bank||0))-1.77*I,-.19+.97*I,this.pins[g+2]);h||(t.strokeStyle=Bt,t.lineWidth=M*2.2,t.beginPath(),a1(t,L,_),t.stroke());for(let k=0;k<3;k++){t.beginPath();for(let A=z;A<=z+12;A+=4){let T=k===2?v:_,E=l[A][2<<k];Math.min(T.d,E.d)<.1||(t.moveTo(T.x,T.y),t.quadraticCurveTo((T.x+E.x)*.5,(T.y+E.y)*.5+f.fold*c*.083,E.x,E.y))}t.strokeStyle=k===0?"rgba(29,42,58,.77)":k===1?"rgba(253,246,228,.67)":this.shade,t.lineWidth=M*.78,t.stroke()}}if(f.air<.625&&a.d>.13){let d=this.at(f.x+.16*Math.sin(3.9*r),f.y+.36,f.z+.41,this.pins[0]),g=.316*c*o.focal*K(3*f.line)*(1-f.air*1.6)*(1-f.fold)/Math.max(.1,d.d);if(d.d>.25&&g>1){let z=t.createRadialGradient(-.31*g,-.45*g,.04*g,0,0,g);z.addColorStop(0,"rgba(255,249,234,.24)"),z.addColorStop(.46,"rgba(255,255,255,.06)"),z.addColorStop(1,"rgba(1,8,17,.48)"),t.translate(d.x,d.y),t.rotate(-.45+.13*Math.sin(r*3.9)),t.scale(.66,1);for(let I=0;I<8;I++)t.beginPath(),t.moveTo(0,0),t.arc(0,0,g,I*Math.PI*.25,(I+1)*Math.PI*.25),t.fillStyle=I%2?C0:Bt,t.fill();t.beginPath(),t.arc(0,0,g,0,Math.PI*2),t.fillStyle=z,t.fill(),t.lineWidth=Math.max(.5,g*.052),t.strokeStyle=this.tint,t.stroke(),t.beginPath(),t.arc(0,0,g*.117,0,Math.PI*2),t.fillStyle=Bt,t.fill(),t.stroke()}}t.restore()}};var is=$t.map((s,t)=>"wing-pilot-base-"+t+".webp");var an=8,F0=224,fn=2.38,cs=[.13,.36,.64,.84,1.02,1.14,1.25,1.37,1.48,1.63,1.89],as=[0,.16,.33,.48,.73,1.25],hn=[0,.71,1.325],hs=[-.79,-.235,.345,.84,1.36];function _0(s,t){for(let n=1;n<s.length;n++)if(t<.5*(s[n-1]+s[n]))return n-1;return s.length-1}function h0(s,t,n,e,o,i){s.drawImage(t,n%an*F0+1,Math.floor(n/an)*F0+1,F0-2,F0-2,e,o,i,i)}function fs(s,t,n,e,o,i){let c=Math.atan2(Math.sin(e.yaw-n.yaw),Math.cos(e.yaw-n.yaw));if(n.up>.5){if(n.grip<.54)return;let h=Math.min(o*1.16,i*1.03),f=w((-e.pitch-.18)/.92)*n.seat;if(f>.008){let l=.5*o-.5*h-K(c*i*e.focal,-o*.4,o*.4),u=Math.min(1,f*(2.1-1.15*Math.abs(c)));h0(s,t,46,l,i-h*(.44+u*.36),h)}let a=Math.min(o*.79,i*.994);for(let l=0;l<2;l++){let u=l*2-1,x=w((u*c+u*n.turn*.69+.55*n.sweep-.29)/.58);if(x<.005)continue;let m=l?o-a*(.68+.32*x):-a*.32*(1-x),y=i-a+.24*i*(.74-n.sweep)+.23*i*e.pitch;h0(s,t,47+l,m,Math.max(i-a,y),a)}return}let r=Math.min(.61*o,.69*i);for(let h=0;h<2;h++){let f=h*2-1,a=w((n.sweep+.064*f*n.turn-.53)/.49),l=w((c*f-.48)/.67),u=Math.max(a,l);if(u<.005)continue;let x=(.563+.326*l)*u,m=h?o-r*x:r*(x-1),y=i+r*(.025-.41*u-.436*l)+i*K(.18*(e.pitch-n.pitch),-.17,.094);h0(s,t,44+h,m,y,r)}}function ls(s,t,n){let e=n.yaw-t.yaw,o=Math.atan2(Math.sin(e),Math.cos(e));return s.phase==="ready"?K(Math.round(3-(o+.5)/.42),0,6):s.phase==="exit"?K(Math.round(6+12*t.age/.85),7,17):s.phase==="opening"?18+_0(cs,t.age):s.phase==="canopy"?t.seat<.47?36:Math.abs(s.bank)>.32&&Math.abs(o)<.33?s.bank<0?42:43:K(Math.round(32-(o+.081)/.38),29,35):s.phase==="landed"?36+_0(as,t.age):s.phase==="crashed"&&t.up>.47?38:-1}function us(s,t,n,e,o,i){let c=i.x-o.x,r=i.y-o.y,h=i.z-o.z,f=c*o.rx+r*o.ry+h*o.rz,a=-(c*o.fx+r*o.fy+h*o.fz),l=c*o.ux+r*o.uy+h*o.uz,u=Math.atan2(l,Math.hypot(f,a)),x=Math.atan2(Math.abs(f),a),m=_0(hs,u),y=_0(hn,x),M=hn[y]*(f<0?-1:1),p=Math.cos(M),b=Math.sin(M),d=o.rx*p+o.fx*b,g=o.ry*p+o.fy*b,z=o.rz*p+o.fz*b,I=Math.atan2(-(d*i.ux+g*i.uy+z*i.uz),d*i.rx+g*i.ry+z*i.rz),L=fn*e;s.save(),s.translate(n.x,n.y),s.rotate(I),M<0&&s.scale(-1,1),h0(s,t,49+3*m+y,-.5*L,-.5*L,L),s.restore()}var f0=class{constructor(t=0,n={}){this.kit=$t[t]?t:0,this.assets=n,this.pose={},this.spot={},this.tip={},this.hands={left:{},right:{}},this.frame={pilot:this.hands},this.chute=new H0($t[this.kit])}eyeAt(t,n=t.time||0,e={}){return rn(t,i1(t,n,this.pose),e)}draw(t,n,e,o,i,c=n.time||0,r=!1){let h=i1(n,c,this.pose),f=this.assets[is[this.kit]];if((h.open>0||n.phase==="opening"&&h.age>.087)&&this.chute.draw(t,n,h,e,o,i,c,r),r){f&&fs(t,f,h,e,o,i);return}let a=Nt(e,n.x,n.phase==="crashed"?h.y:n.y,n.z,o,i,this.spot);if(a.d<.16)return;let l=i*e.focal/a.d,u=ls(n,h,e);if(u>=0&&f){let y=fn*l;t.save(),t.translate(a.x,a.y),t.rotate((u===42||u===43?0:h.bank)-e.bank),h0(t,f,u,-.5*y,-.5*y,y),t.restore();return}let x=this.hands;P0(h.yaw,h.pitch,h.bank,x),x.x=n.x,x.y=h.y,x.z=n.z;let m=e.yaw-h.yaw+.22;if(f&&(Math.cos(m)<.91||e.pitch>h.pitch+.085||e.pitch<h.pitch-.511)){us(t,f,a,l,x,e);return}for(let y=-1;y<=1;y+=2){let M=e1(n,y,c,this.tip),p=y<0?x.left:x.right;p.x=n.x+x.rx*M.x+x.ux*M.y-x.fx*M.z,p.y=h.y+x.ry*M.x+x.uy*M.y-x.fy*M.z,p.z=n.z+x.rz*M.x+x.uz*M.y-x.fz*M.z}this.frame.cam=e,en(t,this.assets,n,this.kit,a.x,a.y,2.05*l,h.bank-e.bank,c,this.frame)}dispose(){this.assets=null}};function f1(s){let t=Math.fround(s.x)*.119+Math.fround(s.z)*.913,n=t-Math.floor(t);return n>.997?0:n}function xs(s){s.sort((e,o)=>f1(e)-f1(o));let t=new Uint32Array(49),n=s.length;for(let e=0;e<=48;e++){let o=e/48,i=1-o*o*(3-2*o)+.003;for(;n&&f1(s[n-1])>i;)n--;t[e]=n}return t}function ln(s,t,n=!1){let e=new Map,o=t===lt?168:200;for(let r of s){let h=Math.floor(r.x/o)+65536*Math.floor(-r.z/o),f=e.get(h);f||(f={members:[],x0:1e6,x1:-1e6,y0:1e6,y1:-1e6,z0:1e6,z1:-1e6},e.set(h,f)),f.members.push(r),n&&t===lt&&(f.extra=Math.max(f.extra||0,.24*r.h,r.w)),f.x0=Math.min(f.x0,r.x-r.w),f.x1=Math.max(f.x1,r.x+r.w),f.y0=Math.min(f.y0,r.y),f.y1=Math.max(f.y1,r.y+r.h),f.z0=Math.min(f.z0,r.z-r.d),f.z1=Math.max(f.z1,r.z+r.d)}let i=[...e.values()];i.sort((r,h)=>h.z0-r.z0);let c=0;for(let r of i){r.x=.5*(r.x0+r.x1),r.y=.5*(r.y0+r.y1),r.z=.5*(r.z0+r.z1),r.rx=r.x1-r.x,r.ry=r.y1-r.y,r.rz=r.z1-r.z,r.base=c,t===lt&&(n?r.cuts=xs(r.members):r.members.sort((h,f)=>f.h-h.h));for(let h of r.members)s[c++]=h;r.count=r.members.length,r.members=null,r.seen=!1,r.hidden=!1}return i}var ms=[7835971,12026710,5145658,8358738,9673589,8561739,9926449,6783356];function l1(s){return[s>>>16&255,s>>8&255,s&255]}function ps(s,t,n,e,o){let{sun:i,trees:c,snow:r,id:h}=e,f=l1(e.stone),a=l1(e.sunlight),l=l1(ms[h]),u=h===3||h===1||h===6?[.49,.44,.61]:h===7?[.15,.284,.47]:[.412,.512,.632],{xyz:x,attrs:m}=t,y=x.length/3;for(let M=0;M<y;M++){let p=M*9,b=x[M*3],d=x[M*3+1],g=x[M*3+2],z=m[4*M]/127,I=m[4*M+1]/127,L=m[4*M+2]/127,_=(b-Wt)*.5|0,v=(jt-g)*.5|0,k=(_|v)<0||_>=ut||v>=Rt?-4:(_+v*ut)*4,A=k<0?0:n[k+3]*.0022,T=k<0?0:n[k+2]*.0021,E=k<0?0:n[k+1]/255,j=k<0?0:n[k]*.0016,O=d<o,D=m[4*M+3]/127,Z=K((D-.23)*1.3)*Math.max(0,z*i[0]+I*i[1]+L*i[2]),X=w((I-.37)*1.87),U=w((d-r+50-Math.max(0,.83-I)*316)/170)*w((I-.25)*1.76),Y=h===1?0:w((c-d+174)/263)*w((I-.47)*2.44);s[p]=b,s[p+1]=O?o:d,s[p+2]=g,s[p+3]=b*.032+g*.017-d*.021,s[p+4]=g*.027-b*.013+d*(h===1?.058:.039);let et=.84+.13*X+.105*Math.cos(b*.0235+d*.027+g*.0127);for(let q=0;q<3;q++){let it=f[q]*(1-.27*X)+X*39,mt=l[q]*(1.12-(q===0?1:.91)*A+T*(q===0?.33:-.28));it+=Y*(mt-it),it+=(248-it)*U,it+=E*(156-it)*.68,O&&(it=q===0?12:q===1?110:149);let Tt=u[q]*(.77+I*.23)+a[q]*.00333*Z;s[p+q+5]=Math.min(250,it*et*(Tt*(1-j))+(O?22:8))}s[p+8]=O?2:h===1?0:X}}function un(s,t,n,e,o,i,c){let r=n.patches,h=s.memory,f=t(n.xyz.length*12),a=t(1089*s.point_size()),l=J0.map(({layout:u,offsets:x})=>{let m=t(u.length*4);new Uint32Array(h.buffer,m,u.length).set(u);let y=t(x.length*4);return new Uint32Array(h.buffer,y,x.length).set(x),{addr:m,n:u.length,spans:y}});ps(new Float32Array(h.buffer,f,n.xyz.length*3),n,e,o,i),s.survey(f,r.length);for(let u of r)u.v=f+36*u.offset;c.indices=l,c.scratch=a}function ys(s,t){let n=t===lt,e=t===wt,o=n?4:e?10:6,i=n?2:e?14:8,c=new Float32Array(s.length*9*o),r=new Uint32Array(s.length*3*i),h=ln(s,t),f=0,a=0;for(let l of s){let u=l.x,x=l.y,m=l.z,y=l.h,M=l.w,p=l.d,b=l.tile,d=(g,z,I,L,_,v,k,A,T=b)=>{c[f++]=g,c[f++]=z,c[f++]=I,c[f++]=L,c[f++]=_,c[f++]=v*l.light,c[f++]=k*l.light,c[f++]=A*l.light,c[f++]=T};if(n){let g=.25*(b%4)+.005,z=.005+.5*(1-(b>>2));d(u-M,x,m,g,z,156,170,172),d(u+M,x,m,g+.24,z,156,170,172),d(u+M,x+y,m+y*.238,g+.24,z+.49,304,323,312),d(u-M,x+y,m+y*.238,g,z+.49,304,323,312);for(let I of[0,1,2,0,2,3])r[a++]=I}else if(e){let g=y-l.roof+x,z=Math.max(1,Math.round(y/9)),I=0;for(let[L,_]of[[-M,p],[M,p],[M,-p],[-M,-p]])d(u+L,x,m+_,I++,0,146,153,191);I=0;for(let[L,_]of[[-M,p],[M,p],[M,-p],[-M,-p]])d(u+L,g,m+_,I++,z,237,211,189);d(u,x+y,m+p,.5,.5,253,150,112),d(u,x+y,m-p,2.5,.5,236,143,124);for(let L of[0,1,5,0,5,4,1,2,6,1,6,5,2,3,7,2,7,6,3,0,4,3,4,7,4,5,8,6,7,9,4,8,9,4,9,7,8,5,6,8,6,9])r[a++]=L}else{d(u,x,m,.5,0,91,97,102,0),d(u,x+y,m,.5,1,185,163,142,0),d(u-M,x+.45*y,m,0,.5,166,158,161,0),d(u+M,x+.55*y,m,1,.5,105,121,138,0),d(u,x+.6*y,m-p,.15,.21,143,137,133,0),d(u,x+.49*y,m+p,.72,.66,149,155,154,0);for(let g of[2,5,1,5,3,1,3,4,1,4,2,1,5,2,0,3,5,0,4,3,0,2,4,0])r[a++]=g}}for(let l of h)for(let u=0;u<l.count;u++){let x=(l.base+u)*i*3;for(let m=0;m<i*3;m++)r[x+m]+=o*u}return{a:c,ids:r,groups:h,stride:o,triangles:i}}function xn(s,t,n){let e=[];for(let o of[lt,wt,w0]){let{a:i,ids:c,groups:r,stride:h,triangles:f}=ys(n.filter(x=>x.type===o),o),a=t(i.byteLength),l=t(c.byteLength),u=t(Math.max(1,...r.map(x=>x.count*h))*s.point_size());new Float32Array(s.memory.buffer,a,i.length).set(i),new Uint32Array(s.memory.buffer,l,c.length).set(c);for(let x of r)x.v=a+x.base*h*36,x.ii=l+x.base*f*12,x.material=o===lt?1:o===wt?3:0,x.scratch=u,x.elements=f*3*x.count,x.limit=o===lt?2140:o===wt?3610:1150,e.push(x)}return e}function u1(s){return"#"+s.toString(16).padStart(6,"0")}var x1=(s,t)=>typeof OffscreenCanvas<"u"?new OffscreenCanvas(s,t):Object.assign(document.createElement("canvas"),{width:s,height:t});async function mn(){let s=Uint8Array.from(atob("AGFzbQEAAAABMQdgAn9/AGAFfX19fX0Bf2AAAX9gBH9/f38AYAV/f39/fwBgA39/fwBgBn9/f39/fwADDAsAAQICAwQEBAUEBgQFAXABAQEFAwEAFAYJAX8BQYCAwAALB1YJBm1lbW9yeQIABnN1cnZleQAACG9jY2x1ZGVkAAEEYmFzZQACCnBvaW50X3NpemUAAwd0ZXh0dXJlAAQFYmVnaW4ABQZyZW5kZXIABgZyZWxpZWYACgrZRguLBAYCfwJ9BX8CfQN/CX1BACECQQAgADYCgIDAgABBACABQQAgAUGPBEkbIgM2AoSAwIAAAkAgA0UNAANAIAJBlAFsIgFBnIDAgABqIAAqAoAJIAAqAgAiBJNDAAAAP5QiBTgCACABQZCAwIAAaiIGIAUgBJI4AgAgAUGYgMCAAGogACoCCCAFkzgCACABQaSAwIAAaiEHQQAhCEEAIQlBACEKIAAqAgQiCyEMA0AgACAJQQN2QaDKAGwgCEEDcUGgAmxqaiENQQAhDiAAIApBA3RBGHFBJGxqIApBAXQiD0EYcUGkCWxqKgIEIgUhBANAIAUgDSAOaiIBQQRqKgIAIhCXIAFBKGoqAgAiEZcgAUHMAGoqAgAiEpcgAUHwAGoqAgAiE5cgAUGUAWoqAgAiFJcgAUG4AWoqAgAiFZcgAUHcAWoqAgAiFpcgAUGAAmoqAgAiF5cgAUGkAmoqAgAiGJchBSAEIBCWIBGWIBKWIBOWIBSWIBWWIBaWIBeWIBiWIQQgDkGkCWoiDkHE0wBHDQALIAcgD0ECdGoiASAEOAIAIAFBBGogBTgCACAIQQFqIQggCUECaiEJIAsgBZchCyAMIASWIQwgCkEBaiIKQRBHDQALIAYgCyAMk0MAAAA/lDgCECAGIAsgDJJDAAAAP5Q4AgQgAEGksgJqIQAgAkEBaiICIANHDQALCwvfBwoDfwp9AX8BfQF/BH0BfwN9DX8Be0EAIQUCQEEAKAKo4MSAACIGRQ0AQQAhBSACQQAoAqzgxIAAIgcqAgiTIQggASAHKgIEkyEJIAAgByoCAJMhCkEAKgK84MSAACELQQAqArjgxIAAIQwgBIwhDSADjCEOIAcqAiwhDyAHKgIoIRAgByoCJCERQQAoArTgxIAAIhKyIRNBACgCsODEgAAiFLIhFUMAAAAAIRZDAAAAACEXQwAAAAAhGEEAIRkDQCAQIAQgDSAZQQJxGyAJkiIClCARIAMgDiAZQQFxGyAKkiIBlJIgDyAOIAMgGUEESRsgCJIiAJSSIhpDAABIQl0NASAXIAsgByoCMEMAAIA/IBqVIhqUIhsgByoCHCAClCAHKgIYIAGUkiAHKgIgIACUkpSTIhyXIRcgFiAbIAcqAhAgApQgByoCDCABlJIgByoCFCAAlJKUIAySIgKXIRYgEyAcliETIBUgApYhFSAYIBqXIRggGUEBaiIZQQhHDQALQQEhHQJAIBP8ACIHQQIgB0ECShtBfmpBA3YiHiAX/ABBAmoiByASQX9qIBIgB0obQQhtIh9KDQAgGEMzM5M/lCECIBb8AEECaiIHIBRBf2ogFCAHShtBCG0iICAV/AAiB0ECIAdBAkobQX5qQQN2IiEgICAhShsgIWtBAWohIiAhQQN0ISMgBkECdCEkIBJBeGohJSAUQXhqISYgISAGIB5sakECdEHA4MSAAGohJ0EAIR1BACgCwODMgAAhKANAAkAgISAgSg0AICggHkEDdCIHICUgByAlSBsgFGxBAnRqISkgIyEFICchByAiIRIDQAJAIAcqAgAiASACYA0AICkgBSAmIAUgJkgbQQJ0aiIGKgIAIAJdDQQgByAG/QAAACAG/QAAEP3qASAGIBRBAnQiGWoiBv0AAAAgBv0AABD96gH96gEgBiAZaiIG/QAAACAG/QAAEP3qAf3qASAGIBlqIgb9AAAAIAb9AAAQ/eoB/eoBIAYgGWoiBv0AAAAgBv0AABD96gH96gEgBiAZaiIG/QAAACAG/QAAEP3qAf3qASAGIBlqIgb9AAAAIAb9AAAQ/eoB/eoBIAYgGWoiGf0AAAAgGf0AABD96gH96gEiKiAqICr9DQgJCgsMDQ4PAAECAwQFBgf96gEiKiAqICr9DQQFBgcAAQIDDA0ODwgJCgv96gH9HwAiATgCAAsgASACYEUNAyAFQQhqIQUgB0EEaiEHIBJBf2oiEg0ACwsgJyAkaiEnIB4gH04hHSAeIB9HIQcgHkEBaiEeIAcNAAsLIB1BAXEhBQsgBQsIAEGA48yAAAsEAEEwC5UCAwJ9An8CeyAAQThsIAFBA3RqIgFB1ODMgABqIAM2AgAgAUHQ4MyAAGogAjYCAAJAIABBAUoNACADRQ0AQzSAtztDZRniOyAAGyEEQwAABkNDAAAXQyAAGyEFIAMgA2wiAUEBIAFBAUsbIQZBACEHAkAgAUEESQ0AIAT9EyEIIAX9EyEJIAZBfHEiByEDIAIhAANAIAAgAP0AAgBBCP2tAf0M/wAAAP8AAAD/AAAA/wAAAP1O/fsBIAn95QEgCP3mAf0LAgAgAEEQaiEAIANBfGoiAw0ACyABIAdGDQELIAYgB2shAyACIAdBAnRqIQADQCAAIAAtAAGzIAWTIASUOAIAIABBBGohACADQX9qIgMNAAsLC+MBAQJ/QQAgAkEHakEIbSIFNgKo4MSAAEEAQQA2AujizIAAIANBB2pBCG0hBgJAAkACQCACQQhIDQAgA0EISA0AIAYgBWwiBUGBgAJJDQELQQBBADYCqODEgAAMAQtBwODEgABBACAFQQJ0/AsAC0EAIAA2AuzizIAAQQAgBDYCrODEgABBACABNgLA4MyAAEEAIAI2ArDgxIAAQQAgAzYCtODEgABBACACskMAAAA/lDgCuODEgABBACADskMAAAA/lDgCvODEgAAgAUEAIAIgA2xBAnQiAvwLACAAQQAgAvwLAAsnAEEAQQAoAvDizIAAQQFqNgLw4syAACAAIAEgAiADIAQQh4CAgAALnA4IDH8DfQN/AXsGfQF7BX0BeyOAgICAAEHwAGsiBSSAgICAAAJAIANFDQAgBUHoAGpBBGohBiAFQeAAakEEaiEHQQAhCANAIAJBCGooAgAiCUEwbCEKIAEgAkEEaigCACILQTBsaiEMAkAgASACKAIAIg1BMGxqIg4oAixBACgC8OLMgAAiD0YNACAOIAAgDUEkbGogBBCIgICAAAsgASAKaiEKAkAgDCgCLCAPRg0AIAwgACALQSRsaiAEEIiAgIAACwJAIAooAiwgD0YNACAKIAAgCUEkbGogBBCIgICAAAsCQCAMKAIoIgkgDigCKCILcSAKKAIoIg1xDQACQAJAIAQNAAJAIAkgC3IgDXJBAXEiEA0AIAoqAgQgDioCBCIRkyAMKgIAIA4qAgAiEpOUIAwqAgQgEZMgCioCACASk5RgDQMLAkAgDCoCJCIRQwAAgD9eIA4qAiQiEkMAAIA/XmogCioCJCITQwAAgD9eaiIUQQFNDQBBAiEUDAILAkAgFEUNAEEBIRQMAgsCQCARIBKSIBOSIhFDpptEPF9FDQBBACEUDAILQQFBAyARQ2Q7P0BgGyEUDAELIAkgC3IgDXJBAXEhECAOKgIk/AAhFAsCQCAQDQAgDiAMIAogBCAUEImAgIAADAELAkACQCALQQFxRQ0AIAUgDjYCaEEAIQsgBUHgAGohEEEBIRUgBiEWDAELIAUgDjYCYEEBIQtBACEVIAVB6ABqIRYgByEQCyAWIBAgCUEBcSIOGyAMNgIAIAVB6ABqIBUgDmoiDEECdGogBUHgAGogCyAOQQFzakECdGogDUEBcSIOGyAKNgIAAkAgDCAOakEBRw0AIAX9DLgeBT4AAAAAAAAAAAAAAAAiFyAFKAJgIgoqAgxDAACAPyAKKgIIlSIRlCAFKAJoIgwqAgwiGJNDuB4FPiAMKgIIIhmTIhogESAZk5UiEpQgGJIiG/0gASAKKgIQIBGUIAwqAhAiHJMgEpQgHJIiHf0gAv0LAjggBSAPNgJcIAVBADYCWCAFIAr9AAIYIAz9AAIYIh795QEgEv0T/eYBIB795AH9CwJIIAwqAgAhE0EAKgK44MSAACEfIAoqAgAhICAMKgIEISFBACoCvODEgAAhIiAKKgIEISMgBSAdQ2Mn9kCUOAJAIAUgG0NjJ/ZAlDgCPCAFQePO2IcENgI4IAUgIiAhICMgIpMgEZQgIZMgEpSSQ2Mn9kCUkjgCNCAFIB8gEyAgIB+TIBGUIBOTIBKUkkNjJ/ZAlJI4AjAgBSAXIBggBSgCZCIMKgIMQwAAgD8gDCoCCJUiEZQgGJMgGiARIBmTlSISlJIiGP0gASAcIAwqAhAgEZQgHJMgEpSSIhz9IAL9CwIIIAUgDzYCLCAFQQA2AiggBSAeIAz9AAIYIB795QEgEv0T/eYB/eQB/QsCGCAFICIgISAMKgIEICKTIBGUICGTIBKUkkNjJ/ZAlJI4AgQgBSAfIBMgDCoCACAfkyARlCATkyASlJJDYyf2QJSSOAIAIAVB487YhwQ2AgggBSAcQ2Mn9kCUOAIQIAUgGENjJ/ZAlDgCDCAFQTBqIAogDCAEIBQQiYCAgAAgBUEwaiAFIAwgBCAUEImAgIAADAELIAX9DLgeBT4AAAAAAAAAAAAAAAAiHiAFKAJgIgwqAgxDAACAPyAMKgIIlSIRlCIYIAUoAmgiCioCDCITk0O4HgU+IAoqAggiEpMgESASk5UiEpQgE5IiHP0gASAMKgIQIBGUIhkgCioCECITkyASlCATkiIa/SAC/QsCOCAFIA82AlwgBUEANgJYIAUgDP0AAhgiFyAK/QACGCIk/eUBIBL9E/3mASAk/eQB/QsCSCAKKgIAISFBACoCuODEgAAhEyAMKgIAIRsgCioCBCEiQQAqArzgxIAAIR8gDCoCBCEdIAUgGkNjJ/ZAlDgCQCAFIBxDYyf2QJQ4AjwgBUHjztiHBDYCOCAFIB8gIiAdIB+TIBGUIhwgIpMgEpSSQ2Mn9kCUkjgCNCAFIBMgISAbIBOTIBGUIiIgIZMgEpSSQ2Mn9kCUkjgCMCAFIB4gGCAFKAJsIgoqAgwiEpNDuB4FPiAKKgIIIiGTIBEgIZOVIhGUIBKSIhL9IAEgGSAKKgIQIiGTIBGUICGSIiH9IAL9CwIIIAUgDzYCLCAFQQA2AiggBSAXIAr9AAIYIh795QEgEf0T/eYBIB795AH9CwIYIAUgHyAcIAoqAgQiGJMgEZQgGJJDYyf2QJSSOAIEIAUgEyAiIAoqAgAiH5MgEZQgH5JDYyf2QJSSOAIAIAVB487YhwQ2AgggBSAhQ2Mn9kCUOAIQIAUgEkNjJ/ZAlDgCDCAFQTBqIAUgDCAEIBQQiYCAgAALIAJBDGohAiAIQQNqIgggA0kNAAsLIAVB8ABqJICAgIAAC4QFBAF/C30DfwJ7IABBACgC8OLMgAA2AixBACgCrODEgAAiAyoCLCEEIAMqAighBSADKgIkIQYgAyoCICEHIAMqAhwhCCADKgIYIQkgACADKgIQIAEqAgQgAyoCBJMiCpQgAyoCDCABKgIAIAMqAgCTIguUkiADKgIUIAEqAgggAyoCCJMiDJSSIAMqAjAiDZQiDjgCACAAIAggCpQgCSALlJIgByAMlJIgDYyUIgc4AgQgACAOQQAqArjgxIAAIgggBSAKlCAGIAuUkiAEIAyUkiIKjCILlF1BAXQgCkO4HgU+XSIPciAOIAggCpReQQJ0ciAHQQAqArzgxIAAIgUgCpReQQR0ciAHIAUgC5RdQQN0ciAKIAMqAjQiC0M9Cpc/lF5BBXRyNgIoQwAAAAAhBEMAAAAAQwAAgD9DAAAAACAKIAtD16OwP5SVIgtDAACAP15BAXEiEBsgC0MAAAAAXSIRGyIMIAwgCyAQGyARGyILQ1yPQr+UQ65H4T+SIAuUIQtD4XqUPiEMAkACQAJAIAJBfmoOAgEAAgsgASoCIEMAAIBBXQ0BQwrXIz8hDAsgAyoCOCAMlCEECyABKgIgIQYgA/1dAjwhEiAB/V0CFCETIAMqAkQhCSABKgIcIQwgAP0MAAAAAAAAAAAAAAAAAAAAACAK/SAAIAEqAgwiDf0gASABKgIQIASSIgT9IAL9CwIIIAAgEyASIBP95QEgC/0T/eYB/eQBIAwgCSAMkyALlJL9IAIgBv0gA/0LAhgCQCAPDQAgAEMAAIA/IAqVIgo4AgggACAEIAqUOAIQIAAgDSAKlDgCDCAAIAogB5QgBZI4AgQgACAKIA6UIAiSOAIACwuwHxEFfwF9A38BfQJ/CX0CewF9CXsBfwJ9AX8EfQR/AX0HfwF9AkBBACgCtODEgAAiBSAAIAEgACoCBCABKgIEXiIGGyIHIAIgByoCBCACKgIEXiIIGyIJKgIEIgpDAAAAv5KN/AAiCyAFIAtIGyIMIAIgByAIGyICIAEgACAGGyIBIAEqAgQgAioCBF4iBxsiDSoCBCIOQwAAAL+SjfwAIgBBACAAQQBKGyIPTA0AIAEgAiAHGyIQKgIAIhEgDSoCACISkyITIAogDpMiFJQgECoCBCIVIA6TIhYgCSoCACIXIBKTIhiUkyIZi0OuR2E9XQ0AIAn9AAIYIA39AAIYIhr95QEiG0MAAIA/IBmVIhwgE5T9EyId/eYBIBD9AAIYIBr95QEiHiAcIBiMlP0TIh/95gH95AEhICAJ/QACCCIhIA39AAIIIhr95QEiIiAd/eYBIBD9AAIIIiMgGv3lASIkIB/95gH95AEhJSAbIBwgFoyU/RMiH/3mASAeIBwgFJT9EyIb/eYB/eQBIR0gIiAf/eYBICQgG/3mAf3kASEeQwAAWEJDAAA0QkMAAKJCIANBA0YbIANBAUYbQQAoAqzgxIAAIgIqAjAgIyAa/eQBICH95AH9HwCUlSIcQwAA4D9eIBxDmplpQF5qIBxDMzPzQF5qIBxDAABoQV5qIBxDAADwQV5qIBxDAAB4Ql5qIQAgDyAMIBVDAAAAv5KN/AAiASAMIAFJGyAPIAFKGyEmIBggFJUhJwJAIAMNACAXIBGTIAogFZOVIShBBCAEQQFGIARBAkYiBhtBOGwgAEEDdCIBaiIHQdTgzIAAaigCACILQX9qIQMgB0HQ4MyAAGooAgAhKSALsiEUQwAAAD8gDpMhKkMAAAA/IBKTISsgEyAWlSEsQwAAgD8gAioCNCIKlSEXIApDZmYmP5QhLSAAQQQgAEEESRtBA3QiAEHE4syAAGooAgAiLkF/aiEvIAFBiOHMgABqKAIAITAgAEHA4syAAGooAgAhMSAuQQVssiEyQQAoAuzizIAAITNBACgCwODMgAAhNEEAKAKw4MSAACE1QQEhAQNAAkAgJiAMIAFBAXEiNhsiNyAPICYgNhsiOEwNAP0MAAAAAAAAAAAAAAAAAAAAACIhIDiyQwAAAD+SIgogDpMgJ5QgEpIiHP0gACAKIA0gECA2GyIBKgIEkyAsICggNhsiCpQgASoCAJIiE/0gASAhIBP9IAAgHP0gASAZQwAAAABeIgEbISIgISAnIAogARv9IAAgCiAnIAEb/SABISMgNSA4bCE5A0ACQCAi/QwAAAC/AAAAvwAAAL8AAAC//eQB/Wf9+AEiGv0bACIBQQAgAUEAShsiASA1IBr9GwEiACA1IABIGyIATg0AICAgKiA4spL9EyIa/eYBIB0gKyABs5L9EyIf/eYBIA39AAIY/eQB/eQBIRsgJSAa/eYBIB4gH/3mASAN/QACCP3kAf3kASEaIDUgOGwiByABaiECIAcgAGohByAzIAEgOWpBAnQiAWohACA0IAFqIQEDQAJAIBr9HwAiHCABKgIAXw0AICkgIUMAAIA/IByVIgogGv0fAZQiFiAUlP0gACAKIBr9HwKMlCIYIBSU/SAB/Wj9+AEiH/0bASADcSALbCAf/RsAIANxakECdCIIaigCACIJviETIAogF5QiEUMAAKC/lEMAAIA/kiIVQwAAAABdIQUCQAJAIARBA0YNACAJQQh2Qf8BcUGCf2qyQxe30TqUIBMgBhshEwwBCyAwIAhqKgIAIBOTQwAAgD9DAAAAACAb/R8DIjogOkMAAAAAXRsiOiA6QwAAgD9eG5QgE5IhEwtDAAAAACAVIAUbIRUCQCAGDQAgCkMAALBBYA0AIApDC7wyuZRDj8J1O5IgMSAvIBggMpSO/ABxIC5sQQJ0aiAvIBYgMpSO/ABxQQJ0ai0AAUHzfmqylCATkiETC0PNzEw9IBMgFZRDAACAP5IiEyATQ83MTD1dG/0TIBv95gH9+AEiHyAf/YUBIh8gH/1m/RsAIQUCQAJAIAogLV9FDQAgBUGAgIB4ciEFDAELIAVB////B3FDAAAAAEMAAIA/QwAAAABDPQo3QCARQz0KN0CUkyIKQwAAgD9eQQFxIgUbIApDAAAAAF0iCBsiEyATIAogBRsgCBtDAAB/Q5T8AEEYdHIhBQsgASAcOAIAIAAgBTYCAAsgAEEEaiEAIAFBBGohASAdIBv95AEhGyAeIBr95AEhGiACQQFqIgIgB0gNAAsLICIgI/3kASEiIDkgNWohOSA4QQFqIjggN0cNAAsLQQAhASA2DQAMAgsLAkAgA0EBRw0AIBcgEZMgCiAVk5UhOkMAAAA/IA6TIS1DAAAAPyASkyEyIBMgFpUhKkMAAIA/IAIqAjQiCpUhGCAKQ2ZmJj+UIREgAEEDdCIBQcThzIAAaigCACIGQX9qIQMgAUHA4cyAAGooAgAhCCAGsiITjCEUQQAoAuzizIAAITBBACgCwODMgAAhMUEAKAKw4MSAACEJIARBEEghC0EBIQEDQAJAICYgDCABQQFxIjUbIi4gDyAmIDUbIgRMDQD9DAAAAAAAAAAAAAAAAAAAAAAiISAEskMAAAA/kiIKIA6TICeUIBKSIhz9IAAgCiANIBAgNRsiASoCBJMgKiA6IDUbIgqUIAEqAgCSIhX9IAEgISAV/SAAIBz9IAEgGUMAAAAAXiIBGyEiICEgJyAKIAEb/SAAIAogJyABG/0gASEjIAkgBGwhLwNAAkAgIv0MAAAAvwAAAL8AAAC/AAAAv/3kAf1n/fgBIhr9GwAiAUEAIAFBAEobIgEgCSAa/RsBIgAgCSAASBsiAE4NACAgIC0gBLKS/RMiGv3mASAdIDIgAbOS/RMiH/3mASAN/QACGP3kAf3kASEbICUgGv3mASAeIB/95gEgDf0AAgj95AH95AEhGiAJIARsIgcgAWohAiAHIABqIQcgMCABIC9qQQJ0IgFqIQAgMSABaiEBA0ACQCAa/R8AIgogASoCAF8NACAIICFDAACAPyAKlSIcIBOUIBr9HwGU/SAAIBr9HwIgFJQgHJT9IAH9aP34ASIf/RsBIANxIAZsQQJ0aiAf/RsAIANxQQJ0aigCACIFQX9KDQBDAAAAACAcIBiUIhZDAACgv5RDAACAP5IiFSAVQwAAAABdGyEVAkACQCALDQBDAACAP0MAAAAAIAVBCHZB/wFxQfV+arJDWDm0PJQiFyAXQwAAAABdGyIXIBdDAACAP14bQ3sULj+UIAVB/wFxQYB/arJD0ETYOpSSIBWU/RP9DAAAdEMAAH9DAAB/QwAAAAAgG/3lAf3mASAb/eQBIR8MAQsgFUMnoIk7lP0TIAVB////B3H9Ef2JAf2pAf37Af3mAUMAAIA/IBWT/RP95AEgG/3mASEfCyAf/fgBIh8gH/2FASIfIB/9Zv0bACEFAkACQCAcIBFfRQ0AIAVBgICAeHIhBQwBCyAFQf///wdxQwAAAABDAACAP0MAAAAAQz0KN0AgFkM9CjdAlJMiHEMAAIA/XkEBcSIFGyAcQwAAAABdIikbIhUgFSAcIAUbICkbQwAAf0OU/ABBGHRyIQULIAEgCjgCACAAIAU2AgALIABBBGohACABQQRqIQEgHSAb/eQBIRsgHiAa/eQBIRogAkEBaiICIAdIDQALCyAiICP95AEhIiAvIAlqIS8gBEEBaiIEIC5HDQALC0EAIQEgNQ0ADAILCyADQQJGIgEgBEEPSnIhCCAXIBGTIAogFZOVITogA0EDRiAEQRBIcSEJQeABQagBIAEbIABBA3RqIgFB1ODMgABqKAIAIgZBf2ohCyAGQQJ1IgBBAyAEQQJ1a2whKSAAIARBA3FsIS8gAUHQ4MyAAGooAgAhBCAGsiIVjCEXQwAAAD8gDpMhLUMAAAA/IBKTITIgEyAWlSEqQwAAgD8gAioCNCIKlSEWIApDZmYmP5QhGEEAKALs4syAACE4QQAoAsDgzIAAITlBACgCsODEgAAhLkEBIQEDQAJAICYgDCABQQFxIjcbIjUgDyAmIDcbIjBMDQD9DAAAAAAAAAAAAAAAAAAAAAAiISAwskMAAAA/kiIKIA6TICeUIBKSIhz9IAAgCiANIBAgNxsiASoCBJMgKiA6IDcbIgqUIAEqAgCSIhP9IAEgISAT/SAAIBz9IAEgGUMAAAAAXiIBGyEiICEgJyAKIAEb/SAAIAogJyABG/0gASEjIC4gMGwhMQNAAkAgIv0MAAAAvwAAAL8AAAC/AAAAv/3kAf1n/fgBIhr9GwAiAUEAIAFBAEobIgEgLiAa/RsBIgAgLiAASBsiAE4NACAgIC0gMLKS/RMiGv3mASAdIDIgAbOS/RMiH/3mASAN/QACGP3kAf3kASEbICUgGv3mASAeIB/95gEgDf0AAgj95AH95AEhGiAuIDBsIgcgAWohAiAHIABqIQMgOCABIDFqQQJ0IgFqIQAgOSABaiEBA0ACQCAa/R8AIgogASoCAF8NAEMAAIA/IAqVIhwgGv0fApQhEyAcIBr9HwGUIRQCQAJAIAlFDQAgKSATjiATk0MQWHk+lEMIrHw+kiAVlPwAaiEHIC8gFCAUjpNDEFh5PpRD9P1UO5IgFZT8AGohBQwBCyAhIBQgFZT9IAAgEyAXlP0gAf1o/fgBIh/9GwEgC3EhByAf/RsAIAtxIQULQwAAAAAgHCAWlCIUQwAAoL+UQwAAgD+SIhMgE0MAAAAAXRshEyAEIAcgBmxBAnRqIAVBAnRqKAIAIQcCQAJAIAhFDQBDAACAP0MAAAAAIAdBCHZB/wFxQfV+arJDWDm0PJQiESARQwAAAABdGyIRIBFDAACAP14bQ3sULj+UIAdB/wFxQYB/arJD0ETYOpSSIBOU/RP9DAAAdEMAAH9DAAB/QwAAAAAgG/3lAf3mASAb/eQBIR8MAQsgE0M7x4A7lP0TIAdB////B3H9Ef2JAf2pAf37Af3mAUMAAIA/IBOT/RP95AEgG/3mASEfCyAf/fgBIh8gH/2FASIfIB/9Zv0bACEHAkACQCAcIBhfRQ0AIAdBgICAeHIhBwwBCyAHQf///wdxQwAAAABDAACAP0MAAAAAQz0KN0AgFEM9CjdAlJMiHEMAAIA/XkEBcSIHGyAcQwAAAABdIgUbIhMgEyAcIAcbIAUbQwAAf0OU/ABBGHRyIQcLIAEgCjgCACAAIAc2AgALIABBBGohACABQQRqIQEgHSAb/eQBIRsgHiAa/eQBIRogAkEBaiICIANIDQALCyAiICP95AEhIiAxIC5qITEgMEEBaiIwIDVHDQALC0EAIQEgNw0ACwsL4AMEAn8DfQN/An1BAEEAKALw4syAAEEBajYC8OLMgABBAEEAKALo4syAAEEBaiIGNgLo4syAACAAQQAoAoCAwIAAa0GksgJuIQcCQAJAAkAgBkEKSQ0AQQAoAqjgxIAARQ0AIAdBACgChIDAgABPDQAgB0GUAWwiB0GQgMCAAGoqAgAiCCAHQZSAwIAAaioCACAHQZiAwIAAaioCACIJIAdBnIDAgABqKgIAIgogB0GggMCAAGoqAgBDzcxMPZIQgYCAgAAhCwJAIANBmQNJDQAgCw0AIAVFDQIgB0GkgMCAAGohDCAKQwAAgD6UIQogBSEHA0BBASAHaCIGdEEAIAogBkEBdEEGcUF9arKUIAiSIAwgBkEDdGoiDUEEaioCACIOIA0qAgAiD5JDAAAAP5QgCSAKIAZBAXZBDnFBfWqylJMgCiAOIA+TQwAAAD+UQ83MTD2SEIGAgIAAGyAFcyEFIAdBf2ogB3EiBw0ACwsgCw0BCyAFRQ0AIAVB//8DRg0BA0AgACABIAIgBCAFaCIHQQJ0aigCACIGQQJ0aiAEIAUgB3ZBf3NoIAdqIgdBAnRqKAIAIAZrQQAQh4CAgABBfyAHdCAFcSIFDQALCw8LIAAgASACIANBABCHgICAAAs="),n=>n.charCodeAt(0)),{instance:t}=await WebAssembly.instantiate(s);return t.exports}var O0=class{constructor(t,n){this.canvas=t,this.g=t.getContext("2d",{alpha:!1,desynchronized:!0}),this.layer=x1(1,1),this.ctx=this.layer.getContext("2d"),this.api=n,this.point={},this.projected={},this.items=[],this.mem=n.memory}init(t,n,e){let{api:o}=this,{info:i,world:c,shade:r,maps:h}=t;this.info=i,this.world=c,this.pilot=new f0(n,e),this.leader=new f0(1,e),this.lead={},this.smoke=P1(),this.drift=new T0(i.id),this.fleck=u1(X1[i.id]);let f=this.puff=x1(32,32),a=f.getContext("2d"),l=a.createRadialGradient(16,16,0,16,16,16);l.addColorStop(0,"#ffde6b"),l.addColorStop(.55,"#ff913183"),l.addColorStop(1,"#ff481000"),a.fillStyle=l,a.fillRect(0,0,32,32),this.sky=t.sky,this.skyColor=u1(i.zenith),this.mist=u1(i.haze),this.horizon=[.492,.418,.441,.585,.545,.57,.401,.503][i.id],this.lights=i.sun,this.tint=i.id===7?"#c3e2ff":"#f9f5ff";let u=o.base(),x=d=>{let g=u;return u+=d+15&-16,u>o.memory.buffer.byteLength&&o.memory.grow(Math.ceil((u-o.memory.buffer.byteLength)/65536)),g},m=t.mesh||I0(c.relief,r),y=Y1(t);un(o,x,m,t.photo,i,c.water,this),this.tiles=new k0(m.patches,m.xyz,{orderOnly:!0}),this.objects=xn(o,x,t.features),this.bridges=J1(o,x,y);let M=x1(1024,1024),p=M.getContext("2d",{willReadFrequently:!0});p.globalCompositeOperation="copy",p.imageSmoothingQuality="high";let b=0;for(let d of[0,1,4,5,3]){let g=h[d];for(let z=0;z<=6;z++){let I=1024>>z;p.drawImage(g,0,0,I,I);let L=x(I*I*4);new Uint8Array(o.memory.buffer,L,I*I*4).set(p.getImageData(0,0,I,I).data),o.texture(b,z,L,I)}b++}M.width=M.height=1,this.eye=x(72),this.color=u,this.w=this.h=0}resize(t,n){if(this.w===t&&this.h===n)return;this.w=this.canvas.width=this.layer.width=t,this.h=this.canvas.height=this.layer.height=n,this.depth=this.color+t*n*4;let e=this.depth+t*n*4,{mem:o}=this;e>o.buffer.byteLength&&o.grow(Math.ceil((e-o.buffer.byteLength)/65536)),this.view=new Float32Array(o.buffer,this.eye,18),this.z=new Float32Array(o.buffer,this.depth,t*n),this.frame=new ImageData(new Uint8ClampedArray(o.buffer,this.color,t*n*4),t,n)}backdrop(t,n){let e=this.w,o=this.h,i=this.g,c=t.focal*o,r=this.info.id,h=K(t.pitch,-1.3,1.3),a=r===3||r===5?1.6:r===2?1.19:1.045,l=1/Math.max(.78,Math.cos(h)),u=Math.PI*c*l,x=c/a*l,m=this.horizon+.055*(n.y-this.world.lz.y)/this.world.site.drop,y=Math.atan2(Math.sin(t.yaw),Math.cos(t.yaw)),M=u*(.5+y/Math.PI),p=x*(1-m-a*h);i.fillStyle=t.pitch<-.5?this.mist:this.skyColor,i.fillRect(0,0,e,o),i.save(),i.translate(e*.5,o*.5),i.rotate(-t.bank),i.drawImage(this.sky,-M,-p,u+.5,x),i.scale(-1,1),M<Math.max(e,o)&&i.drawImage(this.sky,M,-p,u+.75,x),u-M<Math.max(e,o)&&i.drawImage(this.sky,M-u*2,-p,u+.75,x),i.scale(-1,1);let b=i.createLinearGradient(0,x*.57-p,0,x*.969-p);if(b.addColorStop(0,this.mist+"00"),b.addColorStop(1,this.mist),i.fillStyle=b,i.fillRect(-2*e,x*.57-p,e*4,o*3+x),p<.75*o){let d=i.createLinearGradient(0,-p,0,x*.152-p);d.addColorStop(0,this.skyColor),d.addColorStop(1,this.skyColor+"00"),i.fillStyle=d,i.fillRect(-e,-p-1,e*2,x*.154)}i.restore()}drawObjects(t,n,e=0,o=1/0){let{api:i}=this;for(let c of t){let r=c.x-n.x,h=c.y-n.y,f=c.z-n.z,a=v0(c,r,h,f);a<e||a>=o||a>c.limit||!Y0(c,n,r,h,f,0)||a>90&&i.occluded(c.x,c.y,c.z,Math.max(c.rx,c.rz)+.06,c.ry+.06)||i.render(c.v,c.scratch,c.ii,c.elements,c.material)}}draw(t,n,e,o,i,c,r){this.resize(e,o);let{g:h,api:f,view:a,tiles:l,info:u}=this;a[0]=n.x,a[1]=n.y,a[2]=n.z,a[3]=n.rx,a[4]=n.ry,a[5]=n.rz,a[6]=n.ux,a[7]=n.uy,a[8]=n.uz,a[9]=n.fx,a[10]=n.fy,a[11]=n.fz,a[12]=o*n.focal,a[13]=6150,a[14]=i,a[15]=u.haze>>>16,a[16]=u.haze>>8&255,a[17]=u.haze&255,l.refresh(n),f.begin(this.color,this.depth,e,o,this.eye),this.drawObjects(this.bridges,n,0,125);for(let m of l.order){if(!m.mask)continue;let y=this.indices[m.key];f.relief(m.v,this.scratch,y.addr,y.n,y.spans,m.mask)}this.drawObjects(this.bridges,n,125),this.drawObjects(this.objects,n),this.backdrop(n,t),this.ctx.putImageData(this.frame,0,0),h.drawImage(this.layer,0,0),this.paintLanding(t,n),this.drawDrift(t,n,i);let x=E1(this.track||this.world.guide,t,r,this.lead);x&&this.drawLeader(x,n,i),this.pilot.draw(h,t,n,e,o,i,c)}drawDrift(t,n,e){let{g:o,h:i,w:c,z:r,drift:h}=this,f=h.sample(t,n,e,i,c),a=h.points;if(f){o.save(),o.strokeStyle=this.fleck,o.lineCap="round";for(let l=0;l<f;l+=7){let u=a[l],x=a[l+1];if(r[(x|0)*c+(u|0)]*a[l+2]>1.001)continue;let m=a[l+3]*.37,y=a[l+4]*.37;o.globalAlpha=a[l+6]*.58,o.lineWidth=a[l+5],o.beginPath(),o.moveTo(u-m,x-y),o.lineTo(u+m,x+y),o.stroke()}o.restore()}}projectVisible(t,n){let e=Nt(n,t.x,t.y,t.z,this.w,this.h,this.projected);if(e.d<1||e.x<0||e.x>=this.w||e.y<0||e.y>=this.h)return!1;let o=this.z[(e.y|0)*this.w+(e.x|0)];return o<=0||o*e.d<=1.001}drawLeader(t,n,e){let{g:o,w:i,h:c}=this,r=this.projected,h=L1(this.track||this.world.guide,t,this.smoke);for(let f=h-1;f>=0;f--){let a=this.smoke[f];if(!this.projectVisible(a,n))continue;let l=a.size*c*n.focal/r.d;o.globalAlpha=a.alpha*w((r.d-2)/6),o.drawImage(this.puff,r.x-l,r.y-l,2*l,2*l)}this.projectVisible(t,n)&&(o.globalAlpha=t.opacity,this.leader.draw(o,t,n,i,c,e,!1)),o.globalAlpha=1}paintLanding(t,n){let{lz:e}=this.world,o=this.w,i=this.h,c=this.g,r=Nt(n,e.x,e.y+.088,e.z,o,i,this.projected);if(r.d<1||r.d>3850||r.x<-.5*o||r.x>o*1.5||r.y<-.7*i||r.y>1.6*i)return;let h=this.z[K(r.y|0,0,i-1)*o+K(r.x|0,0,o-1)];if(h>0&&1/h<r.d-22)return;let f=n.focal*i/r.d;c.save(),c.translate(r.x,r.y),c.rotate(-n.bank),c.scale(f,f*K((n.y-e.y)/r.d,.02,1.25)),c.fillStyle="#ef5522",c.strokeStyle="#fff",c.lineWidth=2,c.beginPath(),c.arc(0,0,9,0,Math.PI*2),c.fill(),c.stroke(),c.beginPath(),c.arc(0,0,20,0,Math.PI*2),c.stroke(),c.fillStyle="#fff";for(let a=0;a<4;a++)c.fillRect(-1,45,2,16),c.rotate(Math.PI*.5);c.restore()}dispose(){this.pilot?.dispose(),this.leader?.dispose(),this.layer.width=1,this.world=null}};postMessage({kind:"ready"});var Gt=null,m1=null,U0=0,p1=null,pn=s=>{if(s)for(let t of Object.values(s))t?.close?.()};onmessage=async s=>{let t=s.data,{gen:n,kind:e}=t;try{if(e==="setup"){U0=n;let o=Z1(t.id,t.dem,t.shade),i=K1(o.features);o.world.guide=t.guide,o.world.slot=t.id===1&&!!t.slot;let c={gen:n,kind:"data",rows:i},r=[i.buffer];if(t.raster){let h=Gt?.api||await mn();if(n!==U0)return;Gt?.sky?.close?.(),Gt?.dispose(),m1??(m1=new OffscreenCanvas(1,1)),pn(p1),p1=t.sprites,(Gt=new O0(m1,h)).init({...o,maps:t.maps,sky:t.sky},t.kit,p1),pn(t.maps)}else c.photo=o.photo,c.mesh=o.mesh,r.push(o.photo.buffer,o.mesh.xyz.buffer,o.mesh.attrs.buffer);postMessage(c,r)}else if(e==="track"&&n===U0&&Gt)Gt.track=t.track;else if(e==="frame"&&n===U0){let o=performance.now();Gt.draw(t.p,t.c,t.w,t.h,t.t,t.first,t.guide);let i=m1.transferToImageBitmap();postMessage({kind:"frame",gen:n,image:i,number:t.number,ms:performance.now()-o},[i])}}catch(o){postMessage({kind:"error",gen:n,message:o.message,stack:o.stack})}};})();
`],{type:"application/javascript"}));let t=this.worker=new Worker(this.workerUrl);t.onmessage=e=>{if(this.worker!==t){e.data?.image?.close?.();return}this.revoke(),e.data.kind!=="ready"&&this.message(e.data)},t.onerror=t.onmessageerror=e=>{this.worker===t&&(e.preventDefault?.(),this.reject||this.scenery>=0?this.fail(e.message||"Worker unavailable"):this.stopWorker())}}catch{this.stopWorker()}this.resize()}}revoke(){this.workerUrl&&URL.revokeObjectURL(this.workerUrl),this.workerUrl=null}stopWorker(){this.worker?.terminate(),this.worker=null,this.revoke(),this.busy=!1,this.pending=null,this.mail=this.blit=null,this.engine==="worker"&&(this.engine="local",this.canvas=Tf())}async setup(t,e,i,s){let r=this.worker,o=[];if(t.raster){let[a,c,l]=await Promise.all([nb(i),Promise.all(e.map(h=>createImageBitmap(h))),createImageBitmap(s)]);o=[...Object.values(a),...c,l],t.sprites=a,t.maps=c,t.sky=l}if(t.gen!==this.gen||r!==this.worker){for(let a of o)a.close?.();return null}return new Promise((a,c)=>{this.accept=a,this.reject=c,r.postMessage(t,o)})}onLost(t){t||(this.scenery=-1,this.lost=!0,this.error(new Error("WebGL context lost")))}async survey(t,e,i,s,r){let{world:o,shade:a}=await $m(e.site);if(this.gen!==t)return null;o.slot=e.site===1&&!!e.slot,r(34,"\uBE5B\uACFC \uC9C0\uD615\uC744 \uB9DE\uCD94\uB294 \uC911");let[c,l,h]=i?await s:[];if(this.gen!==t)return null;let u,f=o.relief.dem;if(this.worker){let d={kind:"setup",gen:t,id:e.site,slot:o.slot,dem:f,shade:a,guide:i?o.guide:null,kit:e.kit,raster:i},g;try{let x=new Promise((m,p)=>{g=setTimeout(()=>p(Error("Terrain worker timeout")),9e3)});u=await Promise.race([this.setup(d,l,h,c),x])}catch{if(this.gen!==t)return null;this.stopWorker(),this.accept?.(null),this.accept=this.reject=null}finally{clearTimeout(g)}}return this.gen!==t?null:(u||(u=Km(e.site,f,a)),{world:o,shade:a,payload:u})}async load(t,e){this.lost&&(this.dispose(),this.lost=!1),this.init(),this.resize();let i=t.site===1&&!!t.slot;if(this.scenery===t.site&&this.world&&this.world.slot===i&&(this.kit===t.kit||this.viewport))return this.kit!==t.kit&&(this.viewport.pilotAt(t.kit),this.kit=t.kit),this.reset(),this.world;let s=++this.gen;this.scenery=-1;let r=En[t.site],o=!this.viewport,a=o?[...new Set([...xf(t.kit),xf(1)[0]])]:[];Jm(r.sky,a),e(8,"\uC0B0\uC545 \uC9C0\uD615\uC744 \uBD88\uB7EC\uC624\uB294 \uC911");let c=Promise.all([Vl(r.sky),Promise.all(ha.map(Vl)),Promise.all(a.map(async m=>[m,await Vl(m)])).then(Object.fromEntries)]),[l,[h,u,f]]=await Promise.all([this.survey(s,t,o,c,e),c]);if(this.gen!==s||!l)return null;let{world:d,shade:g,payload:x}=l;if(this.world=d,e(71,"\uBE44\uD589 \uC7A5\uBE44\uB97C \uD655\uC778\uD558\uB294 \uC911"),await Sf(),this.gen!==s)return null;if(ef(d,x.features),this.engine!=="worker"){let m={...x,maps:u,world:d,sky:h,info:r,shade:g};if(this.viewport){this.viewport.load(m,t.kit);let p=this.viewport,{renderer:_,lens:y,scene:v}=p;if(_.compileAsync){p.preparing=!0;try{await _.compileAsync(v,y)}finally{p.preparing=!1,p!==this.viewport&&p.dispose()}}}else{this.local?.dispose();let p=await Bm();if(this.gen!==s)return null;this.local=new Bl(this.canvas,p),this.local.init(m,t.kit,f)}}return this.gen!==s?null:(this.scenery=t.site,this.kit=t.kit,this.reset(),e(93,"\uC774\uB959 \uC9C0\uC810\uC744 \uD655\uC778\uD558\uB294 \uC911"),d)}reset(){this.follow.reset(),this.viewport?.follow.reset(),this.resetMetrics(),this.revision++,this.pending=null,this.dirty=!0}setTrack(t){this.viewport?.leader?this.viewport.leader.track=t:this.local?this.local.track=t:this.engine==="worker"&&this.worker&&this.worker.postMessage({kind:"track",gen:this.gen,track:t})}resetMetrics(){this.clock.reset()}snapshot(t){let e=this.stats;for(let i of["x","y","z","v","vx","vy","vz","terrainDistance","yaw","pitch","bank","flare","tuck","phase","phaseTime","time","opening","clearance","rollRate","brake","g"])e[i]=t[i];return e.impact=t.impact,e}draw(t,e,i,s){if(this.scenery<0)return null;let r=performance.now();if(this.dirty=!1,this.engine==="webgl"){let c=this.viewport.draw(t,e,i,s);return this.clock.sample(r,performance.now()-r),this.received++,c}let o=Fs(t,ns(t,s,this.pose),this.eye),a=this.follow.follow(this.world,t,o,e,this.aspect,i.first,i.look,s,i.motion);return this.engine==="local"?(this.local.draw(t,a,this.pw,this.ph,s,i.first,i.guide),this.clock.sample(r,performance.now()-r),this.received++):(this.pending={kind:"frame",gen:this.gen,number:this.revision,p:this.snapshot(t),c:a,w:this.pw,h:this.ph,t:s,first:i.first,guide:i.guide},this.send()),a}send(){if(this.busy||!this.pending||!this.worker)return;let t=this.pending;this.pending=null,this.busy=!0,this.started=performance.now(),this.worker.postMessage(t)}message(t){if(t.kind==="frame"){if(this.busy=!1,this.gen!==t.gen||t.number!==this.revision){t.image.close(),this.send();return}let e=t.image,i=this.canvas;(i.width!==e.width||i.height!==e.height)&&(i.width=e.width,i.height=e.height),this.mail?this.mail.transferFromImageBitmap(e):(this.blit.drawImage(e,0,0),e.close());let s=performance.now();this.clock.sample(s,t.ms),this.received++,this.delay=s-this.started,this.send(),this.present?.(),this.present=null;return}if(this.gen===t.gen){if(t.kind==="error"){this.fail(t.message);return}t.rows&&(t.features=jm(t.rows),t.rows=null),this.accept?.(t),this.accept=this.reject=null}}fail(t){let e=new Error(t);this.reject?(this.reject(e),this.reject=this.accept=null):this.error(e)}async prime(t,e){let i=this.gen;if(this.engine==="worker"){let s=new Promise((r,o)=>{let a=setTimeout(()=>o(Error("Raster startup timed out")),18e3);this.present=()=>{clearTimeout(a),r()}});this.draw(t,0,e,0),await s}else this.draw(t,0,e,0);this.gen===i&&(await Sf(),await Sf())}dispose(){this.gen++,this.scenery=-1,this.revision++,this.worker?.terminate(),this.worker=null,this.revoke(),this.viewport?.preparing||this.viewport?.dispose(),this.viewport=null,this.local?.dispose(),this.local=null,this.engine=null,this.world=null,this.accept?.(null),this.accept=this.reject=null,this.present?.(),this.present=null,this.busy=!1,this.pending=null,this.mail=this.blit=null}};var s1=["KeyA","KeyD","KeyW","KeyS","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"],r1={KeyC:"camera",Digit1:"first",Digit2:"quarter",Escape:"escape",KeyP:"pause",Space:"space",KeyZ:"rewind",KeyT:"pace",KeyR:"retry",KeyM:"mute",KeyH:"hud",KeyF:"expand",KeyE:"deploy",Enter:"enter"},Hs=n=>{n.cancelable&&n.preventDefault()};function ib(n,t=1){let e=Math.pow($((Math.abs(n)-.04)/.96),1.34);return Math.sign(n)*e*(1+(t-1)*(1-Math.min(1,e/.75)**2))}function sb(n,t,e,i){let s=Math.hypot(t,e)||1,r=Math.abs(e),o=i.assist!==!1,c=.12*(o?O((r/s-.8)/.18):0)*O((r-.43)/.34),l=ib($(s+c),i.sensitivity)/s,h=o?O((r-.18)/.3)*(1-O((Math.abs(t)/Math.max(.01,r)-.12)/.14)):0;n.a=$(t*l*(1-h),-1,1),n.b=$(e*l,-1,1)}var Xl=class{constructor(t,e,i,s){this.element=t,this.options=e,this.mode=i,this.action=s,this.stick=document.querySelector("#stick"),this.thumb=document.querySelector("#thumb"),this.look={x:0,y:0,zoom:1},this.keys=new Set,this.touched=matchMedia("(pointer:coarse)").matches||navigator.maxTouchPoints>0,this.analog=this.touched,this.element.classList.toggle("touch",this.touched),this.reset(),t.addEventListener("pointerdown",r=>this.press(r)),addEventListener("pointermove",r=>this.move(r),{passive:!1});for(let r of["pointerup","pointercancel","lostpointercapture"])addEventListener(r,o=>this.release(o));addEventListener("keydown",r=>this.key(r,!0)),addEventListener("keyup",r=>this.key(r,!1)),t.addEventListener("contextmenu",Hs),t.addEventListener("wheel",r=>{(i()==="flying"||i()==="replay")&&!this.options.first&&(Hs(r),this.look.zoom=$(this.look.zoom*Math.exp(r.deltaY*82e-5),.74,2.3))},{passive:!1})}reset(){this.keys.clear(),this.left=this.right=null,this.x=this.y=this.a=this.b=0,this.holdX=this.holdY=0,this.dx=this.dy=this.yaw=this.pitch=0,this.look.x=0,this.look.y=0,this.look.zoom=1,this.spring=!1,this.tilt=!1,this.keyMotion=!1,this.stick.classList.remove("press"),this.stick.style.removeProperty("transform"),this.thumb.style.transform="",this.atStop=!1,this.stick.classList.remove("stop")}key(t,e){let i=t.code;if(!e){this.keys.delete(i);return}if(!(t.ctrlKey||t.altKey||t.metaKey)&&!((i==="Enter"||i==="Space")&&t.target.matches("button:focus-visible,a:focus-visible,input"))&&!(t.target.matches('input[type="range"]')&&s1.includes(i))){if(s1.includes(i)){this.mode()==="flying"&&(Hs(t),this.analog=!1,this.keys.add(i));return}r1[i]&&(Hs(t),t.repeat||this.action(r1[i]))}}press(t){if(t.target.closest("button,a,input,dialog,.modal,[data-no-drag]"))return;let e=this.mode(),i=e==="flying";if(!i&&e!=="replay"&&e!=="ready")return;let s=t.pointerType==="mouse",r=i&&(s&&t.button===0||!s&&t.clientX<innerWidth*.58),o=r?"left":"right";if(this[o]===null){t.pointerType==="touch"&&!this.touched&&(this.touched=!0,this.element.classList.add("touch")),Hs(t);try{this.element.setPointerCapture(t.pointerId)}catch{}if(this[o]=t.pointerId,r){this.analog=!0,this.stick.classList.add("press");let a=this.stick.getBoundingClientRect(),c=a.left+a.width*.5,l=a.top+a.height*.5;this.radius=a.width*.365;let h=Math.hypot(t.clientX-c,t.clientY-l)<a.width*.54;this.cx=h?c:$(t.clientX,24,innerWidth-24),this.cy=h?l:$(t.clientY,24,innerHeight-24),this.stick.style.transform="translate3d("+(this.cx-c)+"px,"+(this.cy-l)+"px,0)",this.updatePointer(t)}else this.sx=t.clientX,this.sy=t.clientY,this.baseYaw=this.look.x,this.basePitch=this.look.y,this.spring=!1}}updatePointer(t){let e=(t.clientX-this.cx)/this.radius,i=(t.clientY-this.cy)/this.radius,s=Math.hypot(e,i)||1,r=$(s)/s;sb(this,e,i,this.options),this.thumb.style.transform="translate3d("+e*r*this.radius+"px,"+i*r*this.radius+"px,0)"}move(t){if(t.pointerId===this.left)Hs(t),this.updatePointer(t);else if(t.pointerId===this.right){Hs(t);let e=Math.max(300,Math.min(innerWidth,innerHeight)),i=this.options.first?1.19:Math.PI;this.yaw=$(this.baseYaw+2.65*(t.clientX-this.sx)/e,-i,i),this.pitch=$(this.basePitch-2.11*(t.clientY-this.sy)/e,-1.31,1.43)}}release(t){t.pointerId===this.right&&(this.right=null,this.spring=this.mode()!=="replay"),t.pointerId===this.left&&(this.left=null,this.a=this.b=0,this.thumb.style.transform="",this.atStop=!1,this.stick.classList.remove("stop"),this.stick.style.removeProperty("transform"),this.stick.classList.remove("press"))}poll(t){let e=this.keys,i=Number(e.has("ArrowRight")||e.has("KeyD"))-Number(e.has("ArrowLeft")||e.has("KeyA")),s=Number(e.has("ArrowDown")||e.has("KeyS"))-Number(e.has("ArrowUp")||e.has("KeyW"));this.holdX=i&&i===this.dx?this.holdX+t:0,this.holdY=s&&s===this.dy?this.holdY+t:0,this.dx=i,this.dy=s;let r=this.options.sensitivity,o=i*(.36*r+(1-.36*r)*O(this.holdX/(.94+(1-r)*.4))),a=s*(.57+.43*O(this.holdY/(.62+(1-r)*.28)));this.x=$(this.a+o,-1,1),this.y=$(this.b+a,-1,1)*(this.options.reverse?-1:1);let c=Math.abs(this.y)>=.86;if(c!==this.atStop&&(this.atStop=c,c?this.stick.classList.add("stop"):this.stick.classList.remove("stop")),this.left===null&&(this.keyMotion||i||s)){this.keyMotion=!!(i||s);let h=36.5/37*100/Math.max(1,Math.hypot(o,a));this.thumb.style.transform=this.keyMotion?"translate3d("+o*h+"%,"+a*h+"%,0)":""}this.spring&&(this.yaw=this.pitch=0);let l=this.spring?6.5:23;Math.abs(this.look.x-this.yaw)>1e-4?this.look.x=Tn(this.look.x,this.yaw,l,t):this.look.x=this.yaw,Math.abs(this.look.y-this.pitch)>1e-4?this.look.y=Tn(this.look.y,this.pitch,l,t):this.look.y=this.pitch}};var Gr="#0a1219",Gs="#f4fcf8",ql="#8debd1",rb="#ff6129",Yl='Barlow, KR, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif',o1=2*Math.PI,Zl=n=>n&&Number.isFinite(n.x)&&Number.isFinite(n.z);function ob(n,t,e,i){let s=Math.min(n.exit.x,n.lz.x-n.lz.r),r=Math.max(n.exit.x,n.lz.x+n.lz.r),o=Math.max(n.exit.z,n.lz.z+n.lz.r),a=Math.min(n.exit.z,n.lz.z-n.lz.r);function c(d){Zl(d)&&(s=Math.min(s,d.x),r=Math.max(r,d.x),o=Math.max(o,d.z),a=Math.min(a,d.z))}if(t)for(let d of t)c(d);c(e);let l=Math.ceil(Math.max((o-a)/.79,(r-s)/(.72*i),400)/100)*100,h=l*i,u=Math.round((s+r-h)/2/20)*20,f=Math.round((o+a-l)/2/20)*20;return{left:u,top:f,width:h,height:l}}function ab(n,t,e,i,s,r){let o=e.left-.5*r,a=.5*r-e.top,c=t.relief,l=i+2;if(!c||o<-8192||a>12288||o+(i+1)*r>8192||a-(s+1)*r<-4096){for(let u=0,f=0;u<s+2;u++)for(let d=0;d<i+2;d++)n[f++]=t.ground(o+d*r,u*r-a);return}let h=c.dem;for(let u of c.leaves){let f=Math.max(0,Math.ceil((u.x-o)/r)),d=Math.min(i+2,Math.ceil((u.x+u.size-o)/r)),g=Math.max(0,Math.ceil((a-u.z-u.size)/r)),x=Math.min(s+2,Math.ceil((a-u.z)/r));if(!(f>=d||g>=x))for(let m=g;m<x;m++){let p=(a-u.z-m*r)/u.step,_=Math.min(xe-1,p|0),y=p-_,v=u.offset+_*Wt;for(let w=f;w<d;w++){let S=(o-u.x+w*r)/u.step,E=Math.min(xe-1,S|0),R=S-E,b=v+E;n[m*l+w]=R+y<1?h[b]+R*(h[b+1]-h[b])+y*(h[b+Wt]-h[b]):h[b+Wt+1]+(1-R)*(h[b+Wt]-h[b+Wt+1])+(1-y)*(h[b+1]-h[b+Wt+1])}}}}function cb(n,t,e,i,s){let r=n.createImageData(i,s),o=r.data,a=i+2,c=new Float32Array(a*(s+2)),l=e.width/i,h=t.lz.y,u=1/(t.exit.y-h),f=t.water;ab(c,t,e,i,s,l);let d=0,g=e.width>6400?200:100;for(let x=0;x<s;x++){let m=(x+1)*a+1;for(let p=0;p<i;p++,m++){let _=c[m],y=c[m-1],v=c[m+1],w=c[m-a],S=c[m+a],E=(v-y)*.5,R=(S-w)*.5,b=Math.sqrt(E*E+R*R),M=$((_-h)*u),A=(E*.73+R*.51+.45*l)/Math.sqrt(b*b+l*l),L=$((4*_-w-v-S-y)*.23/l,-.8,.8),D=(A-.38)*(21+20*M)+14*L,k=Math.round(_/g),U=Math.abs(_-k*g),z=k%5===0,V=$(1.07-U/Math.max(.03,b*(z?1.23:.95)))*$(b/2)*$((g-b)/(.75*g)),N=D+V*(z?87:47),X=12+43*M+N,it=32+52*M+N*1.06,xt=30+46*M+N,bt=$(1.15-Math.abs(_-f)/Math.max(.35,b*1.05));if(_<f){let j=$(1-(f-_)/64);X=4+j*3,it=24+j*40,xt=32+j*46}let It=(2*p-i)/i,Xt=(2*x-s)/s,Nt=1-.31*(It*It+Xt*Xt);o[d++]=Math.max(5,(X+bt*57)*Nt),o[d++]=Math.max(10,(it+bt*103)*Nt),o[d++]=Math.max(12,(xt+bt*103)*Nt),o[d++]=255}}return r}function Yn(n,t,e,i,s){n.moveTo(t,e),n.lineTo(i,s)}function lb(n,t,e,i){if(i?.length){n.beginPath();for(let s of i){let r=Math.max(.4,s.w*e),o=Math.max(.4,s.d*e);n.rect((s.x-t.left)*e-r,(s.z-t.top)*e-o,2*r,2*o)}n.fillStyle="rgba(172,193,184,.31)",n.fill()}}function hb(n,t,e,i,s){let r=t.width>6400?1e3:500,o=r*s,a=Math.ceil(t.left/r)*o-t.left*s,c=Math.ceil(t.top/r)*o-t.top*s;n.beginPath();for(let h=a;h<e;h+=o)Yn(n,h,0,h,i);for(let h=c;h<i;h+=o)Yn(n,0,h,e,h);n.strokeStyle="rgba(186,224,203,.16)",n.lineWidth=.65,n.stroke(),n.beginPath();for(let h=a;h<e;h+=o){Yn(n,h,0,h,6),Yn(n,h,i,h,i-6);for(let u=c;u<i;u+=o)Yn(n,h-1.8,u,h+1.8,u),Yn(n,h,u-1.8,h,u+1.8)}for(let h=c;h<i;h+=o)Yn(n,0,h,6,h),Yn(n,e,h,e-6,h);n.lineWidth=.85,n.strokeStyle="rgba(198,231,214,.42)",n.stroke(),n.save(),n.translate(17,i-17),n.fillStyle=Gs,n.font="700 11px "+Yl,n.lineJoin="round",n.textAlign="left",n.lineWidth=2,n.strokeStyle=Gr;let l=r===500?"500 m":"1 km";n.strokeText(l,-1,-8),n.fillText(l,-1,-8),n.fillRect(0,0,o,2.7),n.fillStyle=Gr,n.fillRect(o*.5,.7,o*.5-.7,1.3),n.restore(),n.save(),n.translate(e-24,32),n.fillStyle=Gs,n.textAlign="center",n.font="800 13px "+Yl,n.strokeStyle=Gr,n.lineWidth=2,n.strokeText("N",0,-6),n.fillText("N",0,-6),n.beginPath(),n.moveTo(0,-2),n.lineTo(6,15),n.lineTo(0,11),n.lineTo(-6,15),n.closePath(),n.stroke(),n.fill(),n.fillStyle="#849991",n.beginPath(),n.moveTo(0,-2),n.lineTo(0,11),n.lineTo(-6,15),n.closePath(),n.fill(),n.restore()}function ub(n,t,e,i,s,r,o,a){let c=i?1:-1;if(n<98)return 1;if(n>e-98)return-1;function l(h){if(!Zl(h)||Math.abs((h.z-s.top)*r-t)>15)return;let u=(h.x-s.left)*r-n;Math.abs(u)>15&&Math.abs(u)<91&&(c-=2*Math.sign(u))}if(o)for(let h of o)l(h);return l(a),c>0?1:-1}function fb(n,t,e,i,s,r,o){let a=r?ql:Gs,c=s+14;if(n.save(),n.translate(e,i),n.beginPath(),Yn(n,o*(s+3),0,o*c,0),n.strokeStyle=a,n.lineWidth=.9,n.stroke(),r){n.beginPath(),n.arc(0,0,s,0,o1),n.fillStyle="#5af2ba28",n.fill(),n.strokeStyle=ql,n.lineWidth=1.25,n.stroke(),n.beginPath();for(let u=0;u<4;u++)Yn(n,0,s-3,0,s+3),n.rotate(Math.PI/2);n.stroke(),n.fillStyle=ql,n.fillRect(-1.65,-1.65,3.3,3.3)}else n.beginPath(),n.moveTo(-s,s*.64),n.lineTo(0,-s),n.lineTo(s,s*.64),n.closePath(),n.fillStyle=Gr,n.fill(),n.strokeStyle=Gs,n.lineWidth=1.75,n.stroke(),n.fillStyle=Gs,n.fillRect(-1.25,-1,2.5,2.5);n.translate((c+5)*o,0),n.textAlign=o>0?"left":"right",n.lineJoin="round",n.font="800 13px "+Yl,n.fillStyle=a,n.strokeStyle="#030b0de8",n.lineWidth=3;let l=r?"\uCC29\uB959":"\uC774\uB959";n.strokeText(l,0,-2),n.fillText(l,0,-2);let h=String(Math.round(t.y)).replace(/(\d)(\d{3})$/,"$1,$2")+" m";n.font="600 12px "+Yl,n.fillStyle=Gs,n.strokeText(h,0,13),n.fillText(h,0,13),n.restore()}function db(n,t,e,i,s){let r=u=>(u.x-t.left)*e,o=u=>(u.z-t.top)*e,a=Zl(s)&&s.phase!=="ready",c,l;if(n.beginPath(),i)for(let u of i)Zl(u)&&(l?n.lineTo(r(u),o(u)):n.moveTo(r(u),o(u)),c=l,l=u);let h=a?s:l;if(!(!h||!a&&!c))return a&&l&&n.lineTo(r(h),o(h)),n.lineJoin="round",n.lineCap="round",n.lineWidth=5,n.strokeStyle="#020909b8",n.stroke(),n.lineWidth=2.8,n.strokeStyle=rb,n.stroke(),{pilot:h,previous:c}}function pb(n,t,e,i,{pilot:s,previous:r}){if(n.save(),n.translate((s.x-t.left)*e,(s.z-t.top)*e),i?.landing||i?.impact||i?.phase==="landed"||i?.phase==="crashed")n.beginPath(),n.arc(0,0,4.5,0,o1);else{let o=Number.isFinite(i?.yaw)?i.yaw:r?Math.atan2(s.x-r.x,r.z-s.z):0;n.rotate(o),n.beginPath(),n.moveTo(0,-10),n.lineTo(6.3,6.8),n.lineTo(0,3.7),n.lineTo(-6.3,6.8),n.closePath()}n.lineWidth=3,n.strokeStyle=Gr,n.stroke(),n.fillStyle="#fff",n.fill(),n.restore()}var Jl=class{constructor(t,e){this.world=t,this.canvas=e,this.ctx=e.getContext("2d",{alpha:!1}),this.lots=t.contacts?.sites.filter(i=>i.type===Ie)}draw(t=null,e=null){if(!this.ctx)return;let{width:i,height:s}=this.canvas;if(!i||!s)return;let r=this.ctx,o=this.world,a=ob(o,t,e,i/s),c=[i,s,a.left,a.top,a.width,a.height].join("/");if(c!==this.key){let m=o.relief?416:206,p=Math.min(1,m/Math.max(i,s)),_=Math.max(1,Math.round(i*p)),y=Math.max(1,Math.round(s*p));if(this.image=cb(r,o,a,_,y),this.buffer=null,p<1&&typeof OffscreenCanvas=="function"){let v=new OffscreenCanvas(_,y),w=v.getContext("2d",{alpha:!1});w&&(w.putImageData(this.image,0,0),this.buffer=v,this.image=null)}this.key=c}r.save(),r.setTransform(1,0,0,1,0,0),r.imageSmoothingEnabled=!0,this.buffer?r.drawImage(this.buffer,0,0,i,s):(r.putImageData(this.image,0,0),(this.image.width!==i||this.image.height!==s)&&r.drawImage(this.canvas,0,0,this.image.width,this.image.height,0,0,i,s));let l=Math.min(i,s)/360,h=i/l,u=s/l,f=h/a.width;r.scale(l,l),lb(r,a,f,this.lots),hb(r,a,h,u,f);let d=m=>(m.x-a.left)*f,g=m=>(m.z-a.top)*f;for(let m of o.spans||[]){let p=f*m.half;r.beginPath(),Yn(r,d(m)-p,g(m),d(m)+p,g(m)),r.strokeStyle=Gr,r.lineWidth=5,r.stroke(),r.strokeStyle=e?.passMask&1<<m.id?ql:Gs,r.lineWidth=2.2,r.stroke()}let x=db(r,a,f,t,e);for(let m of[o.exit,o.lz]){let p=m===o.lz,_=d(m),y=g(m),v=ub(_,y,h,p,a,f,t,e);fb(r,m,_,y,p?Math.max(7,m.r*f):7,p,v)}x&&pb(r,a,f,e,x),r.restore()}dispose(){this.ctx=this.world=this.canvas=this.buffer=this.image=this.lots=null}};var hn=(n,t,e="",i="secondary")=>'<button class="'+i+'" id="'+n+'">'+(e?se(e):"")+t+"</button>",cs=(n,t,e="")=>'<div class="pair"><small>'+n+"</small><strong>"+t+"</strong> "+e+"</div>",a1=(n,t,e)=>'<div class="switch">'+t.map(([i,s,r])=>"<button data-"+n+'="'+s+'" aria-pressed="'+(e===s)+'">'+(r?se(r):"")+i+"</button>").join("")+"</div>",mb=n=>a1("view",[["1\uC778\uCE6D","first","pilot"],["\uCFFC\uD130\uBDF0","quarter","perspective"]],n.first?"first":"quarter"),Zn=(n,t,e,i)=>'<button class="option" data-key="'+n+'" role="switch" aria-checked="'+i+'"><span>'+t+(e?"<small>"+e+"</small>":"")+"</span><i></i></button>",$l=()=>"<footer>"+hn("ok","\uC644\uB8CC","","primary")+"</footer>",Kl=class{constructor(t){this.opt=t,this.el=K("panel"),this.chart=null,this.kind=null,this.before=null}close(){this.chart?.dispose(),this.chart=null,this.el.hidden=!0,this.el.innerHTML="",this.kind=null,this.before?.focus?.({preventScroll:!0}),this.before=null}show(t,e,i,s,r="",o=!0){let a=this.kind===t,c=a?this.el.querySelector(".inside")?.scrollTop:0,l=a?[...this.el.querySelectorAll("button")].indexOf(document.activeElement):-1,h=this.el.hidden?document.activeElement:null;h&&(this.before=h),this.chart?.dispose(),this.chart=null,this.kind=t,this.el.dataset.kind=t,this.el.innerHTML='<div class="modal '+t+'"><header><div><span class="eyebrow">'+i+'</span><h2 id="panel-title">'+e+"</h2></div>"+(o?'<button id="close" class="tool" aria-label="\uB2EB\uAE30">'+se("close")+"</button>":"")+'</header><div class="inside">'+s+"</div>"+r+"</div>",this.el.hidden=!1,this.el.querySelector(".inside").scrollTop=c||0,this.el.querySelectorAll("button")[Math.max(0,l)]?.focus({preventScroll:!0})}open(t,e){let i=this.opt;switch(t){case"choose":this.show(t,"\uC774\uB959 \uC9C0\uC810","JUMP SITES",'<div class="site-grid">'+Je.map((s,r)=>'<button data-site="'+r+'" aria-pressed="'+(i.site===r)+'"><img draggable="false" alt="" src="'+pn(En[r].preview)+'"><span><small>'+s.origin+"</small><b>"+s.name+"</b><em>"+as(s.altitude)+" m</em></span>"+(i.challenges?Yo(r,xs(r).mask,!1,xs(r).perfect):"")+(i.site===r?"<i>"+se("check")+"</i>":"")+"</button>").join("")+"</div>");break;case"kits":this.show(t,"\uC288\uD2B8 \uC0C9\uC0C1","FLIGHT SUIT",'<div class="kit-grid">'+nn.map((s,r)=>'<button data-kit="'+r+'" aria-pressed="'+(i.kit===r)+'"><img draggable="false" alt="" src="'+pn(gh[r])+'"><b><i style="background:#'+s.color.toString(16).padStart(6,"0")+'"></i>'+s.name+"</b></button>").join("")+"</div>",$l());break;case"settings":this.show(t,"\uBE44\uD589 \uC124\uC815","SETTINGS",'<div id="options">'+(e.personalTrack?Zn("track","\uB0B4 \uAE30\uB85D \uB530\uB77C \uB0A0\uAE30","\uC774 \uC9C0\uC810\uC5D0\uC11C \uC138\uC6B4 \uCD5C\uACE0 \uADFC\uC811 \uBE44\uD589 \uAE30\uB85D\uC744 \uC120\uB3C4 \uD30C\uC77C\uB7FF \uB300\uC2E0 \uD45C\uC2DC\uD569\uB2C8\uB2E4.",e.chasing):"")+Zn("guide","\uC120\uB3C4 \uD30C\uC77C\uB7FF",e.chasing?"\uB0B4 \uAE30\uB85D \uB530\uB77C \uB0A0\uAE30\uB97C \uB044\uBA74 \uC801\uC6A9\uB429\uB2C8\uB2E4.":"\uBE44\uD589 \uB3C4\uC804\uC744 \uCF1C\uBA74 \uC544\uCE58\uC640 \uADFC\uC811 \uC120\uD68C \uD0C0\uC774\uBC0D\uB3C4 \uC548\uB0B4\uD569\uB2C8\uB2E4.",i.guide)+Zn("challenges","\uBE44\uD589 \uB3C4\uC804","\uADFC\uC811 \uAC70\uB9AC\uC640 \uC544\uCE58 \uD1B5\uACFC, \uCC29\uB959 \uBAA9\uD45C\uB97C \uD45C\uC2DC\uD569\uB2C8\uB2E4.",i.challenges)+Zn("assist","\uC790\uC138 \uC548\uC815\uD654","\uC120\uD68C\uB97C \uC548\uC815\uC2DC\uD0A4\uACE0 \uC2A4\uD2F1\uC744 \uC704\uC544\uB798\uB85C \uBC00 \uB54C \uBBF8\uC138\uD55C \uC88C\uC6B0 \uD754\uB4E4\uB9BC\uC744 \uC904\uC5EC \uC90D\uB2C8\uB2E4.",i.assist)+Zn("autoDeploy","\uB099\uD558\uC0B0 \uC790\uB3D9 \uC804\uAC1C","\uACC4\uACE1 \uC544\uB798 \uD3C9\uC9C0\uC5D0 \uC811\uADFC\uD558\uBA74 \uC790\uB3D9\uC73C\uB85C \uD3BC\uCE69\uB2C8\uB2E4.",i.autoDeploy)+Zn("reverse","\uC0C1\uD558 \uC870\uC791 \uBC18\uC804",i.reverse?"\uC704\uB85C \uBC00\uC5B4 \uC0C1\uC2B9\uD558\uACE0 \uC544\uB798\uB85C \uB2F9\uACA8 \uAE09\uAC15\uD558\uD569\uB2C8\uB2E4.":"\uC704\uB85C \uBC00\uC5B4 \uAE09\uAC15\uD558\uD558\uACE0 \uC544\uB798\uB85C \uB2F9\uACA8 \uC0C1\uC2B9\uD569\uB2C8\uB2E4.",i.reverse)+'<div class="sensitivity"><span>\uC870\uC885 \uAC10\uB3C4</span>'+a1("gain",[["\uB0AE\uAC8C",.65],["\uBCF4\uD1B5",1],["\uB192\uAC8C",1.35]],i.sensitivity)+"</div>"+Zn("motion","\uCE74\uBA54\uB77C \uC6C0\uC9C1\uC784","\uAE30\uC6B8\uAE30\uC640 \uD48D\uC555\uC5D0 \uB530\uB978 \uC2DC\uC57C \uBCC0\uD654",i.motion)+Zn("hud","\uBE44\uD589 \uACC4\uAE30","\uC18D\uB3C4\uC640 \uACE0\uB3C4, \uCC29\uB959\uC7A5 \uBC29\uD5A5",i.hud)+Zn("fps","\uD504\uB808\uC784 \uCE21\uC815","FPS\uC640 \uCD5C\uADFC \uD504\uB808\uC784 \uC2DC\uAC04\uC758 95\uBC31\uBD84\uC704\uC218",i.fps)+Zn("sound","\uBE44\uD589 \uD6A8\uACFC\uC74C","\uD48D\uC555, \uBC14\uB78C\uACFC \uC288\uD2B8 \uC18C\uB9AC",i.sound)+Zn("music","\uBC30\uACBD \uC74C\uC545","\uBE44\uD589 \uC911\uC5D0\uB9CC \uC7AC\uC0DD\uD569\uB2C8\uB2E4.",i.music)+"</div>"+(e.mode==="title"?'<button id="bench">\uC2DC\uC810\uBCC4 \uC131\uB2A5 \uD14C\uC2A4\uD2B8 <span>\uC57D 18\uCD08</span>'+se("right")+"</button>":""),$l());break;case"scores":{let{rows:s,world:r}=e.check,o=e.stage.canvas,a=e.stage.engine==="webgl"?"WebGL 2":"\uC18C\uD504\uD2B8\uC6E8\uC5B4 \uB80C\uB354\uB9C1",c=f=>"<tr><td>"+(f.first?"1\uC778\uCE6D":"\uCFFC\uD130\uBDF0")+"</td><td>"+(f.count?f.hz.toFixed(1):"\u2014")+"</td><td>"+(f.count?f.p95.toFixed(1)+" ms":"\u2014")+"</td><td>"+(f.count?(100*f.long/f.count).toFixed(1)+"%":"\u2014")+"</td></tr>",l="<table><thead><tr><th>\uC2DC\uC810</th><th>\uD3C9\uADE0 FPS</th><th>P95</th><th>25 ms \uCD08\uACFC</th></tr></thead><tbody>"+s.map(c).join("")+"</tbody></table>",h="<p>"+r.site.name+" \xB7 "+a+" \xB7 "+o.width+" \xD7 "+o.height+"</p>";this.show(t,"\uC2DC\uC810\uBCC4 \uC131\uB2A5","FRAME TIMING",h+l+'<p class="fine">\uAC19\uC740 \uAD6C\uAC04\uC744 \uAC01 8\uCD08\uAC04 \uBE44\uD589\uD558\uBA70 \uBE0C\uB77C\uC6B0\uC800\uC5D0 \uC0C8 \uD504\uB808\uC784\uC774 \uC804\uB2EC\uB41C \uAC04\uACA9\uC744 \uC7C0\uC2B5\uB2C8\uB2E4. P95\uB294 \uCE21\uC815\uD55C \uAC04\uACA9\uC758 95%\uAC00 \uC774 \uC2DC\uAC04 \uC774\uB0B4\uC600\uB2E4\uB294 \uB73B\uC785\uB2C8\uB2E4. 60 FPS\uC758 \uD55C \uD504\uB808\uC784\uC740 \uC57D 16.7 ms\uC785\uB2C8\uB2E4.</p>',"<footer>"+hn("bench","\uB2E4\uC2DC \uCE21\uC815","retry")+hn("home","\uC2DC\uC791 \uD654\uBA74","","primary")+"</footer>");break}case"help":{let s=i.reverse?"\uC0C1\uC2B9":"\uAE09\uAC15\uD558",r=i.reverse?"\uAE09\uAC15\uD558":"\uC0C1\uC2B9",o=[["skim","\uAD6C\uAC04 \uB3C4\uC804","\uACF5\uC911\uC5D0\uC11C \uCD9C\uBC1C\uD574 \uC57D 10~15\uCD08 \uB3D9\uC548 \uBE44\uD589\uD569\uB2C8\uB2E4. \uC791\uC740 \uC6D0\uC740 \uC2A4\uD2F1\uC744 \uBC00 \uC704\uCE58\uC785\uB2C8\uB2E4. \uB193\uAE30 \uC2E0\uD638\uAC00 \uB728\uBA74 \uC190\uC744 \uB5BC\uC138\uC694. \uC624\uB978\uCABD \uC544\uB798 \uC6D0\uD615 \uD654\uC0B4\uD45C\uB098 R \uD0A4\uB85C \uACE7\uBC14\uB85C \uB2E4\uC2DC \uB3C4\uC804\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4."],["launch","\uC774\uB959","\uC808\uBCBD\uC5D0\uC11C \uB6F0\uC5B4\uB0B4\uB9AC\uBA74 \uC911\uB825\uC73C\uB85C \uAC00\uC18D\uD569\uB2C8\uB2E4. \uBC14\uB78C\uC744 \uBC1B\uC740 \uC288\uD2B8\uAC00 \uD3B4\uC9C0\uBA74\uC11C \uD65C\uACF5\uC774 \uC2DC\uC791\uB429\uB2C8\uB2E4."],["compass","\uC120\uD68C","\uC67C\uCABD \uC6D0\uD615 \uC2A4\uD2F1\uC744 \uC88C\uC6B0\uB85C \uC6C0\uC9C1\uC5EC \uBAB8\uC744 \uAE30\uC6B8\uC774\uC138\uC694. \uB193\uC73C\uBA74 \uB0A0\uAC1C\uAC00 \uC218\uD3C9\uC73C\uB85C \uB3CC\uC544\uC624\uACE0 \uC0C8 \uBC29\uD5A5\uC744 \uC720\uC9C0\uD569\uB2C8\uB2E4. \uC6D0\uB798 \uBC29\uD5A5\uC73C\uB85C \uB3CC\uC544\uAC00\uB824\uBA74 \uBC18\uB300\uB85C \uAE30\uC6B8\uC774\uC138\uC694."],["descend","\uC18D\uB3C4\uC640 \uB192\uC774","\uC704\uB85C \uBC00\uBA74 "+s+", \uC544\uB798\uB85C \uB2F9\uAE30\uBA74 "+r+"\uD569\uB2C8\uB2E4. \uAE09\uAC15\uD558\uB85C \uC5BB\uC740 \uC18D\uB3C4\uB97C \uC368\uC11C \uACE0\uB3C4\uB97C \uB418\uCC3E\uC73C\uC138\uC694. \uB108\uBB34 \uC624\uB798 "+(i.reverse?"\uBC00\uC5B4":"\uB2F9\uACA8")+" \uC2E4\uC18D\uD558\uBA74 \uC2A4\uD2F1\uC744 \uB193\uC73C\uC138\uC694."],["agl","\uBE44\uD589 \uACC4\uAE30","\u2195\uB294 \uBC14\uB85C \uC544\uB798 \uC9C0\uBA74\uAE4C\uC9C0\uC758 \uB192\uC774\uC785\uB2C8\uB2E4. \uD558\uAC15\uB960\uACFC \uD65C\uACF5\uBE44\uB97C \uBCF4\uBA70 \uB2A5\uC120\uC744 \uB118\uC744 \uC5EC\uC720\uB97C \uB450\uC138\uC694."],["chute","\uC804\uAC1C\uC640 \uCC29\uB959","\uD3C9\uC9C0\uAC00 \uAC00\uAE4C\uC6CC\uC9C0\uBA74 \uB099\uD558\uC0B0 \uBC84\uD2BC\uC73C\uB85C \uC804\uAC1C\uD558\uC138\uC694. \uC790\uB3D9 \uC804\uAC1C\uB294 \uC800\uC9C0\uB300\uC758 \uD3C9\uC9C0\uC5D0\uC11C\uB9CC \uC791\uB3D9\uD569\uB2C8\uB2E4. \uC791\uC740 \uC6D0\uC740 \uC9C0\uAE08 \uC190\uC744 \uB193\uC558\uC744 \uB54C\uC758 \uC608\uC0C1 \uCC29\uC9C0\uC810\uC785\uB2C8\uB2E4. \uC6D0\uC774 \uCC29\uB959\uC7A5 \uC911\uC2EC\uC5D0 \uAC00\uAE4C\uC6CC\uC9C0\uB3C4\uB85D \uC791\uAC8C \uC120\uD68C\uD558\uACE0, \uCC29\uC9C0 \uC9C1\uC804\uC5D0 "+(i.reverse?"\uC704\uB85C \uBC00\uC5B4":"\uC544\uB798\uB85C \uB2F9\uACA8")+" \uAC10\uC18D\uD558\uC138\uC694."],["mountain","\uADFC\uC811 \uBE44\uD589","\uD65C\uACF5 \uC911 \uC9C0\uD615\uACFC 10 m \uC774\uB0B4\uB85C \uC2A4\uCE5C \uAC70\uB9AC\uAC00 \uAE30\uB85D\uB429\uB2C8\uB2E4. \uC9C0\uC0C1\uACE0\uC640 \uB2EC\uB9AC \uC606 \uC808\uBCBD\uACFC\uC758 \uAC04\uACA9\uB3C4 \uACC4\uC0B0\uD569\uB2C8\uB2E4. \uACB0\uACFC\uC5D0\uC11C \uAC00\uC7A5 \uAC00\uAE4C\uC6E0\uB358 \uC21C\uAC04\uC744 \uB290\uB9AC\uAC8C \uB2E4\uC2DC \uBCFC \uC218 \uC788\uC2B5\uB2C8\uB2E4."],["vault","\uC544\uCE58 \uD1B5\uACFC","\uC2A4\uD2F1 \uC704\uC758 \uD654\uC0B4\uD45C \uBC29\uD5A5\uC73C\uB85C \uB05D\uAE4C\uC9C0 \uC6C0\uC9C1\uC774\uACE0, \uB193\uAE30\uC5D0\uC11C \uC190\uC744 \uB5BC\uC138\uC694. \uD770 \uC870\uC900\uC810\uC740 \uD604\uC7AC \uBE44\uD589 \uBC29\uD5A5\uC785\uB2C8\uB2E4. \uC544\uCE58 \uC544\uB798\uB85C \uD1B5\uACFC\uD558\uBA74 \uC18D\uB3C4\uAC00 \uD45C\uC2DC\uB429\uB2C8\uB2E4. \uC704\uB85C \uB118\uC5B4\uAC00\uBA74 \uC7A0\uC2DC \uBCF4\uC774\uB294 \uC544\uCE58 \uC7AC\uB3C4\uC804\uC744 \uB204\uB974\uAC70\uB098 \uADF8\uB300\uB85C \uB0A0\uC544\uAC00\uC138\uC694."],["formation","\uC120\uB3C4 \uBE44\uD589","\uC5F0\uB450\uC0C9 \uD30C\uC77C\uB7FF\uC774 \uC544\uCE58\uC640 \uC808\uBCBD\uC744 \uB530\uB77C \uB0A0\uC544\uAC11\uB2C8\uB2E4. \uC544\uCE58\uB97C \uBAA8\uB450 \uC9C0\uB09C \uB4A4 \uC9C4\uC785 \uAC01\uB3C4\uAC00 \uB9DE\uC73C\uBA74 \uC120\uD68C \uC548\uB0B4\uAC00 \uB098\uD0C0\uB0A9\uB2C8\uB2E4. \uC2A4\uD2F1\uC758 \uC791\uC740 \uC6D0\uAE4C\uC9C0 \uBC00\uC5C8\uB2E4\uAC00 \uB193\uAE30\uC5D0\uC11C \uC190\uC744 \uB5BC\uC138\uC694. \uD0A4\uBCF4\uB4DC\uB294 \uBC29\uD5A5\uD0A4\uB97C \uC9E7\uAC8C \uB204\uB974\uC138\uC694."],["watch","\uB0B4 \uAE30\uB85D \uB530\uB77C \uB0A0\uAE30","\uADFC\uC811 \uBE44\uD589 \uD6C4 \uCC29\uB959\uD558\uBA74 \uC9C0\uC810\uBCC4 \uCD5C\uACE0 \uAE30\uB85D\uC744 \uB530\uB77C \uB0A0 \uC218 \uC788\uC2B5\uB2C8\uB2E4. \uB179\uC0C9 \uD30C\uC77C\uB7FF\uC740 \uB099\uD558\uC0B0\uC744 \uD3B4\uAE30 \uC804\uAE4C\uC9C0 \uB0B4 \uBE44\uD589\uC744 \uC870\uAE08 \uC55E\uC11C \uBCF4\uC5EC\uC90D\uB2C8\uB2E4. \uAC70\uB9AC \uCC28\uC774\uB294 \uAC19\uC740 \uBE44\uD589 \uC2DC\uAC04\uC5D0 \uC313\uC740 \uADFC\uC811 \uAC70\uB9AC\uB97C \uBE44\uAD50\uD569\uB2C8\uB2E4."],["precision","\uBE44\uD589 \uB3C4\uC804","\uC544\uCE58 \uD1B5\uACFC, \uC9C0\uC810\uBCC4 \uADFC\uC811 \uAC70\uB9AC, \uC911\uC2EC\uC5D0\uC11C 25 m \uC774\uB0B4\uC5D0 \uD558\uAC15\uB960 4.5 m/s \uC774\uD558\uB85C \uCC29\uB959\uD558\uB294 \uC138 \uAC00\uC9C0 \uB3C4\uC804\uC774 \uC788\uC2B5\uB2C8\uB2E4. \uBB34\uC0AC\uD788 \uCC29\uC9C0\uD558\uBA74 \uC131\uACF5\uD55C \uB3C4\uC804\uC744 \uC800\uC7A5\uD569\uB2C8\uB2E4. \uD55C \uBC88\uC758 \uBE44\uD589\uC5D0\uC11C \uC14B\uC744 \uBAA8\uB450 \uD574\uB0B4\uBA74 \uAE08\uC0C9\uC73C\uB85C \uD45C\uC2DC\uB429\uB2C8\uB2E4."],["rewind","\uB2E4\uC2DC \uC2DC\uB3C4","\uCDA9\uB3CC\uD558\uAC70\uB098 \uC77C\uC2DC\uC815\uC9C0\uD588\uC744 \uB54C\uB294 \uB418\uAC10\uAE30\uB97C \uB204\uB974\uC138\uC694. \uB9AC\uD50C\uB808\uC774\uC5D0\uC11C\uB294 \uC6D0\uD558\uB294 \uC7A5\uBA74\uC5D0 \uB9DE\uCD98 \uB4A4 \uC5EC\uAE30\uC11C \uB2E4\uC2DC \uB0A0\uAE30\uB97C \uB204\uB974\uBA74 \uADF8\uB54C\uC758 \uC18D\uB3C4\uC640 \uC790\uC138\uB85C \uC870\uC885\uC744 \uC7AC\uAC1C\uD569\uB2C8\uB2E4. \uB099\uD558\uC0B0\uC744 \uD3BC\uCE5C \uB4A4\uC5D0\uB294 3\uBC30\uC18D\uC73C\uB85C \uCC29\uB959\uAE4C\uC9C0 \uAE30\uB2E4\uB9AC\uB294 \uC2DC\uAC04\uC744 \uC904\uC77C \uC218 \uC788\uC2B5\uB2C8\uB2E4."],["camera","\uC2DC\uC120\uACFC \uCE74\uBA54\uB77C","\uC624\uB978\uCABD \uD654\uBA74\uC744 \uB4DC\uB798\uADF8\uD574 \uB458\uB7EC\uBCF4\uC138\uC694. \uCE74\uBA54\uB77C \uBC84\uD2BC\uC73C\uB85C \uB450 \uC2DC\uC810\uC744 \uC624\uAC08 \uC218 \uC788\uC2B5\uB2C8\uB2E4."]];this.show(t,"\uC870\uC791\uBC95","FLIGHT MANUAL",o.map(([c,l,h])=>'<section class="lesson">'+se(c)+"<div><h3>"+l+"</h3><p>"+h+"</p></div></section>").join("")+'<div class="hotkeys"><b>\uD0A4\uBCF4\uB4DC\uC640 \uB9C8\uC6B0\uC2A4</b><p>WASD \uB610\uB294 \uBC29\uD5A5\uD0A4\uB85C \uC870\uC885 \xB7 \uC67C\uCABD \uB4DC\uB798\uADF8\uB85C \uC2A4\uD2F1 \uC870\uC791 \xB7 \uC624\uB978\uCABD \uB4DC\uB798\uADF8\uB85C \uC2DC\uC120 \uC774\uB3D9</p><p>Space \uC774\uB959\xB7\uC804\uAC1C &nbsp; C \uC2DC\uC810 \uBCC0\uACBD &nbsp; H \uACC4\uAE30 \uD45C\uC2DC &nbsp; Z \uB418\uAC10\uAE30 &nbsp; T \uB099\uD558\uC0B0 \uBC30\uC18D &nbsp; R \uB2E4\uC2DC \uB6F0\uAE30 &nbsp; Esc \uC77C\uC2DC\uC815\uC9C0</p></div>'+'<p class="fine">\uAC00\uC0C1\uC758 \uC9C0\uD615\uACFC \uB2E8\uC21C\uD654\uD55C \uBB3C\uB9AC \uBAA8\uB378\uC744 \uC0AC\uC6A9\uD55C \uAC8C\uC784\uC785\uB2C8\uB2E4. \uC2E4\uC81C \uBE44\uD589 \uD6C8\uB828\uC774\uB098 \uC548\uC804 \uD310\uB2E8\uC5D0 \uC0AC\uC6A9\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.</p>',$l());break}case"journal":{let s=Je.map((h,u)=>er(u)),r=s.reduce((h,u)=>[h[0]+u.jumps,h[1]+u.landings,Math.max(h[2],u.peak)],[0,0,0]),o=Je.map((h,u)=>xs(u)),a=o.reduce((h,u)=>h+Jr(u.mask),0),c='<div class="stats">'+cs("\uCD1D \uBE44\uD589",r[0],"\uD68C")+cs("\uCC29\uB959",r[1],"\uD68C")+cs("\uCD5C\uACE0 \uC18D\uB3C4",Math.round(r[2]*3.6),"km/h")+"</div>",l="<table><thead><tr><th>\uC9C0\uC810</th><th>\uCC29\uB959</th><th>\uCD5C\uC7A5 \uD65C\uACF5</th><th>\uADFC\uC811 \uBE44\uD589</th><th>\uCD5C\uC18C \uC624\uCC28</th></tr></thead><tbody>"+Je.map((h,u)=>{let f=s[u];return"<tr><td>"+h.name+Yo(u,o[u].mask,!1,o[u].perfect)+"</td><td>"+f.landings+"</td><td>"+(f.landings?ai(f.duration):"\u2014")+"</td><td>"+(f.near>=.5?Ui(f.near):"\u2014")+"</td><td>"+(f.precision==null?"\u2014":f.precision.toFixed(1)+" m")+"</td></tr>"}).join("")+"</tbody></table>";this.show(t,"\uBE44\uD589 \uAE30\uB85D","LOGBOOK",c+'<div class="milestones"><span>\uBE44\uD589 \uB3C4\uC804 <b>'+a+" / 24</b></span><span>\uB3D9\uC2DC \uB2EC\uC131 <b>"+o.filter(h=>h.perfect).length+" / 8</b></span></div>"+l+'<p class="fine">\uC67C\uCABD\uBD80\uD130 \uC544\uCE58 \uD1B5\uACFC, \uADFC\uC811 \uAC70\uB9AC, \uC815\uBC00 \uCC29\uB959\uC785\uB2C8\uB2E4. \uD55C \uBC88\uC5D0 \uC138 \uBAA9\uD45C\uB97C \uB2EC\uC131\uD558\uBA74 \uAE08\uC0C9\uC73C\uB85C \uBE5B\uB0A9\uB2C8\uB2E4.</p><p class="fine">\uCC29\uB959\uD55C \uBE44\uD589\uC758 \uCD5C\uACE0 \uAE30\uB85D\uC744 \uC774 \uAE30\uAE30\uC5D0 \uC800\uC7A5\uD569\uB2C8\uB2E4. \uADFC\uC811 \uBE44\uD589\uC740 \uC9C0\uBA74, \uC554\uBCBD, \uC218\uBA74, \uC544\uCE58, \uB3C4\uC2EC \uAC74\uBB3C\uC5D0 10 m \uC774\uB0B4\uB85C \uC811\uADFC\uD574 \uD65C\uACF5\uD55C \uC218\uD3C9 \uAC70\uB9AC\uC758 \uD569\uC785\uB2C8\uB2E4.</p>',$l());break}case"fault":this.show(t,"\uBE44\uD589\uC744 \uC900\uBE44\uD558\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4","WING DIVE","<p>\uB124\uD2B8\uC6CC\uD06C \uC5F0\uACB0\uACFC \uBE0C\uB77C\uC6B0\uC800\uC758 \uADF8\uB798\uD53D \uC9C0\uC6D0\uC744 \uD655\uC778\uD574 \uC8FC\uC138\uC694. \uB2E4\uC2DC \uC2DC\uB3C4\uD558\uBA74 \uC120\uD0DD\uD55C \uC9C0\uC810\uBD80\uD130 \uBD88\uB7EC\uC635\uB2C8\uB2E4.</p>","<footer>"+hn("home","\uC2DC\uC791 \uD654\uBA74","home")+hn("again","\uB2E4\uC2DC \uC2DC\uB3C4","retry","primary")+"</footer>",!1);break;case"pause":case"results":this.flights(t,e);break}}flights(t,e){let i=t==="results",s=e.flight,r=s.world.site,o=s.landing,a=s.impact,c="",l="\uC77C\uC2DC\uC815\uC9C0",h=r.name+" \xB7 "+r.origin;if(i)if(o)l=o.onTarget?Eh(s)?"\uC815\uBC00 \uCC29\uB959":"\uCC29\uB959 \uC131\uACF5":"\uCC29\uB959\uC7A5 \uBC16\uC5D0 \uCC29\uC9C0",o.hard&&(l="\uAC70\uCE5C \uCC29\uB959"),h="TOUCHDOWN \xB7 "+r.name,c='<div class="landing">'+cs("\uC911\uC2EC \uC624\uCC28",o.error.toFixed(1),"m")+cs("\uCC29\uC9C0 \uD558\uAC15\uB960",o.vertical.toFixed(1),"m/s")+"</div>",o.error<=25&&o.vertical>4.5?c+='<p class="note">\uCC29\uC9C0 \uC9C1\uC804 \uC2A4\uD2F1\uC744 '+(this.opt.reverse?"\uC704\uB85C \uBC00\uC5B4":"\uC544\uB798\uB85C \uB2F9\uACA8")+" \uD558\uAC15\uB960\uC744 4.5 m/s \uC774\uD558\uB85C \uB0AE\uCDB0 \uBCF4\uC138\uC694.</p>":e.record?.improved&&(c+='<p class="note">\uC774 \uC9C0\uC810\uC758 \uCD5C\uC18C \uCC29\uB959 \uC624\uCC28\uB97C \uAE30\uB85D\uD588\uC2B5\uB2C8\uB2E4.</p>');else{let z={ground:"\uC9C0\uBA74",water:"\uC218\uBA74",rock:"\uBC14\uC704",bridge:"\uAD50\uB7C9",arch:"\uC554\uC11D \uC544\uCE58",tree:"\uB098\uBB34",building:"\uAC74\uBB3C"}[a?.kind]||"\uC9C0\uD615";l=z+" \uCDA9\uB3CC",h="FLIGHT REPORT \xB7 "+r.name,c='<p class="incident">'+(a?.part==="canopy"?"\uB099\uD558\uC0B0\uC774 "+z+"\uC5D0 \uAC78\uB838\uC2B5\uB2C8\uB2E4.":s.opening>0&&s.opening<1?"\uB099\uD558\uC0B0\uC774 \uC644\uC804\uD788 \uD3B4\uC9C8 \uACE0\uB3C4\uAC00 \uBD80\uC871\uD588\uC2B5\uB2C8\uB2E4.":a?.stalled?"\uC2E4\uC18D\uC73C\uB85C \uC591\uB825\uC774 \uC904\uC5C8\uC2B5\uB2C8\uB2E4. \uB2E4\uC74C\uC5D4 \uC870\uAE08 \uC77C\uCC0D \uC2A4\uD2F1\uC744 \uB193\uC544 \uBCF4\uC138\uC694.":a?.kind==="bridge"||a?.kind==="arch"?a.ny<-.25?"\uC544\uCE58 \uCC9C\uC7A5\uC5D0 \uB2FF\uC558\uC2B5\uB2C8\uB2E4. \uC870\uAE08 \uB2A6\uAC8C \uB2F9\uACA8 \uBCF4\uC138\uC694.":a.ny>.5?"\uC717\uBA74\uC5D0 \uB2FF\uC558\uC2B5\uB2C8\uB2E4. \uB354 \uC77C\uCC0D \uB2F9\uACA8 \uC704\uB85C \uB118\uC5B4\uAC00 \uBCF4\uC138\uC694.":"\uC544\uCE58 \uC785\uAD6C\uC5D0 \uBD80\uB52A\uD614\uC2B5\uB2C8\uB2E4. \uC77C\uCC0D \uAE09\uAC15\uD558\uD558\uAC70\uB098 \uC704\uB85C \uB118\uC5B4\uAC00\uC138\uC694.":s.y<s.world.lz.y+45&&!s.opening?"\uD3C9\uC9C0\uC5D0 \uC811\uADFC\uD560 \uB54C \uC5EC\uC720\uB97C \uB450\uACE0 \uB099\uD558\uC0B0\uC744 \uD3BC\uCCD0 \uBCF4\uC138\uC694.":"\uB9AC\uD50C\uB808\uC774\uC5D0\uC11C \uCDA9\uB3CC \uC9C1\uC804\uC758 \uBE44\uD589 \uC790\uC138\uB97C \uD655\uC778\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4.")+"</p>"}let u='<div class="stats">'+cs("\uCD5C\uACE0 \uC18D\uB3C4",Math.round(3.6*s.maxSpeed),"km/h")+cs("\uBE44\uD589 \uAC70\uB9AC",Ui(s.distance))+cs("\uD65C\uACF5 \uC2DC\uAC04",ai(s.airTime))+"</div>",f='<div class="chart-box"><canvas id="map" width="516" height="516" aria-label="\uC774\uB959 \uC9C0\uC810\uBD80\uD130 \uD604\uC7AC \uC704\uCE58\uAE4C\uC9C0 \uBE44\uD589 \uACBD\uB85C"></canvas></div>',d=i?c:mb(this.opt)+'<div class="inline-controls"><button data-action="help">'+se("guide")+'\uC870\uC791\uBC95</button><button data-action="settings">'+se("settings")+"\uC124\uC815</button></div>",g=e.recovery.find(s)>=0,x=(s.world.theme+1)%Je.length,m=o&&i?'<button id="next-site" class="alternate"><img alt="" src="'+pn(En[x].preview)+'"><span>\uB2E4\uC74C \uBE44\uD589</span><b>'+Je[x].name+"</b>"+se("arrow")+"</button>":"",p=i?hn("home","\uC2DC\uC791 \uD654\uBA74","home")+hn("replay","\uB9AC\uD50C\uB808\uC774","watch")+(g?hn("rewind","\uB418\uAC10\uAE30","rewind","primary"):hn("retry","\uB2E4\uC2DC \uB6F0\uAE30","retry","primary")):hn("home","\uC2DC\uC791 \uD654\uBA74","home")+(s.phase!=="ready"?hn("retry","\uB2E4\uC2DC \uB6F0\uAE30","retry"):"")+hn("resume","\uACC4\uC18D\uD558\uAE30","play","primary"),_=Number.isFinite(s.minClearance)&&s.minClearance<1e4?s.minClearance.toFixed(1)+" m":"\u2014",y=Number.isFinite(s.closestDistance),v=s.nearDistance>=.5?Ui(s.nearDistance):"0 m",w=i&&s.wallTime&&Math.abs(s.wallTime-s.closestTime)>2?'<button id="brush">'+se("watch")+"<span>\uCE21\uBA74 \uC2A4\uCE58\uAE30</span><b>"+s.wallGap.toFixed(1)+" m</b><em>"+ai(s.wallTime)+" \xB7 0.5\xD7</em></button>":"",S='<div class="levels"><div class="field-note"><span>\uD65C\uACF5 \uC911 \uCD5C\uC800 \uC9C0\uC0C1\uACE0</span><b>'+_+'</b></div><div class="field-note"><span>\uADFC\uC811 \uBE44\uD589 \xB7 10 m \uC774\uB0B4</span><b>'+v+"</b></div>"+(i&&y?'<button id="closest">'+se("watch")+"<span>\uCD5C\uADFC\uC811 \uC21C\uAC04</span><b>"+s.closestDistance.toFixed(1)+" m</b><em>"+ai(s.closestTime)+" \xB7 0.5\xD7</em></button>":"")+w+"</div>",E=this.opt.challenges?Yo(s.world.theme,$r(s),!0,!!o&&$r(s)===7):"",R=g?i?hn("retry",e.section?"\uC544\uCE58\uBD80\uD130 \uB2E4\uC2DC":"\uCC98\uC74C\uBD80\uD130 \uB2E4\uC2DC","retry","alternate"):hn("rewind","\uBA87 \uCD08 \uC804\uC73C\uB85C","rewind","alternate"):"",b=e.ghosts.get(s.world.theme),M=i&&o&&b?'<button class="alternate" id="pursue">'+se("formation")+"\uB0B4 \uAE30\uB85D \uB530\uB77C \uB0A0\uAE30 <b>"+Ui(b.near)+"</b>"+se("arrow")+"</button>":"",A=e.personalTrack&&s.nearDistance-e.personalTrack.near,L=o&&i&&e.chasing&&e.personalTrack?'<p class="note">'+(Math.abs(A)<.5?"\uB0B4 \uAE30\uB85D\uACFC \uAC19\uC740 \uAC70\uB9AC":"\uB0B4 \uAE30\uB85D\uBCF4\uB2E4 "+Ui(Math.abs(A))+(A>0?" \uB354 \uAE38\uAC8C":" \uB354 \uC9E7\uAC8C"))+"</p>":"",D=o&&this.opt.challenges&&$r(s)===7?'<p class="note gold">\uD55C \uBC88\uC758 \uBE44\uD589\uC73C\uB85C \uBAA8\uB4E0 \uB3C4\uC804 \uB2EC\uC131</p>':this.opt.challenges&&e.awards?.added&&i?'<p class="note">\uC0C8\uB85C \uB2EC\uC131\uD55C \uB3C4\uC804 '+Jr(e.awards.added)+"\uAC1C</p>":"",k=s.passes?'<button id="crossing">'+se("vault")+"\uC544\uCE58 \uD1B5\uACFC <b>"+Math.round(s.passSpeed*3.6)+" km/h</b><em>"+ai(s.passTime)+" \xB7 0.5\xD7</em></button>":"";this.show(t,l,h,'<div class="report">'+f+'<div class="brief">'+u+E+D+L+M+S+(i?k:"")+d+R+m+"</div></div>","<footer>"+p+"</footer>",!i);let U=this.chart=new Jl(s.world,K("map"));requestAnimationFrame(()=>{U===this.chart&&U.draw(e.trace.track,s)})}};var Ws=()=>{},Ef=[0,1,2,1,2,0,0,2];function ci(n,t,e=0){let i=n.createGain();return i.gain.value=e,i.connect(t),i}function Zo(n,t,e,i,s=.7){let r=n.createBiquadFilter();return r.type=e,r.frequency.value=i,r.Q.value=s,r.connect(t),r}function jl(n,t,e=0){if(!n.createStereoPanner)return ci(n,t,1);let i=n.createStereoPanner();return i.pan.value=e,i.connect(t),i}function ze(n,t,e,i=.055){n&&Number.isFinite(t)&&n.setTargetAtTime(t,e,i)}function Af(n,t){let e=dn(84215+t*14871),i=24e3,s=t===0?43411:t===1?83116:57916,r=1920,o=n.createBuffer(t===1?2:1,s,i);for(let a=0;a<o.numberOfChannels;a++){let c=o.getChannelData(a),l=0,h=0,u=0,f=0,d=0,g=0,x=0,m=0;for(let p=0;p<s+r;p++){let _=e()*2-1,y=_;if(t===1?(l+=(_-l)*.033,h+=(_-h)*.128,u+=(_-u)*.49,d+=(l-d)*.007,f+=(_-f)*8e-4,y=((l-d)*2.04+h*.38+u*.087+_*.024)*$(.91+f*13,.38,1.55)):t===2&&(e()<72e-5&&(g=.4+e()*.59),g*=.9981,x+=(g-x)*.021,m+=(_-m)*.007,l+=(_-l)*.054,u+=(_-u)*.52,y=(l*1.32+(u-l)*.54)*(x+.064)*$(.82+m*10,.1,1.65)),p<s)c[p]=y;else{let v=p-s,w=O(v/r);c[v]=c[v]*Math.sqrt(w)+y*Math.sqrt(1-w)}}}return o}function Cf(n,t,e,i,s){let r=n.createBufferSource();return r.loop=!0,r.buffer=t,r.playbackRate.value=i,r.connect(e),r.start(0,s),r}var Ql=class{constructor(){this.sound=!0,this.music=!1,this.site=0,this.active=!1,this.closed=!1,this.shots=new Set,this.soundRay={},this.random=dn(15084),this.reset(),this.hidden=()=>{!this.ctx||this.closed||(globalThis.document.hidden?(this.player?.pause(),this.ctx.suspend?.()?.catch(Ws)):this.active&&this.sync())},globalThis.document?.addEventListener("visibilitychange",this.hidden)}reset(){this.finished&&this.active&&this.sound&&this.air&&ze(this.air.gain,1,this.ctx.currentTime,.034),this.sinceMix=1,this.sinceScan=1,this.left=this.right=this.enclosed=0,this.close=!1,this.flank=0,this.gap=32,this.closing=0,this.lastCue=-1/0,this.recorded=!1,this.filled=!1,this.opening=0,this.sinceFlap=1,this.sincePass=1,this.finished=!1,this.lastTime=-1}configure({sound:t=this.sound,music:e=this.music,site:i=this.site}={}){this.closed||(this.sound=!!t,this.music=!!e,this.site=Number.isInteger(i)&&Ef[i]!==void 0?i:0,this.sync())}unlock(){if(!(this.closed||!this.sound&&!this.music)){if(!this.ctx){let t=globalThis.AudioContext||globalThis.webkitAudioContext;if(!t)return;try{let e=this.ctx=new t({latencyHint:"interactive"});e.resume()?.catch(Ws);let i=e.createBufferSource();i.buffer=e.createBuffer(1,1,e.sampleRate),i.connect(e.destination),i.onended=()=>i.disconnect(),i.start();let s=e.createDynamicsCompressor();s.threshold.value=-7.5,s.knee.value=5,s.ratio.value=8,s.attack.value=.003,s.release.value=.17,s.connect(e.destination);let r=ci(e,s,.83);this.score=ci(e,r),this.effects=ci(e,r),this.air=ci(e,this.effects)}catch{this.ctx?.close?.()?.catch(Ws),this.ctx=null;return}}this.sync(!0)}}build(){let t=this.ctx;this.noise=Af(t,0);let e=Af(t,1),i=Af(t,2),s=this.air,r=this.pressure=ci(t,s),o=this.cabin=Zo(t,r,"lowpass",2300,.26),a=this.slip=jl(t,s),c=this.wash=ci(t,a),l=this.shell=Zo(t,c,"bandpass",700,.71),h=this.flutter=jl(t,s),u=this.cloth=ci(t,h),f=Zo(t,u,"lowpass",4200,.45);this.bed=Cf(t,e,o,.8,.26),this.rush=Cf(t,this.noise,l,.8,.54),this.ripples=Cf(t,i,f,.8,.81),this.echo=[];for(let d of[-1,1]){let g=jl(t,s,d*.72),x=ci(t,g),m=Zo(t,x,"lowpass",1800,.22),p=t.createDelay(.38);p.delayTime.value=.19,p.connect(m),this.rush.connect(p),this.echo.push({delay:p,amount:x,wall:m})}}setActive(t){if(this.closed)return;let e=!!t;e!==this.active&&(this.active=e,e?(this.sinceMix=this.sinceScan=1,this.finished&&this.reset()):this.release(),this.sync())}sync(t=!1){let e=this.ctx;if(!e||this.closed||e.state==="closed")return;let i=this.active&&!globalThis.document?.hidden;if(this.sound&&!this.noise&&!this.disabled)try{this.build()}catch{this.disabled=!0,this.noise=null}clearTimeout(this.sleep),(i&&(this.music||this.sound)||t)&&e.state!=="running"&&e.resume()?.catch(Ws);let s=e.currentTime;ze(this.effects.gain,this.sound?1:0,s,.014),ze(this.air.gain,this.sound&&i?1:0,s,.034),this.music&&(i||t)&&this.stream(t),this.mixMusic(i&&this.music),(!i||!this.music&&!this.sound)&&(this.sleep=setTimeout(()=>{this.ctx===e&&(!this.active||!this.music&&!this.sound)&&e.suspend?.()?.catch(Ws)},1100))}stream(t){let e=this.ctx;try{if(!this.player){let r=new Audio;r.preload="metadata",r.loop=!0,r.setAttribute("playsinline","");let o=e.createMediaElementSource(r);o.connect(this.score),this.player=r,this.media=o}let i=this.player,s=rd[Ef[this.site]];this.song!==s&&(this.song=s,i.src=pn(s)),(t||i.paused)&&i.play()?.catch(Ws)}catch{}}mixMusic(t){clearTimeout(this.pauseMusic);let e=this.ctx.currentTime,i=Ef[this.site]===1?.164:.143;ze(this.score.gain,t?i:0,e,t?.35:.025),!t&&this.player&&(this.pauseMusic=setTimeout(()=>this.player?.pause(),160))}burst(t,e,i,s,r,o,a,c=0,l=0,h="snap"){let u=this.ctx;if(!this.noise||this.shots.size>=(h==="impact"?22:18))return;let f=u.currentTime+l,d=c?jl(u,this.effects,c):this.effects,g=Zo(u,d,t,e,s),x=ci(u,g),m=u.createBufferSource();m.buffer=this.noise,m.playbackRate.value=.95+.1*this.random(),m.connect(x);let p=h==="sweep";if(g.frequency.setValueAtTime(e,f),g.frequency.exponentialRampToValueAtTime(i,f+a*(p?.64:1)),x.gain.setValueAtTime(0,f),x.gain.linearRampToValueAtTime(r,f+o),p){let y=f+o+(a-o)*.36;x.gain.linearRampToValueAtTime(r*.38,y),c&&d.pan&&(d.pan.setValueAtTime(c,f+o),d.pan.linearRampToValueAtTime(c*.44,y))}x.gain.exponentialRampToValueAtTime(1e-4,f+a);let _={src:m,g:x,tail:h==="impact"};this.shots.add(_),m.onended=()=>{this.shots.delete(_),m.disconnect(),g.disconnect(),c&&d.disconnect(),x.disconnect()},m.start(f,this.random()*.44),m.stop(f+a+.01)}release(){if(!this.ctx)return;let t=this.ctx.currentTime;for(let e of this.shots){if(e.tail||e.released)continue;e.released=!0;let i=e.g.gain;if(i.cancelAndHoldAtTime)i.cancelAndHoldAtTime(t);else{let s=i.value;i.cancelScheduledValues(t),i.setValueAtTime(s,t)}i.setTargetAtTime(0,t,.009),e.src.stop(t+.045)}}event(t){if(!t||this.closed)return;let e=t.type;if(e==="exit"&&(this.reset(),this.active&&this.sound&&this.air&&ze(this.air.gain,1,this.ctx.currentTime,.03)),!(!this.sound||!this.noise)){if(e==="exit")this.burst("lowpass",440,105,.63,1.08,.008,.38,-.17),this.burst("bandpass",1750,630,.68,.51,.015,.43,-.22,.024),this.burst("bandpass",3710,1460,.86,.16,.012,.41,.22,.113),this.burst("bandpass",260,1250,.57,.3,.16,.96,.08,.17);else if(e==="flight")this.burst("bandpass",2140,580,.79,.17,.12,.64,-.31);else if(e==="pass"){if(!this.active||this.finished)return;let i=$(t.side||0,-1,1),s=i<0?-1:1;this.sincePass=0,this.burst("lowpass",540,112,.85,1.1,.02,.39,i*.26,0,"sweep"),this.burst("bandpass",3160,490,.82,.35,.026,.37,i*.77,.007,"sweep"),this.burst("bandpass",1810,377,.79,.28,.038,.49,-s*.69,.049,"sweep"),this.burst("bandpass",1170,280,.87,.23,.052,.61,s*.54,.13,"sweep")}else if(e==="line"||e==="record"){if(!this.active||this.finished)return;let i=e==="record";if(i&&this.recorded)return;let s=this.ctx.currentTime,r=$(t.side||0,-1,1)*.35;s-this.lastCue>.32&&(this.burst("bandpass",1210,650,1.26,.63,.004,.13,r),this.burst("bandpass",1970,5600,2.2,.51,.045,.19,r,.01,"sweep"),this.lastCue=s),i&&(this.recorded=!0,this.burst("bandpass",4340,2600,1.62,.51,.004,.18,-r,.118),this.burst("bandpass",1970,3900,1.11,.33,.019,.31,-r,.132,"sweep"))}else if(e==="deploy")this.burst("bandpass",3890,1470,1.8,.42,.004,.165,.43),this.burst("bandpass",750,3520,.9,.52,.07,.5,.31,.035),this.burst("bandpass",1900,420,.68,.38,.18,.69,-.26,.096);else if(e==="canopy")this.burst("lowpass",354,127,.87,.79,.012,.47),this.burst("bandpass",1340,290,1.1,.39,.02,.69,.1,.012);else if(e==="stall")for(let i=0;i<3;i++)this.burst("lowpass",380+140*i,134,.44,.72,.005,.27,i%2?.54:-.43,i*.072);else if(e==="recover")this.burst("bandpass",610,1570,.71,.33,.05,.42,-.16);else if(e==="landed"||e==="crash"){if(this.finished)return;this.finished=!0;let i=e==="crash",s=t.kind==="water",r=i?1.26+.39*O(((t.speed??54)-9)/42):t.hard?1.23:1;ze(this.air.gain,0,this.ctx.currentTime,.024),this.release(),this.burst("lowpass",i?539:379,86,.38,r*1.1,.005,.48,0,0,"impact"),i&&this.burst("bandpass",192,70,.72,.59*r,.017,.39,0,.032,"impact"),this.burst("bandpass",s?480:1980,s?3150:520,.68,.4*r,.019,.62,-.16,.012,"impact"),this.burst("bandpass",s?3610:1180,262,.46,.31*r,.057,.73,.25,.112,"impact"),i||this.burst("lowpass",435,105,.52,.72,.013,.26,.17,.13,"impact")}}}scan(t){let e=t.world;if(!e?.height)return;this.enclosed=0;let i=Math.cos(t.yaw||0),s=Math.sin(t.yaw||0);for(let r of[-1,1]){let o=t.x+s*4,a=t.z-i*4,c=e.height(o+i*r*19,a+s*r*19),l=e.height(o+i*r*52,a+s*r*52),h=Math.max(O((c-t.y+21)/26),O((l-t.y+36)/46)*.51);if(e.sandstone&&t.z<-1280&&t.z>-1500){let u=this.soundRay;if(u.t=2,e.sandstone.sweep(t.x,t.y,t.z,t.x+i*r*36,t.y+8,t.z+s*r*36,0,u),u.t<=1){let f=O(1-u.t);h=Math.max(h,.52+.48*f),this.enclosed+=.5}}r===-1?this.left=h:this.right=h}}update(t,e,i=!1){if(!this.active||!this.ctx||this.closed||!this.sound||!this.noise||!(e>0)||!t)return;let s=Number.isFinite(t.time)?t.time:0;if(this.lastTime>s+.2&&this.reset(),this.lastTime=s,t.landing||t.impact||t.phase==="landed"||t.phase==="crashed"){this.finished||this.event({...t.landing,...t.impact,type:t.landing||t.phase==="landed"?"landed":"crash"});return}if(this.sinceMix+=e,this.sinceScan+=e,this.sinceFlap+=e,this.sincePass+=e,this.sinceMix<1/32)return;let r=this.sinceMix;this.sinceMix=0;let o=this.ctx.currentTime,a=Math.max(0,t.v||0),c=$(t.opening||0),l=$(t.bank||0,-1,1),h=$(t.pressure??O(((t.maxSpeed||a)-28)/10)),u=$(((t.g??1)-.98)*.46),f=$(Math.abs(t.rollRate||0)*.49),d=$(t.separation||0),g=$(t.tuck||0),x=4*c*(1-c),m=$((a-3)/73),p=m*(1-c*.54),_=O((a-8)/34),y=$(Math.min(t.terrainDistance??32,t.clearance??32),0,32),v=$(t.terrainSide||0,-1,1),w=_*(1-c),S=O((21-y)/19)*w,E=O((11-y)/10)*w,R=Math.max(S,O((38-(t.clearance??38))/35)*w),b=r>.2?0:$((this.gap-y)/(r*27),-1,1);this.gap=y,this.closing+=(b-this.closing)*(1-Math.exp(-r*14));let M=S*this.closing;this.sinceScan>=.125&&(this.sinceScan=0,this.scan(t));let A=i?1:0,L=1+.045*Math.sin(s*3.27)+.028*Math.sin(s*7.11),D=c*$(t.brake||0),k=(.026+.219*p+.06*c+.04*f+.05*u+.027*g+.076*R+.085*E)*L;ze(this.pressure.gain,k*(1+.12*A),o),ze(this.cabin.frequency,(710+2300*m+710*f+1570*R+560*g)*(1-.41*A),o),ze(this.bed.playbackRate,.74+.49*m+.08*f+.17*g,o,.14),ze(this.slip.pan,S*v*.78+l*.16,o,.042),ze(this.wash.gain,(.012+.082*p+.054*R+.065*E+.055*x+.044*g+.038*M)*(1-.29*A),o,.036),ze(this.shell.frequency,348+830*m+710*R+950*E+480*g+310*f+820*M,o,.041),ze(this.rush.playbackRate,.72+m*.36,o,.16),ze(this.cloth.gain,.035+.085*h*(1-c)+.079*g+.09*R+.36*x+.145*c+.085*D+.21*f+.235*u+.32*d,o,.038),ze(this.ripples.playbackRate,.65+.57*m+.39*d+.25*f-.15*c,o,.07),ze(this.flutter.pan,l*.67+$(t.rollRate||0,-1,1)*.23,o,.032);for(let V=0;V<2;V++){let N=this.echo[V],X=S*Math.max(0,(V?1:-1)*v),it=Math.max(X,V?this.right:this.left),xt=.062*it+.07*R+.137*X+.084*E*(.42+X)+.096*this.enclosed;ze(N.amount.gain,xt*_*(1-c*.6)*(1-A*.19),o,.049),ze(N.wall.frequency,(790+1650*it+800*R+1080*X)*(1-.34*this.enclosed),o,.13),ze(N.delay.delayTime,.276-.21*it-.035*R,o,.22)}!this.filled&&h>.66&&(this.filled=!0,this.burst("lowpass",625,157,.55,.7,.024,.58),this.burst("bandpass",610,2100,.86,.27,.072,.42,-.23)),this.opening<.075&&c>=.075&&(this.burst("bandpass",2440,580,.88,.49,.019,.43,.28),this.burst("lowpass",738,168,.83,1.24,.012,.71)),this.opening<.46&&c>=.46&&(this.burst("lowpass",614,142,.57,1.29,.023,.89),this.burst("bandpass",1965,520,.62,.41,.056,.79,-.42)),this.opening=c;let U=Math.max(f,u,d,x,D*.45);U>.25&&this.sinceFlap>.54-.34*U&&(this.sinceFlap=-.12*this.random(),this.burst("bandpass",1100+690*this.random(),380,.76,.13+.12*U,.007,.27,l*.57));let z=this.close&&this.flank*v<-.45;if((!this.close||z)&&S>.77&&this.sincePass>.78){this.close=!0,this.sincePass=0,this.flank=v;let V=$(v+(this.right-this.left)*.29,-.91,.91),N=.69+.28*m+.38*Math.max(0,M);this.burst("lowpass",490,130,.76,.69*N,.069,.44,V*.53,0,"sweep"),this.burst("bandpass",2700+940*m,411,1.05,.31*N,.079,.46,V,.036,"sweep")}S<.3&&(this.close=!1)}dispose(){if(this.closed)return;this.closed=!0,clearTimeout(this.sleep),clearTimeout(this.pauseMusic),globalThis.document?.removeEventListener("visibilitychange",this.hidden),this.player&&(this.player.pause(),this.player.removeAttribute("src"),this.player.load(),this.media.disconnect(),this.media=this.player=null);let t=this.ctx;if(this.ctx=null,!!t){for(let e of this.shots)e.src.onended=null,e.src.disconnect();this.shots.clear();for(let e of[this.bed,this.rush,this.ripples])e&&(e.stop(),e.disconnect());this.noise=this.bed=this.rush=this.ripples=this.echo=null,this.score=this.effects=this.air=this.pressure=this.cabin=this.wash=this.slip=this.shell=this.cloth=this.flutter=null,t.close?.()?.catch(Ws)}}};var ls=K("game"),Jo=["ready","flying","replay","benchmark"],gb=["choose","kits","help","settings","journal"];var Rf=[1,.5,.25,2],If=()=>{},xb=["bellua","copper","solvik","city","luma","coral","akane","nordal"],Pf=class{constructor(){this.opt=vd(),this.sound=new Ql,this.sound.configure(this.opt),this.trace=new ma,this.ghosts=new Map,this.recovery=new la,this.panel=new Kl(this.opt),this.hud=new Hl,this.stage=new Wl(s=>this.offline(s)),this.input=new Xl(ls,this.opt,()=>this.panel.kind?"modal":this.mode,s=>this.action(s)),this.view={guide:this.opt.guide,first:this.opt.first,motion:this.opt.motion,look:this.input.look},this.stateId=0,this.time=0,this.previous=0,this.paused=null,this.frame=this.frame.bind(this),this.progress=this.progress.bind(this),this.listen();let t=new URLSearchParams(location.search),e=zn.find(s=>s.id===t.get("line")),i=e?-1:xb.indexOf(t.get("arch"));i>=0&&(this.opt.site=i),this.title(),e?this.prepare(!1,!0,!1,e):i>=0&&(this.approachSite=i,this.prepare(!1,!0))}listen(){sd(ls),K("expand").hidden=!document.fullscreenEnabled&&!document.webkitFullscreenEnabled,ls.addEventListener("click",s=>{let r=s.target.closest("button");if(!r){s.target===K("panel")&&this.action("escape");return}if(r.disabled||r.closest("[hidden]"))return;let o=r.dataset;if(o.line){let a=zn.find(c=>c.id===o.line);a&&this.prepare(!1,!1,!1,a);return}if(o.site!==void 0){this.opt.site=Number(o.site),this.showOptions(),this.closePanel();return}if(o.kit!==void 0){this.opt.kit=Number(o.kit),this.showOptions(),this.panel.open("kits",this);return}if(o.view!==void 0){this.camera(o.view==="first");return}if(o.key){o.key==="track"?this.chase(!this.chasing):(this.opt[o.key]=!this.opt[o.key],this.showOptions()),this.sound.unlock(),this.panel.open("settings",this);return}if(o.gain!==void 0){this.opt.sensitivity=Number(o.gain),this.showOptions(),this.panel.open("settings",this);return}this.action(o.action||r.id)});let t=K("seek");t.addEventListener("input",()=>{this.cursor=$(Number(t.value),this.trace.times[0],this.trace.duration),this.stage.reset(),this.hud.stamp=0,this.paintReplay(0)}),t.addEventListener("pointerdown",()=>{this.seeking=!0,this.sound.setActive(!1)});let e=()=>{this.seeking&&(this.seeking=!1,this.sound.setActive(this.playing&&this.mode==="replay"))};addEventListener("pointerup",e),addEventListener("pointercancel",e),addEventListener("resize",()=>{this.mode==="benchmark"&&(innerWidth!==this.stage.w||innerHeight!==this.stage.h)&&this.cancelTest(),this.stage.resize(),this.previous=0,this.dirty=!0});let i=()=>{this.mode==="benchmark"&&this.cancelTest(),this.mode==="flying"&&this.pause(),this.mode==="replay"&&this.transport(!1),this.input.reset(),this.previous=0};addEventListener("blur",i),document.addEventListener("visibilitychange",()=>{document.hidden&&i(),this.previous=0}),addEventListener("pagehide",i),addEventListener("fullscreenchange",()=>{K("expand").innerHTML=se(document.fullscreenElement?"collapse":"expand")}),addEventListener("keydown",s=>{if(s.key!=="Tab"||!this.panel.kind)return;let r=this.panel.el.querySelectorAll("button:not(:disabled)");if(!r.length)return;let o=r[0],a=r[r.length-1];this.panel.el.contains(document.activeElement)?s.shiftKey&&document.activeElement===o?(s.preventDefault(),a.focus()):!s.shiftKey&&document.activeElement===a&&(s.preventDefault(),o.focus()):(s.preventDefault(),o.focus())})}chase(t){this.chasing=!!t&&!!this.personalTrack,this.stage.setTrack(this.chasing?this.personalTrack.course:null),this.hud.showTrack(this.personalTrack,this.chasing),this.showOptions()}showOptions(){this.dirty=!0;let t=this.opt;this.sound.configure(this.run?{...t,site:this.run.line.site}:t),this.view.guide=!this.run&&(t.guide||this.chasing),this.view.first=t.first,this.view.motion=t.motion,yd(t),this.hud.sync(t);let e=Je[t.site];K("origin").textContent=e.origin,K("summit").textContent=e.name,K("altitude").textContent=as(e.altitude),K("thumbnail").style.backgroundImage='url("'+pn(En[t.site].preview)+'")';for(let i of ls.querySelectorAll("[data-view]:not(#hud)"))i.setAttribute("aria-pressed",String(i.dataset.view===(t.first?"first":"quarter")));K("sound").innerHTML=se(t.sound?"sound":"muted"),K("sound").setAttribute("aria-pressed",String(t.sound)),this.flight&&(this.flight.assist=t.assist,this.flight.autoDeploy=!this.run&&t.autoDeploy)}setMode(t){this.pace(!1),this.mode=t,ls.dataset.state=t,K("title").hidden=t!=="title"&&t!=="loading"&&t!=="fault",K("title").inert=t==="loading"||t==="fault",K("loading").hidden=t!=="loading",K("hud").hidden=!Jo.includes(t),this.previous=0,this.dirty=!0,this.input.reset(),this.sound.setActive(t==="flying"||t==="replay"||t==="benchmark"),Jo.includes(t)&&!this.frameId&&(this.frameId=requestAnimationFrame(this.frame))}title(){this.run=this.hud.run=null,delete ls.dataset.line,this.approachSite=null,this.chasing=!1,this.savedTrack=this.personalTrack=null,this.hud.showTrack(null,!1),this.stateId++,(this.mode==="loading"||this.mode==="fault")&&this.stage.dispose(),this.panel.close(),this.setMode("title"),this.flight=null,this.recovery.reset(),this.replayFrame=null,this.check=null,this.paused=null,this.record=null,this.trace.reset(),this.showOptions()}async prepare(t=!1,e=!1,i=!1,s=null){if(this.mode==="loading")return;e||this.sound.unlock(),this.panel.close(),this.setMode("loading");let r=++this.stateId;this.run=this.hud.run=s?new Zr(s):null,s?ls.dataset.line=s.id:delete ls.dataset.line;let o=s?{...this.opt,site:s.site,slot:s.id==="mesa",autoDeploy:!1}:this.opt;K("launch-actions").classList.toggle("approach",this.approachSite===o.site&&!t),this.sound.configure(o),this.progress(3,"\uC7A5\uBE44 \uC900\uBE44 \uC911"),K("place").textContent=s?ps[s.id].title:Je[o.site].name;try{if(!this.stage.engine&&(await new Promise(c=>requestAnimationFrame(()=>setTimeout(c,0))),r!==this.stateId))return;let a=await this.stage.load(o,this.progress);if(r!==this.stateId||!a||(!s&&!this.ghosts.has(o.site)&&this.ghosts.set(o.site,Od(o.site)),this.personalTrack=s?null:this.ghosts.get(o.site),this.chasing=!1,this.savedTrack=null,this.stage.setTrack(null),this.view.guide=!s&&o.guide,this.hud.showTrack(this.personalTrack,!1),this.flight=new vs(a,o),this.section=!1,this.trace.reset(),this.time=0,this.stage.reset(),s&&(this.run.enter(this.flight),this.time=this.flight.time,Cd(s,this.input)),await this.stage.prime(this.flight,this.view),r!==this.stateId))return;if(this.progress(100,"\uC774\uB959 \uC900\uBE44 \uC644\uB8CC"),t){this.check=new La(a,o),this.beginPass();return}this.setMode("ready"),this.hud.reset(a,o,this.mode,this.input),this.stage.resetMetrics(),i&&!document.hidden&&a.spans?.length&&this.start(!0)}catch(a){r===this.stateId&&this.offline(a)}}beginPass(){let t=this.check;this.flight=t.start(),this.time=this.flight.time,this.view.first=t.first,this.stage.reset(),this.sound.reset(),this.setMode("benchmark"),this.hud.reset(this.flight.world,{...this.opt,first:t.first},"benchmark",this.input),K("sample-bar").value=0,K("sample-label").textContent=(t.first?"1\uC778\uCE6D":"\uCFFC\uD130\uBDF0")+" \xB7 \uC900\uBE44 \uC911"}cancelTest(){this.title(),this.panel.open("settings",this)}checkFrame(t,e){let i=this.check;if(i.tick(t,this.stage.received)){if(i.rows.length===1){this.beginPass();return}this.view.first=this.opt.first,this.setMode("scores"),this.panel.open("scores",this);return}if(this.time=i.flight.time,i.elapsedMs>=Vi){let s=(i.elapsedMs-Vi)/eo,r=(i.first?"1\uC778\uCE6D \xB7 1 / 2":"\uCFFC\uD130\uBDF0 \xB7 2 / 2")+" \xB7 "+Math.ceil((1-s)*eo/1e3)+"\uCD08";K("sample-label").textContent!==r&&(K("sample-label").textContent=r),K("sample-bar").value=s}this.render(i.flight,e)}progress(t,e){K("progress").value=t,K("stage").textContent=e,K("percent").textContent=t+"%"}offline(t){this.stateId++,this.setMode("fault"),this.stage.dispose(),this.panel.open("fault",this)}start(t=!1){if(this.mode!=="ready")return;this.sound.unlock(),this.trace.reset(),this.time=0,this.setMode("flying");let e=this.flight;if(this.run){this.time=e.time,this.hold=0,this.lineReport=null,this.replayFrame=null,this.recovery.reset(),this.trace.push(e,!0),this.sound.reset(),this.hud.reset(e.world,this.opt,this.mode,this.input),this.stage.resetMetrics();return}if(e.start(),this.savedTrack=null,this.record=null,this.awards=null,this.counted=!1,this.recovery.reset(),e.previousNear=er(this.opt.site).near,e._line=e._lineStart=e._latest=e._edge=0,e._reached=e._record=!1,this.recovery.capture(e),this.trace.push(e,!0),this.section=t,t){e.popEvents();let i=e.world.spans[0];for(;e.z>i.z+355&&e.time<36&&!e.impact;)e.update(1/12),this.trace.push(e),Ah(e),this.recovery.capture(e);this.time=e.time,this.sound.reset(),e.popEvents()}this.hud.reset(e.world,this.opt,this.mode,this.input),this.events(),this.stage.resetMetrics()}flyLine(t,e){let i=this.run;if(i.done)this.hold+=e;else{i.step(t,e,this.input),this.trace.push(t,i.done);for(let s of t.popEvents())this.sound.event(s);Pd(i,this.sound),i.done&&(this.lineReport=Ed(i),i.won&&this.sound.event({type:"record"}))}this.hold<.52?this.render(t,e):this.results()}events(){this.flight.phase==="flight"&&Ah(this.flight);for(let t of this.flight.popEvents())(t.type==="line"||t.type==="record"||t.type==="goal")&&!this.opt.challenges||(this.sound.event(t),this.hud.event(t,this.opt))}pace(t){this.fast=!!t,K("pace").setAttribute("aria-pressed",String(this.fast)),K("factor").textContent=this.fast?"1\xD7":"3\xD7"}rewind(t,e=!1){let i=this.flight,s=!!i.landing,r=this.recovery.restore(i,this.trace,t,e);r&&(e&&(this.playing=this.seeking=!1,this.replayFrame=this.savedTrack=null,s&&(this.counted=!1,i.previousNear=er(this.opt.site).near,i._record=!1)),this.panel.close(),this.record=null,this.awards=null,this.paused=null,this.stage.reset(),this.time=i.time,this.setMode("flying"),this.sound.unlock(),this.sound.reset(),this.hud.reset(i.world,this.opt,this.mode,this.input),this.hud.notify(e?"\uC9C1\uC811 \uC870\uC885":Math.round(r)+"\uCD08 \uC804\uC73C\uB85C",.85,"calm"),this.render(i,0))}retry(){if(!(!this.flight||!this.stage.world)){if(this.panel.close(),this.paused=null,this.flight=new vs(this.stage.world,this.opt),this.stage.reset(),this.run)return this.flight.autoDeploy=!1,this.run=this.hud.run=new Zr(this.run.line),this.run.enter(this.flight),this.setMode("ready"),this.start();this.personalTrack=this.ghosts.get(this.opt.site),this.chase(this.chasing),this.setMode("ready"),this.start(this.section??!1)}}camera(t){let e=this.opt.first;if(this.opt.first=t,this.showOptions(),t!==e&&(this.input.yaw=this.input.pitch=this.input.look.x=this.input.look.y=0,this.input.look.zoom=1,this.stage.reset(),this.dirty=!0,this.mode!=="title")){if(this.mode==="paused"){this.render(this.flight,0);return}this.hud.notify(t?"1\uC778\uCE6D":"\uCFFC\uD130\uBDF0",1.1)}}pause(){this.mode!=="flying"&&this.mode!=="ready"||(this.paused=this.mode,this.setMode("paused"),this.run?Rd(this):this.panel.open("pause",this))}resume(){this.mode==="paused"&&(this.panel.close(),this.sound.unlock(),this.setMode(this.paused||"flying"),this.paused=null,this.hud.reset(this.flight.world,this.opt,this.mode,this.input),this.stage.resetMetrics())}closePanel(){this.panel.kind&&(this.panel.kind==="pause"?this.resume():["scores","results","fault"].includes(this.panel.kind)?this.title():this.mode==="paused"?this.panel.open("pause",this):this.panel.close())}finish(){this.trace.push(this.flight,!0);let t=this.flight.world.theme;this.savedTrack=Nd(this.flight,this.trace,this.ghosts.get(t)),this.savedTrack&&this.ghosts.set(t,this.savedTrack),this.record=Md(this.opt.site,this.flight,this.counted),this.counted=!0,this.awards=Wd(this.flight),this.results()}results(){this.setMode("results"),this.run?Id(this):this.panel.open("results",this)}replay(t=!1){if(!this.trace.length||!this.flight)return;this.panel.close(),this.stage.reset(),this.sound.unlock(),this.setMode("replay"),this.replayFrame={world:this.flight.world,wind:{}},this.hud.reset(this.flight.world,this.opt,this.mode,this.input),this.rate=t?.5:1;let e=t==="pass"?this.flight.passTime:t==="side"?this.flight.wallTime:this.flight.closestTime,i=this.trace.times[0];this.cursor=t?Math.max(i,e-1.7):i,this.seeking=!1,K("rate").textContent=this.rate+"\xD7",K("duration").textContent=ai(this.trace.duration-i),K("seek").min=i,K("seek").max=this.trace.duration,K("seek").value=this.cursor,this.transport(!0),this.paintReplay(0)}transport(t){this.mode==="replay"&&(t&&this.cursor>=this.trace.duration-.001&&(this.cursor=this.trace.times[0],this.stage.reset()),t&&this.stage.resetMetrics(),this.playing=t,this.sound.setActive(t),K("transport").innerHTML=se(t?"pause":"play"),K("transport").setAttribute("aria-label",t?"\uC77C\uC2DC\uC815\uC9C0":"\uACC4\uC18D \uC7AC\uC0DD"))}paintReplay(t){let e=this.replayFrame.passes,i=this.trace.sample(this.cursor,this.replayFrame);this.playing&&t>0&&i.passes>e&&this.sound.event({type:"pass",side:i.terrainSide}),K("seek").value=String(this.cursor);let s=K("take-controls"),r=!this.run&&(i.phase==="flight"||i.phase==="canopy")&&this.recovery.at(this.flight,this.cursor)>=0;s.disabled===r&&(s.disabled=!r);let o=K("seek-time"),a=ai(this.cursor-this.trace.times[0]);o.textContent!==a&&(o.textContent=a),this.time=this.cursor,this.render(i,t),this.cursor>=this.trace.duration&&this.playing&&this.transport(!1)}expand(){let t=document.documentElement;document.fullscreenElement||document.webkitFullscreenElement?(document.exitFullscreen||document.webkitExitFullscreen)?.call(document)?.catch(If):(t.requestFullscreen||t.webkitRequestFullscreen)?.call(t)?.catch(If)}action(t){let e=this.mode;if(e==="benchmark"){["stop","pause","escape"].includes(t)&&this.cancelTest();return}if(t==="bench"&&(e==="title"||e==="scores"))return this.prepare(!0);if(t==="expand")return this.expand();if(t==="close"||t==="ok"||t==="escape"&&this.panel.kind)return this.closePanel();if(t==="home"||t==="cancel")return this.title();if(t==="lines")return this.mode!=="title"&&this.title(),Ad(this.panel);if(this.run){if(t==="line-start"&&e==="ready")return this.start();if(t==="again"&&e==="fault")return this.prepare(!1,!1,!1,this.run.line);if(["rewind","guide","ghost","take-controls","pace","deploy","section","another","next-site","settings","help","bench","pursue"].includes(t)||(t==="enter"||t==="space")&&e==="flying")return}if(t==="next-site"&&e==="results"&&this.flight.landing)return this.opt.site=(this.flight.world.theme+1)%Je.length,this.showOptions(),this.prepare();if(t==="dive-in"&&e==="title")return this.prepare(!1,!1,!0);if(t==="again"||t==="play")return this.prepare();if(t==="resume")return this.resume();if(t==="section"&&e==="ready")return this.start(!0);if((t==="space"||t==="enter")&&e==="ready"&&this.approachSite===this.opt.site)return this.start(!0);if(t==="another"&&e==="flying"&&!this.panel.kind&&!K("another").hidden)return this.rewind(this.hud.redoTime);if(t==="rewind"&&["paused","flying","results"].includes(e)&&!["settings","help"].includes(this.panel.kind)&&this.flight)return this.rewind();if(t==="pursue"&&e==="results"&&this.flight?.landing&&this.ghosts.get(this.opt.site))return this.chasing=!0,this.retry();if(t==="ghost"&&e==="ready"&&this.personalTrack)return this.chase(!this.chasing);if(t==="guide"&&e==="ready"){if(this.chasing)return this.opt.guide=!0,this.chase(!1);this.opt.guide=!this.opt.guide,this.showOptions();return}if(t==="pace"&&e==="flying"&&this.flight.phase==="canopy"&&this.flight.clearance>24){this.pace(!this.fast);return}if(t==="retry"&&["flying","results","paused","replay"].includes(e)&&!["settings","help"].includes(this.panel.kind))return this.retry();if(gb.includes(t)&&(e==="title"||e==="paused"))return this.panel.open(t,this);if(t==="replay"&&e==="results")return this.replay();if(t==="closest"&&e==="results")return this.replay(!0);if(t==="crossing"&&e==="results")return this.replay("pass");if(t==="brush"&&e==="results"&&this.flight.wallTime)return this.replay("side");if(!(this.panel.kind&&t!=="pause")){if(t==="sound"||t==="mute"){this.opt.sound=!this.opt.sound,this.showOptions(),this.sound.unlock(),Jo.includes(e)&&this.hud.notify(this.opt.sound?"\uD6A8\uACFC\uC74C \uCF1C\uC9D0":"\uD6A8\uACFC\uC74C \uAEBC\uC9D0");return}if(["camera","quarter","first"].includes(t))return this.camera(t==="first"||t==="camera"&&!this.opt.first);if(t==="toggle"||t==="hud"){this.opt.hud=!this.opt.hud,this.showOptions();return}if(e==="paused"&&t==="pause"&&this.panel.kind==="pause")return this.resume();if(t==="pause"||t==="escape"){e==="loading"&&this.title(),e==="replay"?this.results():this.pause();return}if(t==="take-controls"&&e==="replay"&&!K("take-controls").disabled)return this.rewind(this.cursor,!0);if(t==="transport"||t==="space"&&e==="replay")return this.transport(!this.playing);if(t==="rate"){this.rate=Rf[(Rf.indexOf(this.rate)+1)%Rf.length],K("rate").textContent=this.rate+"\xD7";return}if(t==="enter"||t==="space"||t==="jump"||t==="deploy"){if(e==="title")return this.prepare();if(e==="ready")return this.start();e==="flying"&&t!=="enter"&&this.flight.deploy()&&(this.events(),this.trace.push(this.flight,!0))}}}changed(){let{x:t,y:e,zoom:i}=this.view.look;return this.dirty||this.hud.time>0||this.lastX!==t||this.lastY!==e||this.lastZoom!==i}render(t,e){let i=performance.now(),s=this.opt.motion?this.time:0,r=this.mode==="flying"?t.display():this.mode==="benchmark"?t.display(this.check.elapsedMs/(ce*1e3)-this.check.steps):t,o=this.stage.draw(r,e,this.view,s);this.hud.update(t,o,this.opt,e,this.stage.clock,this.mode,i),this.hud.stats(this.stage.clock,i),(this.mode==="flying"||this.mode==="benchmark"||this.mode==="replay"&&this.playing)&&this.sound.update(t,e,this.view.first),this.lastX=this.view.look.x,this.lastY=this.view.look.y,this.lastZoom=this.view.look.zoom,this.dirty=!1}frame(t){if(this.frameId=0,!Jo.includes(this.mode)||!this.flight)return;let e=this.previous?$((t-this.previous)*.001,0,.15):0;this.previous=t;let i=this.flight;if(this.input.poll(e),this.time+=e,this.mode==="flying"&&this.run)this.flyLine(i,e);else if(this.mode==="flying"){this.fast&&(i.phase!=="canopy"||i.clearance<=24||this.input.x||this.input.y)&&this.pace(!1);let s=this.fast?3:1;for(let r=0;r<s;r++)if(i.update(e,this.input.x,this.input.y),this.trace.push(i),this.events(),this.recovery.capture(i),r>0&&(this.time+=e),this.fast&&i.clearance<=24){this.pace(!1);break}this.render(i,e),(i.landing&&i.phaseTime>=1.94||i.impact&&i.phaseTime>=.65)&&this.finish()}else this.mode==="benchmark"?this.checkFrame(t,e):this.mode==="replay"?this.playing&&!this.seeking?(this.cursor=Math.min(this.trace.duration,this.cursor+e*this.rate),this.paintReplay(e)):this.changed()&&this.paintReplay(e):(!this.run&&this.opt.motion||this.changed())&&this.render(i,e);Jo.includes(this.mode)&&!this.frameId&&(this.frameId=requestAnimationFrame(this.frame))}},JC=new Pf;"serviceWorker"in navigator&&window.addEventListener("load",()=>{let n=()=>navigator.serviceWorker.register("../sw.js").catch(If);"requestIdleCallback"in window?window.requestIdleCallback(n,{timeout:3e3}):setTimeout(n,500)},{once:!0});})();
