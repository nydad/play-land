(()=>{var Lt={"kr.otf":"kr-8912931e1144.otf","relief-0.bin":"relief-0-fcda2f4fc99b.bin","wing-site-0.webp":"wing-site-0-43c5dd05131e.webp","relief-1.bin":"relief-1-793b3020afec.bin","wing-site-1.webp":"wing-site-1-8dd90af2768a.webp","relief-2.bin":"relief-2-088ce2c38171.bin","wing-site-2.webp":"wing-site-2-fe0ce7094d46.webp","relief-3.bin":"relief-3-91b2610040c3.bin","wing-site-3.webp":"wing-site-3-4796257061ce.webp","relief-4.bin":"relief-4-72e62909a05f.bin","wing-site-4.webp":"wing-site-4-3b6dd0a9e873.webp","relief-5.bin":"relief-5-d721860938b5.bin","wing-site-5.webp":"wing-site-5-e7343f8aac7b.webp","relief-6.bin":"relief-6-2b8fd3370f9e.bin","wing-site-6.webp":"wing-site-6-3e2d42a04230.webp","relief-7.bin":"relief-7-aa6c6216dca3.bin","wing-site-7.webp":"wing-site-7-6367a0fe258f.webp"};var nt=(i,t=0,e=1)=>Math.max(t,Math.min(e,i)),Ct=(i,t,e)=>i+(t-i)*e,B=i=>(i=nt(i),i*i*(3-2*i)),bn=(i,t,e,n)=>Ct(i,t,1-Math.exp(-e*n));function un(i){return()=>(i=Math.imul(i,1664525)+1013904223>>>0)/4294967296}var tM=Math.PI*2;var Dn=15,Qu=.48,ts=["x","y","z","pitch","bank","yaw","tuck","flare","opening","brake","v","clearance","phaseTime","g"],Pl=[64,8,8,1e4,1e4,1e4,3e4,3e4,3e4,3e4,256,16,250,1024],tf=["exit","flight","opening","canopy","landed"],ze=ts.length+1;function ef(i,t,e){let n=e*ze;t[n]=tf.indexOf(i.phase);for(let s=0;s<ts.length;s++){let r=Math.round(i[ts[s]]*Pl[s]),a=t.BYTES_PER_ELEMENT===2?32768:2147483648;if(!Number.isFinite(r)||r>=a||r<-a)throw Error("Out of range "+ts[s]+" at "+i.time);t[n+1+s]=r}}function nf(i,t,e){let n=nt(t*Dn,0,i.length/ze-1),s=Math.floor(n)*ze,r=Math.min(i.length-ze,s+ze),a=n-Math.floor(n);e.time=t,e.phase=tf[i[s]];for(let o=0;o<ts.length;o++)e[ts[o]]=ts[o]==="phaseTime"&&i[s]!==i[r]?i[s+1+o]/Pl[o]+a/Dn:Ct(i[s+1+o],i[r+1+o],a)/Pl[o];return e}function ka(i,t,e,n){if(!i||!e||t.phase==="ready"||t.phase==="crashed"||t.phase==="landed"||t.time+Qu>=i.length/(Dn*ze))return null;nf(i,t.time+Qu,n);let s=n.x-t.x,r=n.y-t.y,a=n.z-t.z,o=Math.sqrt(s*s+r*r+a*a),c=n.opening>.15?9:2.4;return n.opacity=B((o-c)/Math.max(1,c))*(1-B((o-140)/95))*(1-B((n.time-(i.length/(Dn*ze)-2))/1.5)),n.opacity>.005?n:null}var Ii=26;function Na(i,t,e){if(!t||t.time<1.7||t.phase!=="flight")return 0;let n=B((t.time-1.7)/1.6)*t.opacity;for(let s=0;s<Ii;s++){let r=s/(Ii-1),a=t.time-r*.32,o=nt(a*Dn,0,i.length/ze-1),c=o|0,l=c*ze,h=Math.min(i.length-ze,l+ze),u=o-c,f=a*4.5+s*.35,d=Math.sin(f*.68+a*5.45)*r,g=Ct(i[l+5],i[h+5],u)/1e4,x=Ct(i[l+6],i[h+6],u)/1e4,m=Ct(i[l+4],i[h+4],u)/1e4,p=.49+.05*Math.sin(f)+.62*d,_=.94+.35*r,y=e[s];y.x=Ct(i[l+1],i[h+1],u)/64+p*Math.cos(g)-_*Math.sin(x),y.y=Ct(i[l+2],i[h+2],u)/8-p*Math.sin(g)-_*Math.sin(m)+.61*r+.38*Math.sin(1.67*f)*r,y.z=Ct(i[l+3],i[h+3],u)/8+_*Math.cos(m),y.size=(.115+r*.62)*(.96+.16*Math.sin(f*1.94)),y.alpha=n*(.4+.13*Math.sin(f*1.1))*(1-B(r))*.54}return Ii}var Oa=()=>Array.from({length:Ii},()=>({})),Ll=[[[23.75,25.95,27.45]],[[22.45,25.64,27.15]],[[14.5,17.28,18.7]],[[27.85,30.7,31.95]],[[24.35,27.55,29.85]],[[18.35,21.45,23.75]],[[14.85,17.75,19.05],[26.8,28.4,30.8]],[[28.25,31.42,33.6]]];function sf(i,t,e){if(!i.guide)return null;let n=Ll[i.theme];if(!n)return null;for(let s=0;s<n.length;s++){let r=n[s];if(t<r[0]-1.15||t>=r[2]+.68)continue;nf(i.guide,t,e);let a=t<r[0]?-1:t<r[1]?0:t<r[2]?1:2;return e.action=a===-1?"ready":a===0?"up":a===1?"down":"release",e.remaining=a===2?0:(r[a+1]-t)/(a===-1?1.15:r[a+1]-r[a]),e}return null}function Pi(i,t,e,n={}){let s=Math.cos(i),r=Math.sin(i),a=Math.cos(t),o=Math.sin(t),c=Math.cos(e),l=Math.sin(e);return n.fx=r*a,n.fy=o,n.fz=-s*a,n.rx=c*s+l*r*o,n.ry=-l*a,n.rz=c*r-l*s*o,n.ux=l*s-c*r*o,n.uy=c*a,n.uz=l*r+c*s*o,n.yaw=i,n.pitch=t,n.bank=e,n}function wn(i,t,e,n,s,r,a={}){t-=i.x,e-=i.y,n-=i.z;let o=a.d=t*i.fx+e*i.fy+n*i.fz,c=r*i.focal/Math.max(.1,o);return a.x=s*.5+c*(t*i.rx+e*i.ry+n*i.rz),a.y=r*.5-c*(t*i.ux+e*i.uy+n*i.uz),a}function Ds(i,t,e){return i*(Math.sin(e*(t<0?9.2:8.4))+.48*Math.sin(e*(t<0?19.3:23.1)))}var Ba=B(.188/.86);function Us(i,t){let e=nt(i.bank*1.3,-1,1),{tuck:n,flare:s}=i;return t.cx=-e*.016*(1-.47*Ba),t.cy=-.005+.117*s+n*.048,t.cz=-.182+(n*.52-s*.132)*(1-.9*Ba),t.hx=.946-(.219*Math.pow(n,1.4)-.031*s)*(1-.47*Ba),t.hy=-e*.096,t.hz=e*.047*(1-.9*Ba),t}var en=[{name:"\uC560\uD504\uD130\uBC88",color:16737303,accent:16773584},{name:"\uBCFC\uD2B8",color:13039672,accent:1170621},{name:"\uB9C8\uB9B0",color:55551,accent:16646143},{name:"\uC624\uB85C\uB77C",color:10706431,accent:6681087},{name:"\uD50C\uB808\uC5B4",color:16068437,accent:16766528},{name:"\uD3F4\uB77C",color:16120831,accent:3321066}],Ul=en.map((i,t)=>"wing-pilot-kit-"+t+".webp"),Va=en.map((i,t)=>"wing-pilot-flight-"+t+".webp"),am=2*Math.PI,rf=i=>Math.max(-1,Math.min(1,i));function Ha(i,t,e,n){let s=(1+Math.min(1,(i.v||0)/88))*.006;return Us(i,n),n.x=n.cx+t*n.hx,n.y=n.cy+t*n.hy+Ds(s,t,e),n.z=n.cz+t*n.hz,n}var om=288,af=6,cf=.806;function cm(i){let t=0,e=.34,n=0,s=0;if(i<25){t=(i%5-2)*.445;let o=(Math.floor(i/5)-2)*.5;e=Math.max(0,-o),n=Math.max(0,o)}else s=(i-24)*am/12;let r=.5+i*.08,a=1.57+.7*n-.67*e;return{bank:t,tuck:e,flare:n,spin:s,v:64,time:r,rise:a,reach:4.26,fit:cf*1.28}}var Dl=[];function of(i,t){let e=Ha(i,t,i.time,{}),n=i.bank+i.spin,s=Math.cos(n),r=Math.sin(n),a=e.x*s+e.y*r,o=-e.x*r+e.y*s,c=i.side||0,l=Math.hypot(c,i.reach),h=Math.hypot(i.rise,l),u=(a*i.reach-e.z*c)/l,f=(a*c+e.z*i.reach)/l,d=(o*l-f*i.rise)/h,g=h-(o*i.rise+f*l)/h,x=i.fit*h/(2.48*g);return{x:(u*s-d*r)*x,y:-(u*r+d*s)*x}}function lm(i){let t=cm(i),e=of(t,-1),n=of(t,1),s=n.x-e.x,r=n.y-e.y,a=1/(s*s+r*r);return{x:e.x,y:e.y,dx:s*a,dy:r*a}}function hm(i,t,e,n,s,r){let a=t.cam,o=t.pilot,c=o.left,l=o.right,h=o.x-a.x,u=o.y-a.y,f=o.z-a.z,d=h*a.fx+u*a.fy+f*a.fz,g=(h*a.rx+u*a.ry+f*a.rz)/d,x=(h*a.ux+u*a.uy+f*a.uz)/d,m=c.x-a.x,p=c.y-a.y,_=c.z-a.z,y=l.x-a.x,v=l.y-a.y,w=l.z-a.z,S=m*a.fx+p*a.fy+_*a.fz,A=y*a.fx+v*a.fy+w*a.fz;if(Math.min(S,A,d)<.25)return!1;let R=r*d/2.05,b=(m*a.rx+p*a.ry+_*a.rz)/S,M=(m*a.ux+p*a.uy+_*a.uz)/S,C=(y*a.rx+v*a.ry+w*a.rz)/A,L=(y*a.ux+v*a.uy+w*a.uz)/A,D=(C-b)*R,U=(M-L)*R,F=Dl[e]??(Dl[e]=lm(e)),z=D*F.dx+U*F.dy,W=U*F.dx-D*F.dy,N=n+R*(b-g)-z*F.x+W*F.y,X=s+R*(x-M)-W*F.x-z*F.y;return i.transform(z,W,-W,z,N,X),!0}function zl(i,t,e,n,s,r,a,o,c,l){let h=om,u=t[Va[n]];if(!u||a<=0)return;let f=Math.round(2*rf((e.bank||0)/.89)),g=12+Math.round(2*rf((e.flare||0)-(e.tuck||0)))*5+f;if(i.save(),!(l?.pilot?.left&&hm(i,l,g,s,r,a))){let x=a/cf;i.translate(s,r),i.rotate(o),i.scale(x,x)}i.drawImage(u,g%af*h,Math.floor(g/af)*h,h,h,-.5,-.5,1,1),i.restore()}function ci(i,t,e,n,s,r,a,o,c,l,h,u=3){return{id:i,style:t,x:e,z:-n,y:s,depth:r,top:a,half:o,radius:c,pier:l,rise:h,count:u,angle:0}}var um=[[ci(0,"stone",9,984,2172,7,3.9,142,36,9,30)],[ci(0,"rock",-15,960,1715,20,11,154,34,19,40)],[ci(0,"steel",18,560,1036,12,7,148,39,7,30)],[ci(0,"steel",-12,1200,1564,14.5,6,155,23,6,24,5)],[ci(0,"rock",19,1080,2619,20,10.2,162,35,21,32)],[ci(0,"rock",-10,760,844,18,10,171,39,19,45)],[ci(0,"stone",0,600,2053,8.8,5.4,138,31,11,24),ci(1,"steel",19,1080,1876,11,6,142,22,7,21,5)],[ci(0,"rock",-24,1240,1755,16,9,165,36,17,37)]];function Un(i){return um[i.theme]||[]}function Jn(i,t){return i.y+i.top+(i.style==="rock"?1.75*Math.sin(t*.093+.8)+1.31*Math.sin(t*.157-1.1)+2.95*Math.sin(t*.042-.35):0)}var zs=.38,Sn=.85,Zn=32;function Fs(i,t,e){let n=Math.PI*(e/Zn-.5),s=Math.sin(n),r=Math.cos(n),a=t*(i.radius*2+i.pier)+i.radius*s,o=i.y-i.rise*(1-r);if(i.style==="rock"&&e>0&&e<Zn){let c=i.z*.039+t*2.41,l=t?1:.56,h=Math.sin(c+n*3)+.47*Math.sin(c*3-n*8);a+=r*r*l*(t?4.25:4.6*s)*h;let u=Math.sin(c*2+e*.76)+.47*Math.cos(e*1.9-c),f=t?3.4+Math.sin(c)*3.75:0;o+=r*(l*(t?1:s)*2.7*u-f)}return{u:a,y:o}}var fm=[[[-49,24,42,95,-.22,18,.35,.74],[100,64,83,165,.23,45,.39,.66],[-164,237,129,371,-.34,176,.35,.66],[289,344,204,385,.07,112,.23,.45],[142,602,92,270,-.34,389,.34,.52],[-224,869,165,560,.11,326,.42,.48],[280,1088,239,574,.24,561,.35,.38],[-152,1328,131,344,-.31,625,.26,.44],[305,1502,327,506,.36,696,.43,.58],[-537,1360,395,788,-.4,454,.36,.42],[-803,420,384,928,-.4,-79,.31,.25],[438,295,203,535,-.19,-87,.61,.19],[-666,995,168,421,.37,90,.76,.2],[242,1219,192,593,.58,577,.412,.34],[892,558,468,999,.48,35,.31,.3],[-1453,2030,696,1510,-.64,224,.39,.26],[1328,1030,753,1127,.34,-134,.61,.22]],[[62,31,59,99,.18,9,.11,.86],[-53,1,32,50,-.38,-3,.13,.84],[-134,215,90,193,-.18,109,.16,.82],[247,284,154,300,.55,191,.18,.8],[-377,538,281,410,-.51,233,.09,.76],[127,649,62,235,-.36,383,.11,.8],[444,778,203,426,.51,211,.15,.69],[-158,949,82,355,.28,466,.23,.74],[237,1072,159,240,.24,475,.22,.81],[99,1390,47,184,-.32,639,.29,.69],[-292,1526,231,663,-.27,562,.25,.7],[590,1617,501,506,.06,595,.25,.67],[786,806,323,476,.58,92,.24,.75],[-1120,884,709,1202,.23,33,.11,.73],[1301,2741,395,770,-.22,408,.08,.76],[-723,3079,280,479,.77,519,.04,.68]],[[-54,35,43,103,-.12,2,.35,.76],[68,9,48,65,.25,37,.34,.68],[-236,242,176,560,-.07,14,.48,.59],[168,345,120,369,.3,234,.38,.55],[-154,675,106,322,.17,387,.25,.61],[679,883,212,411,.48,562,.49,.51],[-341,978,209,540,-.27,322,.34,.43],[176,1196,107,293,-.19,548,.47,.58],[-144,1377,117,357,.48,642,.29,.56],[-573,1556,418,920,.25,446,.5,.57],[-852,2316,455,386,.26,833,.45,.53],[-1062,865,553,1534,-.42,29,.27,.44],[971,2027,302,341,.43,958,.17,.28],[1529,2390,346,762,.24,1106,.04,.31],[2088,1231,852,1788,.54,-70,.24,.27]],[[47,20,41,94,.1,-2,.33,.72],[-65,21,44,91,-.31,27,.53,.74],[-152,327,102,410,-.15,105,.39,.38],[242,296,165,493,.12,108,.23,.34],[127,565,87,175,-.36,357,.4,.54],[-213,731,143,314,.29,348,.35,.53],[247,917,149,415,-.29,342,.27,.51],[-113,1131,58,183,-.34,507,.27,.61],[-431,1211,101,235,.6,589,.43,.51],[244,1487,174,465,.44,571,.25,.52],[481,1598,243,612,-.21,762,.48,.36],[865,1903,414,709,.59,699,.61,.27],[-894,202,611,1075,-.29,-42,.4,.33],[1077,864,789,1176,.19,-67,.31,.33],[-1398,1665,344,527,-.26,746,.28,.31]],[[-47,27,39,118,-.13,4,.63,.73],[108,47,81,175,.35,-36,.43,.67],[-200,278,153,416,-.3,47,.47,.52],[229,352,127,404,-.13,178,.29,.46],[-111,597,55,304,.21,337,.37,.58],[451,661,234,639,.48,75,.46,.36],[-268,856,178,464,-.24,240,.54,.43],[199,1016,151,491,-.2,478,.41,.52],[-187,1330,144,428,.39,549,.34,.49],[187,1527,110,435,-.34,681,.45,.46],[-456,1454,262,671,-.4,509,.49,.34],[486,1703,364,719,.63,716,.44,.44],[-802,786,460,1443,.28,-177,.23,.22],[916,942,378,1598,.19,-294,.47,.25],[-1371,2076,702,1525,-.58,-106,.36,.22],[1514,2366,469,1481,.38,219,.25,.2]],[[64,38,49,149,.22,19,.47,.76],[-42,6,29,64,-.21,21,.21,.8],[-196,337,148,417,-.42,214,.38,.72],[152,329,76,345,.12,99,.47,.61],[369,612,298,662,.48,186,.37,.62],[-164,682,128,319,-.36,419,.38,.73],[137,890,84,271,-.31,428,.46,.67],[-318,793,141,320,.45,468,.4,.52],[264,1307,215,601,.07,487,.54,.59],[-224,1214,71,214,.23,559,.38,.72],[587,1669,410,591,.33,577,.38,.55],[913,594,598,1230,.28,19,.39,.5],[-668,1339,133,184,-.77,776,.17,.72],[-913,1854,124,137,.58,992,.05,.69],[-623,2373,121,293,.53,1082,.11,.62],[-361,1600,115,186,.11,991,.17,.71],[-576,1545,83,157,.45,939,.18,.64],[-477,1436,68,85,-.11,1075,.15,.54],[-1372,3108,543,210,.21,1002,.18,.61]],[[56,24,49,98,.23,16,.51,.67],[-67,31,47,120,-.25,-2,.46,.72],[194,296,137,366,-.07,123,.32,.53],[-257,357,176,520,-.35,51,.32,.4],[-115,586,54,261,.29,369,.48,.65],[255,712,182,281,-.14,327,.44,.49],[-390,962,290,343,.4,388,.45,.41],[152,1049,88,348,.29,488,.46,.55],[-126,1272,77,369,-.31,552,.27,.49],[283,1448,225,492,-.45,616,.18,.53],[-522,1588,337,602,-.46,588,.39,.37],[864,785,467,933,.47,11,.25,.24],[-967,744,550,1215,-.45,46,.28,.25],[1257,1616,603,925,.21,501,.32,.31],[-1050,2427,505,901,.18,572,.29,.32]],[[-57,34,43,133,-.29,-3,.47,.78],[48,14,36,82,.29,15,.54,.71],[183,265,136,376,.29,136,.49,.62],[-184,361,96,401,.14,83,.42,.54],[136,602,79,359,-.24,359,.39,.68],[-309,758,239,555,-.1,304,.42,.63],[354,961,261,435,.21,361,.47,.6],[-140,1018,84,249,.26,481,.31,.71],[132,1309,87,426,-.3,573,.4,.56],[-253,1539,189,568,.35,596,.45,.58],[347,1662,235,421,.22,675,.29,.53],[-727,1274,442,1154,-.36,181,.42,.49],[1021,1124,551,1303,.36,-12,.31,.41],[-1251,437,754,1123,.62,-151,.37,.32],[1271,2464,504,533,-.24,797,.39,.58],[1952,3106,476,363,.48,913,.2,.42]]],dm=[[[-22,56,21,66,.06,30,.56,.23],[-46,122,42,102,-.19,90,.43,.32],[42,212,45,105,-.09,137,.46,.19],[57,297,45,97,.14,155,.49,.28],[-32,338,36,99,.13,208,.28,.22]],[[26,39,22,49,-.04,25,.43,.24],[52,124,53,114,.27,89,.44,.21],[-74,303,67,180,.04,167,.33,.24]],[[-55,116,52,134,.05,91,.41,.25],[89,195,74,125,.04,109,.48,.38]],[[-34,77,33,83,.08,34,.5,.17],[69,214,57,153,-.06,101,.36,.24],[-102,336,82,162,.04,202,.29,.27]],[[34,101,37,78,.09,40,.76,.21],[65,167,52,88,.3,71,.43,.31],[-48,265,44,150,-.07,164,.36,.18]],[],[[-27,91,26,92,-.04,62,.64,.22],[60,173,55,135,.04,101,.39,.41],[-65,310,62,174,-.12,136,.32,.23]],[[56,120,50,119,.15,52,.48,.36],[-89,216,71,130,-.06,129,.42,.31],[79,308,76,128,-.07,149,.35,.22]]];function pm(i,t,e,n,s,r,a){let o=1.37*he(.053*e+.011*t,s)+.61*he(.221*e,s+.009*t);for(let c of dm[i]){let l=e-c[1],h=l/c[3];if(Math.abs(h)>1.02)continue;let u=(t-c[0]-l*c[4]+o)/c[2],f=Math.max(Math.abs(u+h*.22),Math.abs(h-u*.16)*1.11,Math.sqrt(.92*u*u+h*h));if(f>=1)continue;let d=.68-.07*Math.abs(h)+.065*r,g=B((f-d)/(1-d)),x=-c[5]-l*c[6]-Math.abs(u)*c[2]*c[7]-c[2]*(.265*f*f+.57*g)+r*4.8+a*1.65+1.17*o,m=Ct(x,n,g);m>n&&(n=ks(n,m,1.6*(1-g)+.001))}return n}var mm=[[[-195,1644,325,287,.44,779,.31,.68],[11,1679,112,304,-.16,817,.37,.54],[86,1802,413,460,-.32,913,.4,.59],[68,2015,342,258,-.43,988,.46,.42],[-304,1726,167,328,.58,364,.18,.39],[-206,1693,124,310,.02,410,.62,.46],[-170,1578,116,211,.18,584,.53,.57],[-148,1848,103,180,-.37,685,.55,.36],[-27,1655,47,219,.05,662,.42,.42],[-33,1730,44,178,-.1,731,.06,.61],[97,1589,94,258,-.22,766,.53,.65],[331,1889,246,448,-.37,498,.23,.32],[235,1845,136,296,.21,654,.71,.35],[183,2005,74,174,-.14,731,.32,.33],[65,1969,65,227,-.09,721,.53,.41],[57,2040,53,175,-.01,841,.15,.45],[-18,2082,143,185,.31,933,.25,.71],[-152,2048,162,238,.39,784,.14,.48]],[[165,1693,377,264,-.68,923,.13,.81],[-42,1872,319,214,-.11,975,.09,.73],[294,1660,218,248,-.34,523,.1,.85],[148,1613,76,203,-.11,566,.05,.79],[164,1813,113,155,.28,714,.18,.77],[25,1624,28,201,-.06,638,.13,.81],[26,1725,36,118,.1,722,.23,.78],[-80,1617,110,206,-.18,771,.26,.79],[-184,1791,131,249,.18,678,.1,.73],[-192,1890,97,153,-.41,588,.15,.81],[-39,1882,115,137,.21,869,.19,.86],[-46,1901,22,124,.1,832,.27,.78],[174,1906,181,192,.45,822,.22,.71],[331,1954,125,146,-.43,633,.11,.74]],[[-182,1764,509,333,-.52,877,.49,.65],[-331,1839,262,460,-.12,404,.54,.33],[-282,1678,266,367,-.49,624,.63,.47],[-123,1738,119,251,.24,684,.56,.54],[21,1656,156,251,-.31,765,.37,.76],[164,1776,137,181,.37,934,.32,.59],[79,1942,162,298,-.12,955,.28,.62],[64,1923,39,217,-.04,715,.26,.53],[67,1997,52,186,.03,817,.62,.43],[191,1904,83,198,-.38,846,.41,.35],[-241,2268,467,426,.47,1024,.33,.46],[-208,2237,204,275,.5,719,.29,.47],[-117,2281,121,175,-.12,839,.63,.43],[-2,2234,31,171,.01,884,.28,.48],[7,2237,157,161,-.41,978,.21,.65],[143,2298,133,193,-.24,1023,.34,.52],[336,2160,114,161,-.14,970,.25,.61]],[[-226,1603,512,342,.39,838,.38,.71],[-296,1520,225,272,-.23,542,.51,.56],[-198,1635,112,273,.29,655,.64,.59],[147,1611,295,260,.42,848,.48,.61],[35,1552,55,180,.08,679,.84,.65],[43,1620,61,153,.19,716,.38,.67],[224,1638,175,248,.31,583,.74,.52],[-152,1771,235,191,-.62,854,.31,.58],[-18,1778,145,159,.4,839,.34,.69],[-75,1723,101,163,.23,820,.27,.68],[-53,1762,52,143,.07,786,.33,.7],[106,1737,89,199,.31,824,.39,.57]],[[78,1874,438,433,-.2,913,.43,.65],[-196,2127,601,541,.52,1055,.44,.61],[183,2352,584,423,-.48,1106,.43,.71],[-457,1980,264,476,.59,284,.63,.28],[-286,1755,158,345,-.17,507,.46,.31],[-159,1913,104,371,.14,486,.25,.26],[-117,2032,86,308,.06,680,.58,.45],[52,1846,58,269,-.08,683,.94,.26],[71,1739,47,193,-.09,817,.57,.34],[51,1928,48,173,.15,808,.27,.49],[447,1981,328,419,-.72,285,.47,.29],[239,1972,156,360,.13,627,.61,.38],[196,2020,131,276,-.25,759,.49,.33],[-26,2149,41,205,.05,855,.73,.37],[-216,2323,194,292,-.59,714,.16,.31],[-124,2443,121,313,.18,841,.35,.41],[57,2282,163,165,.36,1036,.48,.63],[126,2307,106,278,-.12,992,.53,.29],[167,2503,264,253,-.43,1063,.49,.61],[48,2438,55,199,-.04,1004,.53,.52],[46,2337,66,128,-.09,979,.48,.59],[168,2611,185,245,.63,1078,.16,.39]],[[77,1620,330,301,-.31,853,.54,.75],[287,1777,216,297,-.24,593,.41,.57],[171,1589,92,200,-.15,712,.22,.62],[20,1666,159,202,-.49,771,.31,.71],[-109,1670,81,128,-.42,810,.26,.64],[-74,1602,57,95,-.31,645,.12,.79],[-218,1725,93,136,-.13,804,.14,.71],[43,1790,92,181,.25,911,.47,.59],[39,1821,62,127,.18,728,.21,.72],[20,1827,41,94,-.05,702,.16,.7],[177,2072,357,272,.71,963,.33,.67],[184,2186,111,230,.05,799,.41,.65],[-137,2159,195,231,-.49,1067,.22,.6],[-70,2135,38,157,.06,826,.24,.64],[-143,2103,59,154,-.38,927,.07,.73],[-245,2013,88,131,-.41,835,.14,.64],[-278,2211,103,116,.72,992,.28,.73]],[[57,1573,391,249,-.52,806,.25,.69],[108,1830,452,263,.69,912,.42,.71],[-72,1953,359,201,-.61,970,.34,.63],[244,1603,171,232,-.32,661,.64,.62],[-214,1618,144,186,.45,631,.37,.67],[-118,1590,42,112,.08,646,.42,.7],[31,1574,142,171,.69,774,.42,.82],[92,1623,117,145,-.52,817,.63,.65],[-72,1776,151,196,-.42,860,.21,.71],[-25,1753,50,185,-.02,784,.52,.67],[-28,1809,41,121,.09,766,.48,.65],[-107,1798,149,188,.24,843,.54,.76],[7,1552,122,141,.11,767,.46,.67],[225,1811,156,226,.33,639,.42,.68],[121,1905,121,173,-.47,871,.44,.66],[23,1941,132,123,.35,903,.37,.72],[41,1949,21,122,-.03,862,.42,.62],[50,1909,87,152,-.18,901,.33,.72],[-184,1917,146,211,.34,729,.53,.6]],[[-178,1794,509,316,-.93,928,.44,.81],[159,1978,629,299,-.72,957,.38,.77],[-116,2210,514,282,-1.21,1043,.45,.78],[-82,2406,566,262,.87,1189,.43,.68],[198,1800,214,259,-.38,774,.49,.74],[119,1713,71,124,-.42,668,.56,.74],[-16,1703,157,201,-.86,801,.5,.75],[-65,1841,43,133,-.02,756,.56,.68],[-64,1806,27,114,-.03,713,.44,.71],[-322,1851,156,289,-.67,603,.36,.66],[156,1984,94,257,.14,655,.39,.68],[95,1993,51,217,-.12,769,.61,.54],[15,2067,46,130,-.07,868,.45,.63],[13,2121,30,169,.03,866,.4,.63],[-170,2082,117,252,-.32,815,.33,.69],[-254,2251,171,243,.15,676,.41,.67],[-32,2266,176,113,-.23,1016,.26,.77],[-52,2303,22,128,.01,962,.22,.68],[-148,2382,99,178,.26,899,.46,.65],[135,2468,116,212,-.19,981,.16,.6],[-73,2493,209,167,.47,1094,.14,.76]]];function gm(i,t,e,n,s,r,a,o,c){let l=t*.016+e*.006+s,h=e*.019-t*.004-s,u=Math.abs(Ga(l,h)+.14),f=Math.abs(Ga(2.67*l-h,1.93*h+.51*l)-.12),d=6.8*a-4.4*u+1.5*o,g=10*r+5.5*f+1.65*c,x=i===4?.85:i===0?.38:i===6?.3:.1,m=lf(mm[i],t+d,e+g,n,x),p=B((m-n)/27),_=i===4||i===7,y=6.8*Fe(u/.19)+3.7*Fe(f/.17),v=5*o+1.9*c+7.5*r+3.1-y;return m+=p*(_?.66:1)*v,i===1&&(m+=p*(4.8*Math.sin(.103*m+.0011*t)+2.6*Math.sin(.244*m-.0011*e))),m}var xm=[[31,346,847,1460,1,1.08],[26,458,972,1330,-1,.57],[38,536,775,1610,1,.93],[34,394,960,1445,-1,.64],[30,487,1130,1760,1,1.33],[23,480,809,1310,-1,.38],[34,325,1045,1405,-1,.75],[26,487,835,1625,1,.89]],Tn;function vm(){Tn=new Float32Array(65536);for(let i=0,t=2047237946;i<Tn.length;i++)t^=t<<13,t^=t>>>17,t^=t<<5,Tn[i]=t/2147483648}function he(i,t){let e=Math.floor(i),n=Math.floor(t),s=e+(n<<8)&65535,r=i-e,a=t-n,o=r*r*(3-2*r),c=a*a*(3-2*a),l=Tn[s],h=Tn[s+256&65535],u=l+o*(Tn[s+1&65535]-l),f=h+o*(Tn[s+257&65535]-h);return u+c*(f-u)}function Ga(i,t){let e=Math.floor(i),n=Math.floor(t),s=e+(n<<8)&65535,r=Tn[s],a=Tn[s+1&65535],o=Tn[s+256&65535],c=Tn[s+257&65535],l=i-e,h=t-n;return l+h<=1?r+l*(a-r)+h*(o-r):c+(1-l)*(o-c)+(1-h)*(a-c)}function Fe(i){let t=nt(1-i*i);return t*t}function ks(i,t,e){let n=Math.max(0,e-Math.abs(i-t));return Math.max(i,t)+.25*n*n/e}function lf(i,t,e,n,s){let r=n;for(let a=0;a<i.length;a++){let o=i[a],c=e-o[1];if(Math.abs(c)>o[3])continue;let l=t-o[0]-c*o[4];if(Math.abs(l)>o[2])continue;let h=l*l/(o[2]*o[2])+c*c/(o[3]*o[3]);if(h>=1)continue;let u=o[7],f=l/o[2],d=c/o[3],g=(a%3-1)*.16,x=Math.abs(f+.45*d),m=Math.abs((.84+g)*d-(.54-g)*f),p=Math.abs(d-(.15+g)*f),_=Math.max(Math.sqrt(h),x,m*1.18,p*1.1);if(_>=1)continue;let y=Math.abs(l)/o[2]*.6+Math.abs(c)/o[3]*.4,v=Math.min(o[2],o[3]),w=-o[5]-c*o[6]-(_*.28+h*.72+s*y)*v*(1.17-u),S=B((w-n-1.2*v)/(3.4*v)),A=u*(1-.38*S),R=1-B((_-A)/(1-A)),b=w-v*(1-R)*(u>.55?1.6:1.15),M=Ct(n,b,R);M>n&&(r=ks(r,M,Math.min(12,v*.06)*R+.001))}return r}function ym(i,t,e,n,s,r,a){let o=i===2,c=i===5,l=o||c,h=c?-t:o?t:t*s,u=197*he(e*.0011,i*13+3)+39*he(e*.004,i*16+87),f=220*Fe((e-n-470)/624),d=Fe((e-1120)/1170),g=c?584-373*d:o?667-386*d:720,x=h-g-u+(l?f:0),m=254+110*he(t*.001+e*.0014,17+i),p=l?B((x+181)/(c?202:326)):Fe(x/m),_=310*he(t*9e-4+1,e*53e-5-i)+119*he(t*.0018,e*.0019+i),y=Math.abs(t+_)-701,v=B((e-n+864)/2150),S=Math.abs(t+.68*_+238*s)-609-v*(973+.42*Math.max(0,e-3890)),A=Ct(y,S,v),R=x+(h-g-x)*B((e-n)/1286),b=c?1-B((R-236)/856):o?1-B((R+521)/394)*B((1540-R)/854):1,M=Math.max(A/1560,-e/965);i===3&&(M*=.32+.68*B((n+875-e)/1800));let C=r*B(M)*b*(1-.57*v-.21*B((e-5250)/2320)),L=t*72e-5+he(t*94e-5+2,e*.00113+i)*.33+3.74*i,D=e*57e-5+he(e*.00132-3,t*.00106)*.24,U=he(L,D),F=1-Math.abs(he(L*.65+D*1.97,D*.93-L*1.67)),z=1-Math.abs(he(D*4.61+L*1.12,L*3.23-D*2.16)),W=1-Math.abs(he(L*6.12+D*5.48,D*7.91-L*6.28)),N=C*(1260-715*U+F*(438+341*z+101*W)+36*a),X=a*12.5+7.1*he(t*.0021,e*.002+i),it=1-B((e-n-93)/2875),vt=(8.7*a+21*he(.0016*e,i-t*.0013))*B((e-n+320)/1031),St=B((Math.abs(t)-1090)/1120)*v,Rt=F*(z+.4)*St*(l?105:272)*b,Xt=p*(l?152:117),$=(l?92:22)*B((e-n-457+_)/(2039+i*113));return N+X*it+vt+Rt-Xt-$}function hf(i,t,e){Tn||vm();let n=i.theme,s=xm[n],r=-i.lz.z,a=i.exit.y,o=17.91*n,c=t*.0147+e*.0064+o,l=e*.0113-t*.0079-o,h=he(c*.41,l*.41),u=he((c+l*.8)*2.9,(l-c*.66)*2.9),f=he((c-l*.36)*9,(l+c*.25)*9),d=Math.abs(t),g=he(e*.0068+o,t*.0041),x=B(d/520)*64,m=1-.48*B((d-135)/243),p=t+18*he(l*.73,c*.77)+m*(3.8*u+.73*f)+x*he(l*.18,c*.23),_=e+31*he(l*.39+3,c*.45)+7*he(c-.5,l*.84)+1.52*f+x*he(c*.22,l*.15),y=s[4],v=ym(n,p,_,r,y,s[5],h),w=v-i.site.drop;if(e<5200&&d<4200){let U=s[3]-_+145*Math.sin(p*.006+o)+91*g,F=1-B((d-280)/940);if(n===2||n===5||n===3){let Mt=n===2?p:-p,Ot=Fe((e-(n===2?763:1090))/945),Ut=n===3?190:97;F*=1-B((Mt+69*h-Ut)/(n===3?242:156))*Math.min(1,Ot*2.65)}let z=-387-.37*e+118*h+56*g+24*u;w=ks(w,Ct(w-40,z,F*B((U+481)/559)),24);let W=n===4?1.16:n===0?.65:n===7?.32:n===6?.27:0,N=B((d-34)/107)*B((3120-e)/910),X=t*.009+e*.0041+o+.075*h,it=e*.0088-t*.0051-o+.055*g,vt=1-Math.abs(Ga(X,it)-.24),St=1-Math.abs(Ga(2.82*X+.43*it,X*.52-2.73*it)+.19),Rt=N*(18*vt+8*St-16);w=lf(fm[n],p+Rt,_-.63*Rt,w,W);let Xt=y*(p*.7+t*.3),Nt=43*Math.sin(e*.0056+o)+34*g,$=n===2||n===5,q=(n===4?107:n===6?252:n===1?156:n===3?175:n===7?126:190)+74*h+55*g,Q=(Xt-Nt)/Math.max(82,q),st=Fe((e-s[1]-p*.53)/181),dt=Fe((e-s[2]+p*.72)/205),xt=e-s[3]+68*h+112*g+p*y*.52,I=.355*e+205+42*st+33*dt+19*g-12*h-24*B((2200-a)/650),at=$||n===3?B((Xt-59)/139)*B((e-315)/250):0,tt=-I-130*Q*Q-at*($?1320:1010),lt=Fe((p*y-125-93*g)/84)*Fe((e-s[1])/261),K=Fe((p*y+141+52*h)/116)*Fe((e-s[2]-253)/309),_t=lt+K;w=ks(w,Ct(w-17,-.39*e-136,Math.min(1,_t*1.65)),11),w=ks(w,Ct(w-34,tt,(1-B((xt+67)/150))*B((e+112)/161)),19);let ht=B((d-33)/88),At=Fe((p*y-167-85*g+.18*(_-s[1]))/93),Zt=Fe((p*y+143-57*h-.24*(_-s[2]))/68);w-=ht*(At*118+Zt*86)*B((e-35)/135)*B((s[3]+216-e)/318);let te=n===4||n===7,P=(te?3.6:5.5)*u+(te?1.5:2.4)*f;n===1&&(w+=6.2*Math.sin(.103*w+.0011*p)+2.6*Math.sin(w*.244-.0011*_)),w+=P*B((w+i.site.drop-4)/65);let T=N*B((w+i.site.drop-74)/270),G=T*(n===1?21:37),j=Fe((vt-1)/.185),ot=Fe((St-1)/.085);w+=G*(.33-.59*j-.24*ot+.64*h+.27*g);let Tt=(w+p*.095+_*.051+16*g)*(n===1?.033:.014),ut=Tt-Math.floor(Tt);w+=T*(B((ut-.38)/.16)-ut)*(n===1?7:14);let It=B((5200-e)/500)*B((4200-d)/500);w=Ct(v-i.site.drop,w,It);let Dt=(1-B((d-20-B(e/1200)*18)/58))*B((e+240)/171)*B((s[3]+258-e)/255),ft=-.357*e-190-8*h+11*g+P+24*B((2200-a)/650);w>ft&&(w=Ct(w,ft,Dt))}if(e<355&&d<994){let U=B((d-1.35)/21),F=21*he(t*.028,o+5)+2.6*he(t*.165,o)-7,z=.12+U*(F+B((d-31)/300)*(117*he(t*.004+11,o)-49)),W=Math.max(0,e-z),N=nt(W/s[0]),X=1-(1-N)*(1-N),it=B((d-1.35)/5)+B((-e-2)/6),vt=26*U*h+28*B((-e-2)/118)*g+3*U*u+105*B((-e-3)/340)+Math.min(1,it)*(.62*f+.27*he(.77*t,o+e*.81)),St=he(.48*t-.14*e,o+e*.19),Rt=(9*u+4*f+1.6*St+1.1*he(t*1.31,e*.32))*X,Xt=vt+Rt-(245+22*h+31*g)*X,Nt=1-B((d-62)/204),$=1-B((d-240)/675),rt=(1-B((W-s[0]*.81)/115))*B((e+990)/626);w=Ct(w,ks(w,Xt,5),$*rt),w=Ct(w,Xt,Nt*(1-B((W-2)/18))*B((e+298)/250))}if(e>0&&e<495&&d<230){let U=pm(n,t,e,w,o,u,f);w=Ct(w,U,B(e/24)*B((495-e)/52)*B((230-d)/44))}let S=B((Math.abs(t-i.lz.x)-221)/219),A=1-B((Math.abs(e-r)-253)/642),R=(1-S)*A,b=B((Math.abs(t-i.lz.x)+Math.abs(e-r)*.51-178)/425),M=(3.1*h+1.2*u)*b,C=Ct(w,M-i.site.drop,R),L=n===3?1920:r-690;if(e>1430&&e<L&&d<970){let U=B((e-1430)/107)*B((L-e)/121)*B((970-d)/130);n===4&&(C-=11*Fe((t+12*g)/63)*Fe((e-1592-.4*t)/132));let F=gm(n,t,e,C,o,h,g,u,f);C=Ct(C,F,U)}let D=a+C;return e<300||e>1500||d>510?D:_m(i,t,e,D,h,u,f)}function _m(i,t,e,n,s,r,a){let o=Un(i);for(let c=0;c<o.length;c++){let l=o[c],h=e+l.z;if(Math.abs(h)>238)continue;let u=t-l.x,f=l.half-Math.abs(u);if(f>18){let b=u-(.065*h+s*13+3*r),M=1-B((Math.abs(b)-9)/47),C=i.theme===0&&h>0?65:110,L=1-B((Math.abs(h)-16)/C),D=l.style==="rock"?15:6,U=l.y-32-D-.34*h+4*s+2.5*r+1.3*a;n=Ct(n,Math.min(n,U),M*L)}if(f>80||f<-270)continue;let d=l.style==="rock",g=.18*h*Math.sign(u)+14*s+5.6*r+1.2*a,x=f+g*B((Math.abs(h)-l.depth*.48)/40),m=1-B((x-(d?12:6))/52),p=B((f+260)/195),_=1-B((Math.abs(h+.23*f)-14)/213),y=B((9-f)/10)*(1-B((Math.abs(h)-l.depth*.65)/13))*B((f+65)/54),v=Jn(l,Math.sign(u)*l.half),w=v+(d?32:15)+27*s+9*r+3*a-.28*h-.23*f,S=m*_*p,A=n+Math.max(0,w-n)*S,R=d?Math.max(A,v+4+2*r):v+Math.max(0,-f*.024);n=Ct(A,R,y)}return n}var uf=[["\uBCA8\uB8E8\uC544 \uCCA8\uBD09","\uC11C\uC54C\uD504\uC2A4",2700,1260,62,2993,1389,.35,.76],["\uCF54\uD37C \uBA54\uC0AC","\uBBF8\uAD6D \uB0A8\uC11C\uBD80",2250,1190,13,2787,1021,-.52,.45],["\uC194\uBE44\uD06C \uD53C\uC624\uB974","\uB178\uB974\uC6E8\uC774 \uC11C\uD574\uC548",1402,1390,3,3384,0,.59,.63],["\uC2DC\uD2F0 \uD06C\uB808\uC2A4\uD2B8","\uBD81\uBBF8 \uC11C\uBD80",2180,1300,-68,3083,862,-.38,.24],["\uB8E8\uB9C8 \uC124\uBD09","\uB3D9\uD788\uB9D0\uB77C\uC57C",3210,1460,68,3512,1717,.15,.38],["\uCF54\uB784 \uD5E4\uB4DC","\uD638\uC8FC \uB0A8\uB3D9\uBD80",1288,1280,-2,3092,0,-.62,.82],["\uC544\uCE74\uB124 \uB2A5\uC120","\uC77C\uBCF8 \uC911\uBD80",2450,1210,-27,2825,1214,.48,.27],["\uB178\uB974\uB2EC \uBE59\uBCBD","\uBD81\uADF9\uAD8C",2390,1410,12,3411,963,-.59,.62]],Ze=uf.map(([i,t,e,n],s)=>({name:i,origin:t,theme:s,altitude:e,drop:n})),Ns=class{constructor(t=0){this.theme=Number.isInteger(t)&&Ze[t]?t:0,this.site=Ze[this.theme];let[,,e,n,s,r,a,o,c]=uf[this.theme];this.exit={x:0,y:e,z:0,yaw:0},this.lz={x:s,y:e-n,z:-r,r:this.theme===3?90:110},this.water=a,this.drift=o,this.tail=c}ground(t,e){return hf(this,t,-e)}height(t,e){return Math.max(this.water,this.ground(t,e))}wet(t,e){return this.ground(t,e)<this.water}wind(t,e,n,s,r={}){let a=t*.0027-n*.0031+e*.0039+s*.14+this.theme*41,o=.22*Math.sin(a),l=(.16+.84*B((e-this.lz.y)/82))*(.3+.7*B(-n/155));return r.x=l*(this.drift+o),r.y=l*(.065*Math.sin(a*2.17-.006*n)+.07*Math.cos(a*.73)),r.z=l*(-this.tail+o-.1*Math.cos(.18*s+n*.0017)),r}};var pf="wing.dive.pilot.v2",mf="wing.dive.log.v2";function Bs(i,t){try{return JSON.parse(localStorage.getItem(i)||"null")??t}catch{return t}}function Xa(i,t){try{localStorage.setItem(i,JSON.stringify(t))}catch{}}var ff={site:0,kit:0,first:!1,assist:!0,autoDeploy:!0,guide:!0,challenges:!0,motion:!0,sound:!0,music:!1,hud:!0,fps:!1,sensitivity:1,reverse:!1};function gf(){let i=Bs(pf,{}),t={...ff};for(let e in ff)typeof i[e]==typeof t[e]&&typeof t[e]=="boolean"&&(t[e]=i[e]);return Number.isInteger(i.site)&&i.site>=0&&i.site<Ze.length&&(t.site=i.site),Number.isInteger(i.kit)&&i.kit>=0&&i.kit<en.length&&(t.kit=i.kit),[.65,1,1.35].includes(i.sensitivity)&&(t.sensitivity=i.sensitivity),t}var xf=i=>Xa(pf,i);function vf(){let i=Bs(mf,{});return typeof i=="object"&&!Array.isArray(i)?i:{}}function Vs(i,t=vf()){let e=t[i]||{},n={jumps:0,landings:0,precision:null,distance:0,peak:0,duration:0,near:0};for(let s in n)!Number.isFinite(e[s])||e[s]<0||(s==="jumps"||s==="landings")&&!Number.isSafeInteger(e[s])||(n[s]=e[s]);return n}function yf(i,t,e=!1){let n=vf(),s=Vs(i,n);e||s.jumps++;let r=!1;return t.landing&&(s.landings++,(s.precision==null||s.precision>t.landing.error)&&(s.precision=t.landing.error,r=!0),s.distance=Math.max(s.distance,t.distance),s.duration=Math.max(s.duration,t.airTime),Number.isFinite(t.nearDistance)&&(s.near=Math.max(s.near,t.nearDistance)),s.peak=Math.max(s.peak,t.maxSpeed)),n[i]=s,Xa(mf,n),{data:s,improved:r}}var es=["x","y","z","vx","vy","vz","v","vertical","horizontal","glide","pitch","yaw","bank","path","airPath","phaseTime","time","clearance","terrainDistance","terrainSide","nearDistance","passes","passMask","passSpeed","passTime","g","tuck","flare","rollRate","opening","aoa","airTime","distance","heightLoss","maxSpeed","minClearance","brake","slip","separation"],df=["ready","exit","flight","opening","canopy","landed","crashed"],Fl=es.indexOf("passes"),Mm=es.indexOf("passTime"),$n=es.length+5,kl=8192,Wa=class{constructor(){this.times=new Float64Array(kl),this.data=new Float32Array($n*kl),this.reset()}reset(){this.length=0,this.duration=0,this.next=0,this.gap=1/60,this.track=[],this.trackTime=0,this.last=null,this.lastPass=0,this.impact=null}compact(){let{data:t,times:e}=this,n=1;for(let s=1;s<this.length;s++){let r=s*$n;s%2&&s<this.length-1&&t[r]===t[r-$n]&&t[r]===t[r+$n]&&t[r+5+Fl]===t[r-$n+5+Fl]||(t.copyWithin(n*$n,r,r+$n),e[n++]=e[s])}this.length=n,this.gap*=2}push(t,e=!1){let n=t.phase==="landed"||t.phase==="crashed",s=t.time+(n?t.phaseTime:0);if(s<this.duration||!Number.isFinite(s))return;let r=this.last!==t.phase||this.lastPass!==t.passes;if(!r&&!e&&s+1e-8<this.next)return;this.length&&s===this.duration&&(this.length--,this.track.length&&this.track[this.track.length-1].time===t.time&&!n&&this.track.pop()),this.length===kl&&this.compact(),this.last=t.phase,this.lastPass=t.passes,t.impact&&(this.impact=t.impact);let a=this.data;this.times[this.length]=this.duration=s;let o=this.length++*$n;a[o]=df.indexOf(t.phase),a[o+1]=t.stalled?1:0,a[o+2]=t.wind.x,a[o+3]=t.wind.y,a[o+4]=t.wind.z;for(let c=0;c<es.length;c++){let l=t[es[c]];a[o+c+5]=Number.isFinite(l)?l:0}this.next=(r||s>this.next+this.gap?s:this.next)+this.gap,(s>=this.trackTime||e||r)&&(this.track.push({x:t.x,y:t.y,z:t.z,time:t.time}),this.trackTime=s+.45)}branch(t){for(;this.length&&this.times[this.length-1]>=t.time-1e-9;)this.length--;for(;this.track.length&&this.track[this.track.length-1].time>=t.time-1e-9;)this.track.pop();this.duration=this.length?this.times[this.length-1]:0,this.impact=null,this.last=null,this.next=this.trackTime=t.time,this.push(t,!0)}sample(t,e={}){if(!this.length)return null;let{data:n,times:s}=this;t=nt(t,s[0],this.duration);let r=0,a=this.length-1;for(;r+1<a;){let u=r+a>>1;s[u]>t?a=u:r=u}t>=s[a]&&(r=a);let o=r*$n,c=a*$n,l=r===a?0:(t-s[r])/(s[a]-s[r]);e.phase=df[n[o]],e.stalled=!!n[o+1],e.impact=e.phase==="crashed"?this.impact:null;let h=e.wind||(e.wind={});h.x=Ct(n[o+2],n[c+2],l),h.y=Ct(n[o+3],n[c+3],l),h.z=Ct(n[o+4],n[c+4],l);for(let u=0;u<es.length;u++){let f=es[u];e[f]=u>=Fl&&u<=Mm?n[o+u+5]:f==="phaseTime"&&n[o]!==n[c]?n[o+u+5]+t-s[r]:Ct(n[o+u+5],n[c+u+5],l)}return e}},Os=class{constructor(t=240){this.work=new Float32Array(t),this.times=new Float64Array(t),this.sortable=new Float64Array(t),this.reset()}reset(){this.last=null,this.index=0,this.count=0,this.frames=0}sample(t,e=0){!Number.isFinite(t)||this.last!==null&&t<=this.last||(this.last!==null&&(this.work[this.index]=Number.isFinite(e)&&e>0?e:0,this.times[this.index]=t-this.last,this.index=(this.index+1)%this.work.length,this.count=Math.min(this.count+1,this.times.length)),this.last=t,this.frames++)}summary(){if(!this.count)return{hz:0,p95:0,cpu:0,long:0,count:0};let t=0,e=0,n=0;for(let r=0;r<this.count;r++)t+=this.times[r],e+=this.work[r],n+=this.times[r]>25+1e-7?1:0,this.sortable[r]=this.times[r];let s=this.sortable.subarray(0,this.count).sort();return{hz:1e3*this.count/t,p95:s[Math.ceil(this.count*.95)-1],cpu:e/this.count,long:n,count:this.count}}};var _f=i=>"wing.dive.wingman.v1."+i,Nl=ze+1,Ol=Dn*150,qa=i=>i*ze;function bm(i){let t=new Uint8Array(i.buffer,i.byteOffset,i.byteLength),e="";for(let n=0;n<t.length;n+=8192)e+=String.fromCharCode(...t.subarray(n,n+8192));return btoa(e)}function Mf(i,t,e){if(!i.landing||i.impact||!Number.isFinite(i.nearDistance)||i.nearDistance<1||e&&i.nearDistance<=e.near||!t.length||t.impact||t.times[0]!==0||t.duration<i.airTime||!(i.airTime>2.5&&i.airTime<=150))return null;let n=Math.min(Ol,1+Math.floor(i.airTime*Dn)),s=new Int32Array(n*Nl),r=s.subarray(0,qa(n)),a=s.subarray(qa(n)),o={wind:{}};for(let h=0;h<n;h++){if(t.sample(h/Dn,o),o.phase!=="exit"&&o.phase!=="flight"&&o.phase!=="opening"||!Number.isFinite(o.nearDistance))return null;try{ef(o,r,h)}catch{return null}a[h]=Math.round(Math.min(i.nearDistance,o.nearDistance)*100)}let c=i.nearDistance;a[n-1]=Math.round(c*100);let l=!1;try{localStorage.setItem(_f(i.world.theme),JSON.stringify({near:c,data:bm(s)})),l=!0}catch{}return{near:c,course:r,distance:a,saved:l}}function bf(i){let t=Bs(_f(i),null);if(!t||!Number.isFinite(t.near)||t.near<1||typeof t.data!="string"||t.data.length>Math.ceil(Ol*Nl*Int32Array.BYTES_PER_ELEMENT/3)*4)return null;try{let e=atob(t.data),n=e.length/(Nl*4);if(!Number.isInteger(n)||n<2*Dn||n>Ol)return null;let s=new Uint8Array(e.length);for(let c=0;c<e.length;c++)s[c]=e.charCodeAt(c);let r=new Int32Array(s.buffer),a=r.subarray(0,qa(n)),o=r.subarray(qa(n));if(o[n-1]!==Math.round(t.near*100)||a[0]!==0||o[0]!==0)return null;for(let c=0;c<n;c++){let l=c*ze;if(a[l]<0||a[l]>2||Math.abs(a[l+1])>64e4||Math.abs(a[l+2])>8e4||Math.abs(a[l+3])>8e4||c&&o[c]<o[c-1])return null;for(let h=4;h<ze;h++)if(Math.abs(a[l+h])>(h===6?2e6:2e5))return null}return{near:t.near,course:a,distance:o,saved:!0}}catch{return null}}function wf(i,t){let e=i.distance,n=nt(t*Dn,0,e.length-1),s=Math.floor(n);return Ct(e[s],e[Math.min(s+1,e.length-1)],n-s)/100}var wm=new Set(["assist","autoDeploy"]);function Sf(i,t){for(let e in i){let n=i[e];wm.has(e)||n!==null&&typeof n=="object"||(t[e]=n)}}function Sm(){return{state:{},wind:{},pose:{},proximity:{},points:Array.from({length:12},()=>({}))}}var Ya=class{constructor(){this.buffer=[],this.reset()}reset(){this.size=0,this.next=0,this.a=0,this.count=0}capture(t){var s;if(t.time+1e-8<this.next||t.landing||t.impact||t.phase==="ready")return;let e=(this.a+this.size)%720;this.size<720?this.size++:this.a=(this.a+1)%720;let n=(s=this.buffer)[e]??(s[e]=Sm());Sf(t,n.state),Object.assign(n.wind,t.wind),Object.assign(n.pose,t._previousPose),t._proximity&&Sf(t._proximity,n.proximity);for(let r=0;r<t._points.length;r++)Object.assign(n.points[r],t._points[r]);this.next=(Math.floor((t.time+1e-8)/.25)+1)*.25}find(t,e){if(!t||t.time<1.25||t.landing||!this.size)return-1;let n=Math.max(.9,e??t.time-6),s=-1;for(let r=this.size-1;r>=0;r--){let{state:a}=this.buffer[(this.a+r)%720];if(!(a.time>n+1e-6)){if(s===-1&&(s=r),a.time<n-3)break;if(!(a.stalled||a.phase==="opening")&&(a.phase==="canopy"||a.phase==="flight"&&a.terrainDistance>4))return r}}return s}at(t,e){if(!Number.isFinite(e)||e<1||e>=t.time-.35)return-1;let n=0,s=this.size;for(;n<s;){let a=n+s>>1;this.buffer[(this.a+a)%720].state.time<=e+1e-6?n=a+1:s=a}if(!n)return-1;let r=this.buffer[(this.a+n-1)%720].state;return e-r.time<=.41&&(r.phase==="flight"||r.phase==="canopy")?n-1:-1}restore(t,e,n,s=!1){let r=s?this.at(t,n):this.find(t,n);if(r===-1)return 0;let a=t.time,o=this.buffer[(this.a+r)%720];Object.assign(t,o.state),t.impact=t.landing=null,t._events.length=0,Object.assign(t._previousPose,o.pose),Object.assign(t.wind,o.wind),t._proximity&&Object.assign(t._proximity,o.proximity);for(let c=0;c<t._points.length;c++)Object.assign(t._points[c],o.points[c]);return this.size=r+1,this.next=(Math.floor((t.time+1e-8)/.25)+1)*.25,this.count++,e.branch(t),a-t.time}};var Af="wing.dive.achievements.v1",Tf=[420,210,110,165,200,330,210,100],Za=25,ns=i=>Tf[i]||Tf[0],Bl=i=>Un({theme:i}).length,Dr=i=>(i&1)+(i>>1&1)+(i>>2&1),Vl=i=>!!i.landing&&i.landing.error<=Za&&i.landing.vertical<=4.5,Ur=i=>{let t=i.world.theme;return+(i.passes>=Bl(t))|(i.nearDistance>=ns(t)?2:0)|(Vl(i)?4:0)};function Ef(){let i=Bs(Af,{});return typeof i=="object"&&!Array.isArray(i)?i:{}}function is(i,t=Ef()){let e=t?.[i]||{};return{mask:Number.isInteger(e.mask)?e.mask&7:0,speed:Number.isFinite(e.speed)&&e.speed>0?e.speed:0,perfect:e.perfect===!0}}function Cf(i){let t=i.world.theme,e=Ef(),n=is(t,e),s=Ur(i),r=i.landing?s&~n.mask:0;return i.landing&&(e[t]={mask:s|n.mask,speed:Math.max(i.bestPass||i.passSpeed||0,n.speed),perfect:n.perfect||s===7},Xa(Af,e)),{mask:s,added:r,previous:n}}function Rf(i){let t=i.world.spans;if(t){for(let e of t)if(i.z>e.z+e.depth/2&&!(i.passMask&1<<e.id))return e}return null}function Hl(i){i.terrainDistance<=10?(i._line=i.nearDistance-i._lineStart,i._latest=i.time,i._edge=i.terrainSide):i._line>0&&i.time-i._latest>.36?(i._line>=80&&i._event("line",{length:i._line,side:i._edge}),i._lineStart=i.nearDistance,i._line=0):i._line||(i._lineStart=i.nearDistance),!i._reached&&i.nearDistance>=ns(i.world.theme)&&(i._reached=!0,i._event("goal",{length:ns(i.world.theme)})),i.previousNear>0&&!i._record&&i.nearDistance>=i.previousNear+1&&(i._record=!0,i._event("record",{length:i.nearDistance,side:i.terrainSide}))}var Hs=9.80665,oe=1/120,Pf=90,Tm=-.343,Gl=4.3,Lf=.68/Gl,Gs=i=>1-Math.exp(-i*oe),Am=Gs(13.5),If=Gs(8.5),Em=Gs(7.55),Cm=Gs(4.25),Rm=Gs(10.5),Im=Gs(1.7);function Df(i,t,e,n=4.05,s=7.1){i.rollRate+=(nt((t-i.bank)*s,-n,n)-i.rollRate)*e,i.bank+=i.rollRate*oe}function Ja(i){let t=i.wind;i.ux=i.vx-t.x,i.uy=i.vy-t.y,i.uz=i.vz-t.z;let e=Math.sqrt(i.ux*i.ux+i.uz*i.uz);i.v=Math.sqrt(e*e+i.uy*i.uy),i.airPath=Math.atan2(i.uy,e),i.airForward=e,i.airYaw=e>.1?Math.atan2(i.ux,-i.uz):i.yaw;let n=i.airYaw-i.yaw;i.slip=Math.atan2(Math.sin(n),Math.cos(n))}function Uf(i,t,e,n){let s=Math.cos(i.airPath),r=Math.sin(i.airPath),a=Math.sin(i.airYaw),o=Math.cos(i.airYaw),c=t*Math.cos(i.bank),l=t*Math.sin(i.bank),h=Math.sin(i.slip),u=l-n*nt(3.8*h,-.78,.78);i.yaw+=oe*(l/Math.max(3,i.airForward)+h*.09*B((i.v-8)/22)),e+=n*h*h;let f=-c*r-e*s;i.ax=f*a+u*o,i.ay=c*s-e*r-Hs,i.az=-f*o+u*a,i.g=Math.sqrt(c*c+u*u+e*e)/Hs}function Pm(i,t,e){let n=B((i.v-4)/13),s=e*(.75+.25*Math.abs(e));Df(i,s*1.22*n,Am);let r=(Tm-i.airPath)*(i.assist?2.15:1.52),a=(1-Math.cos(i.bank))*(i.assist?.87:.55),o=nt(.68+r+a,.31,1.85),c=.095+.2*B((-i.airPath-.9)/.55);o=Ct(o,c,i.tuck*(1.45-.45*i.tuck)),i.pressure=Math.max(i.pressure,B((i.v-28)/10));let l=B((40-i.v)/10)*i.pressure,h=1.8+.95*Math.max(l,.87*i.separation);o=Ct(o,h,i.flare);let u=3.35*Hs/Math.max(.01,t);i.aoa+=(Math.min(o,u)/Gl-i.aoa)*Em;let f=B((i.aoa-.436)/.13);i.separation+=(f-i.separation)*Cm;let d=Ct(i.aoa*Gl,.45,i.separation),g=1+1.12*B((d-.68)/1.12),x=.121*g+.264*d*d/g+.18*(1-n)+.72*i.separation+.018*i.tuck;i.pitch=Ct(-.72*B(i.time/.9),i.airPath+i.aoa,B((i.time-.6)/.92)),i.suitLift=d*n,i.suitDrag=x,Uf(i,t*i.suitLift,t*x,t)}var zr=.51,Wl=10.55,zf=i=>1.225*(1-225577e-10*nt(i,-300,9e3))**4.25588;function Ff(i){return Math.sin(zr)*Math.sqrt(2*Pf*Hs*Math.cos(zr)/(zf(i)*Wl))}function Lm(i,t,e){let n=i.opening,s=B((n-.35)/.65);Df(i,e*.65*s,Rm,1.85,4.25),i.brake+=(i.flare-i.brake)*Im;let r=i.flare*s,a=i.tuck*s,o=-zr-.21*a-.24*(1-Math.cos(i.bank))+.29*(r-i.brake),c=1+.99*r+.55*i.brake-.49*a,l=Wl*c*nt(1+1.75*(o-i.airPath),.42,2.1),h=Wl*c*Math.tan(-o),u=Ct(i.suitLift,l,n),f=Ct(i.suitDrag,h,n),d=Math.min(t*f,Hs*(.6+3.15*B(n*4))),g=Math.min(t*u,Hs*(1.15+1.5*s));i.pitch=Ct(i.airPath+i.aoa,-.08+.14*r-.15*a,n),Uf(i,g,d,t)}function $a(i,t,e){let s=.5*zf(i.y)*i.v*i.v/Pf;i.tuck+=(Math.max(0,-e)-i.tuck)*If,i.flare+=(Math.max(0,e)-i.flare)*If,i.phase==="opening"||i.phase==="canopy"?Lm(i,s,t):Pm(i,s,t)}function kf(i,t,e,n){let s=[],r=-1/0;for(let a=0;a<n.length;a++){let[o,c]=n[a],[l,h]=n[(a+1)%n.length],u=l-o,f=h-c,d=u*u+f*f;d<1e-14||(r=Math.max(r,c),s.push({x:o,y:c,a:u,c:f,inv:1/d,xmin:Math.min(o,l),xmax:Math.max(o,l),ymin:Math.min(c,h),ymax:Math.max(c,h)}))}return{b:i,z:t,half:e*.5,high:r,edges:s}}function Nf(i){let t=[];for(let e of Un(i)){let n=i.water-200,s=2*e.radius+e.pier,r=[[-e.half,n]],a=(e.count-1)/2;for(let c=-a;c<=a;c++){let l=s*c;r.push([l-e.radius,n]);for(let h=0;h<=Zn;h++){let{u,y:f}=Fs(e,c,h);r.push([u,f])}r.push([l+e.radius,n])}r.push([e.half,n]);let o=e.style==="rock"?Math.ceil(e.half):1;for(let c=0;c<=o;c++){let l=e.half*(1-2*c/o);r.push([l,Jn(e,l)])}if(t.push(kf(e,e.z,e.depth,r)),e.style!=="rock"){let c=e.y+e.top;for(let l of[-1,1])t.push(kf(e,e.z+l*(e.depth-zs)*.5,zs,[[-e.half,c],[e.half,c],[e.half,c+Sn],[-e.half,c+Sn]]))}}return t}function Of(i,t,e){if(Math.abs(t)>i.b.half||e>i.high)return!1;let n=!1;for(let s of i.edges)t<s.xmin||t>=s.xmax||e<s.y+(t-s.x)*s.c/s.a&&(n=!n);return n}function Xl(i,t,e,n,s,r){i.t=e,i.kind=t.style==="rock"?"arch":"bridge";let a=Math.sqrt(n*n+s*s+r*r);i.nx=a?n/a:0,i.ny=a?s/a:1,i.nz=a?r/a:0}function Dm(i,t,e,n,s,r,a,o,c,l,h){n-=i.x,s-=i.y;let u=(n*i.a+s*i.c)*i.inv,f=(a*i.a+o*i.c)*i.inv,d=0;for(let g=0;g<5;g++){let x=Math.min(1,h.t);if(f){let z=-u/f,W=(1-u)/f;z>d&&z<x&&(x=z),W>d&&W<x&&(x=W)}if(c){let z=(-e-r)/c,W=(e-r)/c;z>d&&z<x&&(x=z),W>d&&W<x&&(x=W)}let m=(d+x)*.5,p=nt(u+f*d),_=u+f*m,y=_>0&&_<1?f:0,v=r+c*d,w=n+a*d-p*i.a,S=s+o*d-p*i.c,A=v-nt(v,-e,e),R=a-y*i.a,b=o-y*i.c,M=Math.abs(r+c*m)<e?0:c,C=w*w+S*S+A*A-l*l,L=w*R+S*b+A*M,D=R*R+b*b+M*M,U=L*L-D*C,F=Number.EPSILON*8*(Math.abs(D*C)+L*L);if(C<=1e-13||L<0&&U>=-Math.max(1e-14,F)){let z=C<=1e-13?0:C/(-L+Math.sqrt(Math.max(0,U)));if(z<=x-d+1e-11){let W=Math.min(x,d+z);W<h.t&&(l>1e-7?Xl(h,t,W,w+R*z,S+b*z,A+M*z):Xl(h,t,W,-R,-b,-M));return}}if(x>=1||x>=h.t)return;d=x}}function Ka(i,t,e,n,s,r,a,o,c){for(let l=0;l<i.length;l++){let h=i[l],u=h.half,f=h.b;if(Math.min(n,a)-o>h.z+u||Math.max(n,a)+o<h.z-u||Math.min(e,r)-o>h.high)continue;let d=t-f.x,g=n-h.z,x=s-t,m=r-e,p=a-n,_=Math.min(d,s-f.x)-o,y=Math.max(d,s-f.x)+o;if(_>f.half||y<-f.half)continue;let v=g>=0?1:-1,w=Math.abs(g)<=u+o?0:(v*(u+o)-g)/p;if(w>=0&&w<=1&&w<c.t&&Of(h,d+x*w,e+m*w)&&Xl(c,f,w,0,0,v),c.t===0)return;let S=Math.min(e,r)-o,A=Math.max(e,r)+o;for(let R of h.edges)_>R.xmax||y<R.xmin||S>R.ymax||A<R.ymin||Dm(R,f,u,d,e,g,x,m,p,o,c)}}function Bf(i,t){for(let e=0;e<i.length;e++){let n=i[e],s=t.x-n.b.x,r=t.y,a=-t.n-n.z,o=a-nt(a,-n.half,n.half),c=o*o;if(c>=t.best)continue;let l=t.best,h=0;if(Of(n,s,r))l=c;else for(let u of n.edges){let f=nt(((s-u.x)*u.a+(r-u.y)*u.c)*u.inv),d=u.x+f*u.a-s,g=u.y+f*u.c-r,x=c+d*d+g*g;x<l&&(l=x,h=d)}l<t.best&&(t.best=l,t.east=h,t.north=o)}}function Vf(i,t){let e=i.world.spans;if(e)for(let n=0;n<e.length;n++){let s=e[n],r=1<<s.id;if(i.passMask&r)continue;let a=s.z+s.depth*.5,o=s.z-s.depth*.5-1.4;if(i.z>a){i._entered&=~r;continue}let c=i.x-s.x,l=2*s.radius+s.pier,h=Math.round(c/l),u=c-l*h;t>a&&Math.abs(h)<s.count/2&&Math.abs(u)<s.radius&&i.y<s.y+5&&(i._entered|=r),i._entered&r&&i.z<=o&&t>o&&(i._entered&=~r,i.passMask|=r,i.passes++,i.passSpeed=i.v,i.bestPass=Math.max(i.v,i.bestPass),i.passTime=i.time,i._event("pass",{id:s.id,style:s.style,speed:i.v,side:nt(u/s.radius,-1,1),passes:i.passes,total:e.length}))}}var me=32,Wt=me+1,Qa=Wt*Wt,ql=526,Um=-8192,zm=-4096,Fm=16384;function km(){let i=[];function t(n,s,r){let a=Math.max(0,Math.abs(n+r*.5)-r*.5),o=s+r;if(a<16&&o>-12&&s<30&&r>8||a<48&&o>-16&&s<64&&r>16||a<128&&o>-32&&s<160&&r>32||a<240&&o>-96&&s<320&&r>64||a<448&&o>-128&&s<2048&&r>128||a<832&&o>-256&&s<2816&&r>256||a<1800&&o>-768&&s<4608&&r>512||a<3328&&o>-1024&&s<5632&&r>1024||r>2048){let l=r*.5;return{x:n+l,z:s+l,c:[t(n,s,l),t(n+l,s,l),t(n,s+l,l),t(n+l,s+l,l)]}}let c={x:n,z:s,size:r,id:i.length,step:r/me,offset:i.length*Qa};return i.push(c),c}let e=t(Um,zm,Fm);if(i.length!==ql)throw Error("Survey format mismatch");return{root:e,leaves:i}}function Hf(i,t,e){let n=i;for(;n.c;)n=n.c[(t>=n.x?1:0)+(e>=n.z?2:0)];return n}var Kn=ql*Qa,Ws=class{constructor(t){Object.assign(this,km()),this.dem=t}tile(t,e){return Hf(this.root,t,e)}ground(t,e){let n=-e,s=Hf(this.root,t,n),r=this.dem,a=Math.max(0,Math.min(me,(t-s.x)/s.step)),o=Math.max(0,Math.min(me,(n-s.z)/s.step)),c=Math.min(me-1,a|0),l=Math.min(me-1,o|0),h=a-c,u=o-l,f=s.offset+l*Wt+c;return h+u<1?r[f]+h*(r[f+1]-r[f])+u*(r[f+Wt]-r[f]):r[f+Wt+1]+(1-h)*(r[f+Wt]-r[f+Wt+1])+(1-u)*(r[f+1]-r[f+Wt+1])}},ja=Kn*2;function Gf(i,t){let e=new Float32Array(Kn),n=ja+Kn+8+ql*4,s=i[1]===3?(i[6]+256*i[7])*ze:0;if(i.length!==n+2*s||i[0]!==87||i[1]!==2&&i[1]!==3||i[2]!==t)throw Error("Invalid relief "+t);let r=new DataView(i.buffer,i.byteOffset+8+ja+Kn);for(let o=0;o<Kn;o++){let c=o%Qa,l=0;c!==0&&(c<Wt?l=e[o-1]:c%Wt===0?l=e[o-Wt]:l=e[o-1]+e[o-Wt]-e[o-1-Wt]);let h=i[8+o]+(i[8+Kn+o]<<8)<<16>>16;c||(l=r.getFloat32(o/Qa*4,!0)),e[o]=l+h*.03125}let a=null;if(s){let o=i.byteOffset+n;o%2?(a=new Int16Array(s),new Uint8Array(a.buffer).set(i.subarray(n))):a=new Int16Array(i.buffer,o,s)}return{dem:e,guide:a,shade:i.subarray(8+ja,8+ja+Kn)}}function to(i,t){return i.ground=t.ground.bind(t),i.relief=t,i}var no=32,eo=10,Nm=5,Wf=new WeakMap;function Om(i){let t=Wf.get(i);if(t)return t;t=new Float32Array(i.leaves.length*32);for(let e of i.leaves){let n=e.id*32;for(let s=0;s<me;s+=8)for(let r=0;r<me;r+=8){let a=1/0,o=-1/0,c=e.offset+s*Wt+r;for(let l=0;l<=8;l++,c+=Wt)for(let h=0;h<=8;h++){let u=i.dem[c+h];a=Math.min(a,u),o=Math.max(o,u)}t[n++]=a,t[n++]=o}}return Wf.set(i,t),t}function qf(i,t,e,n){let s=t*t+e*e+n*n;s<i.best&&(i.best=s,i.east=-t,i.north=-n)}function Yl(i,t,e,n,s,r,a){let o=nt((t*s+e*r+n*a)/(s*s+r*r+a*a));qf(i,t-o*s,e-o*r,n-o*a)}function Xf(i,t,e,n,s,r,a){let o=r/s,c=a/s,l=(e-t*o-n*c)/(1+o*o+c*c),h=(t+l*o)/s,u=(n+l*c)/s;if(h>=0&&u>=0&&h+u<=1){qf(i,-l*o,l,-l*c);return}u<0&&Yl(i,t,e,n,s,r,0),h<0&&Yl(i,t,e,n,0,a,s),h+u>1&&Yl(i,t-s,e-r,n,-s,a-r,s)}function Fr(i,t){if(i.c){let x=i.x-t.x,m=i.z-t.n,p=(x<=0?1:0)+(m<=0?2:0);Fr(i.c[p],t),x*x<t.best&&Fr(i.c[p^1],t),m*m<t.best&&Fr(i.c[p^2],t),x*x+m*m<t.best&&Fr(i.c[p^3],t);return}let e=i.step,n=t.x-i.x,s=t.n-i.z,r=t.y,a=t.dem,o=t.table,c=i.id*32,l=8*e,h=Math.sqrt(t.best),u=Math.max(0,Math.floor((n-h)/l)),f=Math.min(3,Math.floor((n+h)/l)),d=Math.max(0,Math.floor((s-h)/l)),g=Math.min(3,Math.floor((s+h)/l));for(let x=d;x<=g;x++)for(let m=u;m<=f;m++){let p=c+(x*4+m)*2,_=Math.max(m*l-n,n-(m+1)*l,0),y=Math.max(x*l-s,s-(x+1)*l,0),v=Math.max(o[p]-r,r-o[p+1],0);if(!(_*_+y*y+v*v>=t.best))for(let w=x*8;w<x*8+8;w++){let S=s-w*e,A=Math.max(-S,S-e,0),R=A*A;if(R>=t.best)continue;let b=i.offset+w*Wt+8*m;for(let M=m*8;M<m*8+8;M++,b++){let C=n-M*e,L=Math.max(-C,C-e,0),D=L*L+R;if(D>=t.best)continue;let U=a[b],F=a[b+1],z=a[b+Wt],W=a[b+Wt+1],N=Math.max(Math.min(U,F,z,W)-r,r-Math.max(U,F,z,W),0);D+N*N>=t.best||(Xf(t,C,r-U,S,e,F-U,z-U),Xf(t,C-e,r-W,S-e,-e,z-W,F-W))}}}}function Yf(i){let t=i.world.relief;i.terrainDistance=no,i.terrainSide=0,i.closestDistance=1/0,i.closestTime=0,i.wallTime=i._wallStart=i._wallTime=i._wallSide=i._wallUntil=0,i.wallGap=i._wallGap=1/0,i.nearDistance=0,i._proximity=t?.leaves?{dem:t.dem,table:Om(t),wait:0,valid:!1}:null}function Zf(i){let t=i._proximity;if(!t||i.time<2.5||i.phase!=="flight"||t.wait-- >0)return;t.wait=Nm-1;let e=i.terrainDistance;t.x=i.x,t.y=i.y,t.n=-i.z,t.east=t.north=0,t.best=no*no,Fr(i.world.relief.root,t),i.y-i.world.water<Math.sqrt(t.best)&&(t.best=Math.max(0,i.y-i.world.water)**2,t.east=t.north=0),i.world.spanHulls&&Bf(i.world.spanHulls,t),i.world.theme===3&&i.world.contacts?.nearTower(t);let n=i.terrainDistance=Math.sqrt(t.best);if(i.terrainSide=nt((t.east*Math.cos(i.yaw)-t.north*Math.sin(i.yaw))/Math.max(n,.1),-1,1),i.passes===i.world.spans?.length&&i.passes&&i.time>i.passTime+1.8&&(n<=eo&&Math.abs(i.terrainSide)>.58&&(i._wallStart||(i._wallStart=i.time),n<i._wallGap&&(i._wallSide=i.terrainSide,i._wallGap=n,i._wallTime=i.time),i._wallUntil=i.time+.21),i._wallStart&&i.time>i._wallUntil&&(i._wallUntil-i._wallStart>=.39&&i._wallGap<i.wallGap&&(i.wallTime=i._wallTime,i.wallGap=i._wallGap,i._event("line",{gap:i.wallGap,side:i._wallSide})),i._wallStart=0,i._wallGap=1/0)),n<no&&n<i.closestDistance&&(i.closestDistance=n,i.closestTime=i.time),t.valid&&Math.min(n,e)<eo){let s=Math.max(n,e)<=eo?1:(eo-Math.min(n,e))/Math.abs(n-e);i.nearDistance+=(i.distance-t.distance)*s}t.valid=!0,t.distance=i.distance}function kr(i,t){let e=i.phase==="canopy"||i.phase==="landed"?1:i.opening||0,n=B((e-.035)/.82),s=B((e+.035)/.91),r=B(e/.925),a=i.phase==="landed"||i.phase==="crashed",o=i.phaseTime??0,c=a?B((o-.08)/1.72):0,l=i.phase==="opening"?B((o-.09)/.72):1,h=(i.bank||0)*.65*(1-c)*n;return t.sin=Math.sin(h),t.cos=Math.cos(h),t.x=-c*1.28,t.y=(.24+l*(1.8+4.55*s))*(1-c)-.846*c,t.z=(.08+l*(3.5-3.64*s))*(1-c)+5.56*c,t.arc=(.16+1.14*r)*(1-c),t.half=(.118+3.582*r)*(1-c*.29),t.chord=.14+3.06*B((e-.01)/.64),t.air=r,t.fold=c,t.line=l,t}var Bm={};function io(i,t,e){let n=kr(i,Bm),s=n.x+n.half*t,r=t*t,a=n.y-n.arc*r*(.69+.31*r),o=n.cos*s+n.sin*a,c=Math.cos(i.yaw||0),l=Math.sin(i.yaw||0);return e.x=i.x+c*o-l*n.z,e.y=i.y+n.cos*a-n.sin*s,e.z=i.z+l*o+c*n.z,e}var Jf=170,$f=.85,Vm=Object.freeze([]),Kf=["x","y","z","yaw","pitch","bank","airPath","path","rollRate","g","v","tuck","flare","brake","opening","time","phaseTime"];function Zl(i,t,e,n){if(Math.abs(t)<1e-10)return 1;let s=(i+t*e)/n,r=t>0?Math.floor(s)+1:Math.ceil(s)-1;return Math.max(e,(r*n-i)/t)}function Hm(i,t,e,n,s,r,a,o){let c=s-t,l=r-e,h=a-n,u=0,f=1;if(i.relief)for(;u<1;){let d=u+1e-7,g=i.relief.tile(t+c*d,-n-h*d).step;f=Math.min(1,Zl(t,c,d,g),Zl(n,h,d,g),Zl(t-n,c-h,d,g));let x=f===1?o:i.height(t+c*f,n+h*f);if(e+l*f<=x)break;if(f>=1)return 2;u=f}else if(.5*(e+r)<=i.height(.5*(t+s),.5*(n+a)))f=.5;else if(r<=o)u=.5;else return 2;for(let d=0;d<11;d++){let g=(u+f)*.5;e+l*g<=i.height(t+c*g,n+h*g)?f=g:u=g}return f}function jf(i,t,e){return i.wet?i.wet(t,e):Number.isFinite(i.water)?i.ground?i.ground(t,e)<i.water:i.height(t,e)<=i.water:!1}var ss=class{constructor(t,e={}){this.world=t,this.autoDeploy=e.autoDeploy!==!1,this.assist=e.assist!==!1;let n=t.exit;this.x=n.x,this.y=n.y+1,this.z=n.z,this.yaw=n.yaw||0,this.pitch=this.bank=this.path=this.airPath=this.rollRate=0,this.airForward=this.slip=0,this.airYaw=this.yaw,this.vx=this.vy=this.vz=this.v=this.vertical=this.horizontal=this.glide=0,this.ax=this.ay=this.az=this.ux=this.uy=this.uz=0,this.wind={x:0,y:0,z:0},this.phase="ready",this.phaseTime=this.time=this.airTime=this.distance=this.heightLoss=this.maxSpeed=0,this.clearance=1,this.minClearance=1/0,this.tuck=this.flare=this.opening=this.brake=this.separation=this.pressure=0,this.aoa=Lf,this.suitLift=this.suitDrag=0,this.stalled=!1,this.g=1,this.landing=this.impact=null,this._events=[],this._fraction=0,this._previousPose={},this._visiblePose=Object.create(this),this._solid={},this._hit={},this._points=Array.from({length:12},()=>({active:!1,x:0,y:0,z:0,r:0})),this._canopyPoint={},this._basis={},this._wing={},this.passMask=this._entered=this.passes=this.bestPass=this.passSpeed=this.passTime=0,Yf(this)}popEvents(){if(!this._events.length)return Vm;let t=this._events;return this._events=[],t}_event(t,e){this._events.push({type:t,time:this.time,...e})}_phase(t){this.phase=t,this.phaseTime=0}start(){return this.phase!=="ready"?!1:(this._phase("exit"),this.vx=Math.sin(this.yaw)*5.4,this.vz=-Math.cos(this.yaw)*5.4,this.vy=.52,this._sample(),this._event("exit"),!0)}deploy(t=!1){return this.phase!=="flight"?!1:(this._phase("opening"),Number.isFinite(this.minClearance)||(this.minClearance=this.clearance),this.tuck=this.flare=0,this.stalled=!1,this._event("deploy",{auto:t,altitude:this.clearance,speed:this.v}),!0)}update(t,e=0,n=0){if(!(t>0)||!Number.isFinite(t)||this.phase==="ready")return;if(this.landing||this.impact){this.phaseTime+=t;return}let s=this._fraction+t/oe,r=Math.floor(s+1e-10);this._fraction=s-r,e=nt(e,-1,1),n=nt(n,-1,1);for(let a=0;a<r;a++){if(a===r-1){let o=this._previousPose;o.phase=this.phase;for(let c of Kf)o[c]=this[c]}if(this._step(e,n),this.landing||this.impact){this.phaseTime+=(s-a-1)*oe,this._fraction=0;break}}}display(t=this._fraction){let e=this._previousPose;if(e.phase!==this.phase||this.impact||this.landing)return this;let n=this._visiblePose,s=nt(t);for(let r of Kf)n[r]=Ct(e[r],this[r],s);return n.clearance=n.y-this.world.height(n.x,n.z),n}_sample(){this.world.wind?.(this.x,this.y,this.z,this.time,this.wind),Ja(this),this.horizontal=Math.sqrt(this.vx*this.vx+this.vz*this.vz),this.vertical=-this.vy,this.path=Math.atan2(this.vy,this.horizontal),this.glide=this.vertical>0?this.horizontal/this.vertical:0,this.maxSpeed=Math.max(this.maxSpeed,this.v),this.heightLoss=this.world.exit.y+1-this.y}_auto(){let t=this.world,e=t.lz;if(!this.autoDeploy||!e||this.y>e.y+Jf+24||this.clearance>Jf||this.vy>=0)return!1;let n=this.y-this.clearance;if(Math.abs(n-e.y)>26||jf(t,this.x,this.z))return!1;let{x:s,z:r}=this,a=this.y-e.y;if(this.passes&&a>88&&this.clearance>88&&this.vertical<22&&Math.abs(this.bank)<.25){let o=e.x-s,c=e.z-r,l=(o*this.vx+c*this.vz)/Math.max(this.horizontal,1);if(Math.abs(o*this.vz-c*this.vx)/Math.max(this.horizontal,1)<115&&l<570&&Math.hypot(o,c)>1.88*a+52&&l>100&&Math.abs(t.height(s+this.vx,r+this.vz)-n)<12)return!1}return Math.abs(t.height(s+9,r)-n)<2.1&&Math.abs(t.height(s-9,r)-n)<2.1&&Math.abs(t.height(s,r+9)-n)<2.1&&Math.abs(t.height(s,r-9)-n)<2.1}_step(t,e){this.phase==="flight"&&this._auto()&&this.deploy(!0),this.phase==="opening"&&(this.opening=B((this.phaseTime-.35)/1.95),this.opening>=1&&(this._phase("canopy"),this._event("canopy",{altitude:this.clearance,speed:this.v}))),$a(this,t,e);let n=this.x+(this.vx+.5*this.ax*oe)*oe,s=this.y+(this.vy+.5*this.ay*oe)*oe,r=this.z+(this.vz+.5*this.az*oe)*oe,a=this._sweep(n,s,r),o=a?a.t:1,c=oe*o;this.time+=c,this.phaseTime+=c,this.airTime+=this.phase==="flight"||this.phase==="exit"?c:0;let l=(n-this.x)*o,h=(r-this.z)*o;if(this.distance+=Math.sqrt(l*l+h*h),this.x+=l,this.y+=(s-this.y)*o,this.z+=h,this.vx+=this.ax*c,this.vy+=this.ay*c,this.vz+=this.az*c,this._sample(),this.clearance=this.y-(a?this.world.height(this.x,this.z):this._floor),a){this._touch(a),this.phaseTime+=oe-c;return}this.phase==="exit"&&this.time>=$f-1e-9&&(this._phase("flight"),this._event("flight")),this.phase==="flight"&&(Vf(this,this.z-h),Zf(this),this.time>2.5&&(this.minClearance=Math.min(this.minClearance,this.clearance)),!this.stalled&&this.separation>.49?(this.stalled=!0,this._event("stall")):this.stalled&&this.separation<.18&&(this.stalled=!1,this._event("recover")))}_sweep(t,e,n){this._hit.t=2,this._dx=t-this.x,this._dy=e-this.y,this._dz=n-this.z;let s=Math.max(1-B(this.time/$f),B((this.opening-.035)/.82));this._floor=this.world.height(t,n);let r=!!this.world.relief||e-this._floor<80;if(this._probe(0,"pilot",t,e,n,Ct(.345,1,s),!0),s<1){let a=Pi(this.yaw,this.pitch,this.bank,this._basis),o=Us(this,this._wing),c=1-s;this._probe(1,"head",t+(.762*a.fx+.16*a.ux)*c,e+(.762*a.fy+.16*a.uy)*c+.72*s,n+(.762*a.fz+.16*a.uz)*c,.19,r),this._probe(2,"feet",t-.77*a.fx*c,e-.77*a.fy*c-.74*s,n-.77*a.fz*c,.2,r);for(let l=-1;l<=1;l+=2){let h=(o.cx+l*o.hx)*c,u=(o.cy+l*o.hy)*c,f=-(o.cz+l*o.hz)*c,d=h*a.rx+u*a.ux+f*a.fx,g=h*a.ry+u*a.uy+f*a.fy,x=h*a.rz+u*a.uz+f*a.fz,m=l===1?"right":"left";this._probe(l===1?3:4,m,t+d,e+g,n+x,.115,r),this._probe(l===1?10:11,m,t+.55*d,e+.55*g,n+.55*x,.188,r)}}else this._probe(1,"head",t,e+.72,n,.19,!1),this._probe(2,"feet",t,e-.74,n,.2,!1);if(this.opening>.12){let a=.28+.87*B(this.opening/.54);for(let o=0;o<5;o++){let c=io(this,(o-2)*.4,this._canopyPoint);this._probe(5+o,"canopy",c.x+this._dx,c.y+this._dy,c.z+this._dz,a,!0)}}return this._hit.t<=1?this._hit:null}_probe(t,e,n,s,r,a,o){let c=this._points[t],l=this.world,h=this._solid,u=this._hit,f=c.active?c.x:n-this._dx,d=c.active?c.y:s-this._dy,g=c.active?c.z:r-this._dz,x=c.active?c.r:a;c.x=n,c.y=s,c.z=r,c.r=a,c.active=!0;let m=t===0?Math.min(a,.41):a;if(l.sweep&&l.sweep(f,d,g,n,s,r,m,h)&&h.t<u.t&&(u.t=nt(h.t),u.kind=h.kind,u.nx=h.nx,u.ny=h.ny,u.nz=h.nz,u.part=e),!o)return;let p=t===0?this._floor:l.height(n,r),_=Hm(l,f,d-x,g,n,s-a,r,p);if(_>=u.t)return;let y=Ct(f,n,_),v=Ct(g,r,_),w=l.height(y-.25,v)-l.height(y+.25,v),S=l.height(y,v-.25)-l.height(y,v+.25),A=1/Math.sqrt(w*w+.25+S*S);u.kind=jf(l,y,v)?"water":"ground",u.t=_,u.nx=w*A,u.ny=.5*A,u.nz=S*A,u.part=e}_touch(t){Number.isFinite(this.minClearance)||(this.minClearance=this.clearance);let{x:e,y:n,z:s,vertical:r,horizontal:a,bank:o}=this,c=Math.sqrt(a*a+r*r),l=-(this.vx*t.nx+this.vy*t.ny+this.vz*t.nz);if(this.phase==="canopy"&&t.part==="pilot"&&t.kind==="ground"&&t.ny>.94&&Math.abs(o)<.46&&l<7.8&&r<7.6&&a<17){let u=this.world.lz,f=u?Math.hypot(e-u.x,s-u.z):1/0;this.landing={x:e,y:n,z:s,error:f,onTarget:!!u&&f<=u.r,speed:c,vertical:r,horizontal:a,hard:r>6||l>6.4},this._phase("landed"),this._event("landed",this.landing)}else this.impact={...t,x:e,y:n,z:s,speed:c,vertical:r,horizontal:a,stalled:this.stalled},this._phase("crashed"),this._event("crash",this.impact);this.vx=this.vy=this.vz=this.v=this.vertical=this.horizontal=this.glide=0,this.g=1,this.stalled=!1}};var Li=1200,Or=8e3,Nr=Li+Or,Gm=17,Jl=1e-7;function Wm(i,t){let e=.32*Math.sin(t*Math.PI/2),n=B((t-1.8)/.3),s=B((3.4-t)/.4);i.update(oe,e,-.76*(1-n)+.75*n*s)}var so=class{constructor(t,e){this.world=t,this.options={...e},this.clock=new Os(4096),this.rows=[]}start(){let t=new ss(this.world,this.options);return this.flight=t,t.start(),t.update(Gm),t.popEvents(),this.first=this.rows.length===0,this.startTime=null,this.previous=null,this.elapsedMs=0,this.steps=0,this.delivered=0,this.complete=!1,this.clock.reset(),t}tick(t,e){if(this.complete)return!0;if(!Number.isFinite(t))return!1;this.startTime??(this.startTime=t);let n=t-this.startTime;if(Math.abs(n-Li)<Jl&&(n=Li),Math.abs(n-Nr)<Jl&&(n=Nr),this.previous!==null&&n<=this.elapsedMs)return!1;this.elapsedMs=Math.min(Nr,n);let s=Math.floor((this.elapsedMs+Jl)/(1e3*oe));for(;this.steps<s;this.steps++)Wm(this.flight,this.steps*oe);this.flight.popEvents();let r=this.previous!==null&&e>this.previous;if(this.previous=e,r&&n>=Li&&n<=Nr&&(this.clock.sample(t),n>Li&&this.delivered++),n<Nr)return!1;let a=this.delivered*1e3/Or;return this.rows.push({...this.clock.summary(),first:this.first,hz:a}),this.complete=!0,!0}};/**
 * @license
 * Copyright 2010-2025 Three.js Authors
 * SPDX-License-Identifier: MIT
 */var gd=0,Sh=1,xd=2;var Th=1,vd=2,ti=3,gi=0,Ke=1,an=2,Mi=0,hs=1,Ah=2,Eh=3,Ch=4,yd=5,Hi=100,_d=101,Md=102,bd=103,wd=104,Sd=200,Td=201,Ad=202,Ed=203,To=204,Ao=205,Cd=206,Rd=207,Id=208,Pd=209,Ld=210,Dd=211,Ud=212,zd=213,Fd=214,Ko=0,jo=1,Qo=2,us=3,tc=4,ec=5,nc=6,ic=7,Rh=0,kd=1,Nd=2,bi=0,Od=1,Bd=2,Vd=3,Hd=4,Gd=5,Wd=6,Xd=7;var Ih=300,ms=301,gs=302,sc=303,rc=304,ua=306,sr=1e3,Bi=1001,Eo=1002,rn=1003,qd=1004;var fa=1005;var $e=1006,ac=1007;var ei=1008,Ph=1008,In=1009,Lh=1010,Dh=1011,ur=1012,oc=1013,qi=1014,ni=1015,fr=1016,cc=1017,lc=1018,dr=1020,Uh=35902,zh=35899,Fh=1021,kh=1022,on=1023,rr=1026,pr=1027,Nh=1028,hc=1029,Oh=1030,uc=1031;var fc=1033,da=33776,pa=33777,ma=33778,ga=33779,dc=35840,pc=35841,mc=35842,gc=35843,xc=36196,vc=37492,yc=37496,_c=37808,Mc=37809,bc=37810,wc=37811,Sc=37812,Tc=37813,Ac=37814,Ec=37815,Cc=37816,Rc=37817,Ic=37818,Pc=37819,Lc=37820,Dc=37821,Uc=36492,zc=36494,Fc=36495,kc=36283,Nc=36284,Oc=36285,Bc=36286;var Xr=2300,Co=2301,So=2302,yh=2400,_h=2401,Mh=2402;var Yd=3200,Zd=3201;var Jd=0,$d=1,wi="",pn="srgb",fs="srgb-linear",qr="linear",ue="srgb";var ls=7680;var bh=519,Kd=512,jd=513,Qd=514,Bh=515,tp=516,ep=517,np=518,ip=519,Ro=35044,Si=35048;var Vh="300 es",Nn=2e3,Yr=2001;var xi=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[t]===void 0&&(n[t]=[]),n[t].indexOf(e)===-1&&n[t].push(e)}hasEventListener(t,e){let n=this._listeners;return n===void 0?!1:n[t]!==void 0&&n[t].indexOf(e)!==-1}removeEventListener(t,e){let n=this._listeners;if(n===void 0)return;let s=n[t];if(s!==void 0){let r=s.indexOf(e);r!==-1&&s.splice(r,1)}}dispatchEvent(t){let e=this._listeners;if(e===void 0)return;let n=e[t.type];if(n!==void 0){t.target=this;let s=n.slice(0);for(let r=0,a=s.length;r<a;r++)s[r].call(this,t);t.target=null}}},Ve=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];var $l=Math.PI/180,Io=180/Math.PI;function Vi(){let i=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(Ve[i&255]+Ve[i>>8&255]+Ve[i>>16&255]+Ve[i>>24&255]+"-"+Ve[t&255]+Ve[t>>8&255]+"-"+Ve[t>>16&15|64]+Ve[t>>24&255]+"-"+Ve[e&63|128]+Ve[e>>8&255]+"-"+Ve[e>>16&255]+Ve[e>>24&255]+Ve[n&255]+Ve[n>>8&255]+Ve[n>>16&255]+Ve[n>>24&255]).toLowerCase()}function ne(i,t,e){return Math.max(t,Math.min(e,i))}function Xm(i,t){return(i%t+t)%t}function Kl(i,t,e){return(1-e)*i+e*t}function sn(i,t){switch(t.constructor){case Float32Array:return i;case Uint32Array:return i/4294967295;case Uint16Array:return i/65535;case Uint8Array:return i/255;case Int32Array:return Math.max(i/2147483647,-1);case Int16Array:return Math.max(i/32767,-1);case Int8Array:return Math.max(i/127,-1);default:throw new Error("Invalid component type.")}}function $t(i,t){switch(t.constructor){case Float32Array:return i;case Uint32Array:return Math.round(i*4294967295);case Uint16Array:return Math.round(i*65535);case Uint8Array:return Math.round(i*255);case Int32Array:return Math.round(i*2147483647);case Int16Array:return Math.round(i*32767);case Int8Array:return Math.round(i*127);default:throw new Error("Invalid component type.")}}var jt=class i{constructor(t=0,e=0){i.prototype.isVector2=!0,this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,n=this.y,s=t.elements;return this.x=s[0]*e+s[3]*n+s[6],this.y=s[1]*e+s[4]*n+s[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=ne(this.x,t.x,e.x),this.y=ne(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=ne(this.x,t,e),this.y=ne(this.y,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(ne(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(ne(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y;return e*e+n*n}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){let n=Math.cos(e),s=Math.sin(e),r=this.x-t.x,a=this.y-t.y;return this.x=r*n-a*s+t.x,this.y=r*s+a*n+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},Bn=class{constructor(t=0,e=0,n=0,s=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=n,this._w=s}static slerpFlat(t,e,n,s,r,a,o){let c=n[s+0],l=n[s+1],h=n[s+2],u=n[s+3],f=r[a+0],d=r[a+1],g=r[a+2],x=r[a+3];if(o===0){t[e+0]=c,t[e+1]=l,t[e+2]=h,t[e+3]=u;return}if(o===1){t[e+0]=f,t[e+1]=d,t[e+2]=g,t[e+3]=x;return}if(u!==x||c!==f||l!==d||h!==g){let m=1-o,p=c*f+l*d+h*g+u*x,_=p>=0?1:-1,y=1-p*p;if(y>Number.EPSILON){let w=Math.sqrt(y),S=Math.atan2(w,p*_);m=Math.sin(m*S)/w,o=Math.sin(o*S)/w}let v=o*_;if(c=c*m+f*v,l=l*m+d*v,h=h*m+g*v,u=u*m+x*v,m===1-o){let w=1/Math.sqrt(c*c+l*l+h*h+u*u);c*=w,l*=w,h*=w,u*=w}}t[e]=c,t[e+1]=l,t[e+2]=h,t[e+3]=u}static multiplyQuaternionsFlat(t,e,n,s,r,a){let o=n[s],c=n[s+1],l=n[s+2],h=n[s+3],u=r[a],f=r[a+1],d=r[a+2],g=r[a+3];return t[e]=o*g+h*u+c*d-l*f,t[e+1]=c*g+h*f+l*u-o*d,t[e+2]=l*g+h*d+o*f-c*u,t[e+3]=h*g-o*u-c*f-l*d,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,n,s){return this._x=t,this._y=e,this._z=n,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let n=t._x,s=t._y,r=t._z,a=t._order,o=Math.cos,c=Math.sin,l=o(n/2),h=o(s/2),u=o(r/2),f=c(n/2),d=c(s/2),g=c(r/2);switch(a){case"XYZ":this._x=f*h*u+l*d*g,this._y=l*d*u-f*h*g,this._z=l*h*g+f*d*u,this._w=l*h*u-f*d*g;break;case"YXZ":this._x=f*h*u+l*d*g,this._y=l*d*u-f*h*g,this._z=l*h*g-f*d*u,this._w=l*h*u+f*d*g;break;case"ZXY":this._x=f*h*u-l*d*g,this._y=l*d*u+f*h*g,this._z=l*h*g+f*d*u,this._w=l*h*u-f*d*g;break;case"ZYX":this._x=f*h*u-l*d*g,this._y=l*d*u+f*h*g,this._z=l*h*g-f*d*u,this._w=l*h*u+f*d*g;break;case"YZX":this._x=f*h*u+l*d*g,this._y=l*d*u+f*h*g,this._z=l*h*g-f*d*u,this._w=l*h*u-f*d*g;break;case"XZY":this._x=f*h*u-l*d*g,this._y=l*d*u-f*h*g,this._z=l*h*g+f*d*u,this._w=l*h*u+f*d*g;break;default:console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: "+a)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let n=e/2,s=Math.sin(n);return this._x=t.x*s,this._y=t.y*s,this._z=t.z*s,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,n=e[0],s=e[4],r=e[8],a=e[1],o=e[5],c=e[9],l=e[2],h=e[6],u=e[10],f=n+o+u;if(f>0){let d=.5/Math.sqrt(f+1);this._w=.25/d,this._x=(h-c)*d,this._y=(r-l)*d,this._z=(a-s)*d}else if(n>o&&n>u){let d=2*Math.sqrt(1+n-o-u);this._w=(h-c)/d,this._x=.25*d,this._y=(s+a)/d,this._z=(r+l)/d}else if(o>u){let d=2*Math.sqrt(1+o-n-u);this._w=(r-l)/d,this._x=(s+a)/d,this._y=.25*d,this._z=(c+h)/d}else{let d=2*Math.sqrt(1+u-n-o);this._w=(a-s)/d,this._x=(r+l)/d,this._y=(c+h)/d,this._z=.25*d}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let n=t.dot(e)+1;return n<1e-8?(n=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=n):(this._x=0,this._y=-t.z,this._z=t.y,this._w=n)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=n),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(ne(this.dot(t),-1,1)))}rotateTowards(t,e){let n=this.angleTo(t);if(n===0)return this;let s=Math.min(1,e/n);return this.slerp(t,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let n=t._x,s=t._y,r=t._z,a=t._w,o=e._x,c=e._y,l=e._z,h=e._w;return this._x=n*h+a*o+s*l-r*c,this._y=s*h+a*c+r*o-n*l,this._z=r*h+a*l+n*c-s*o,this._w=a*h-n*o-s*c-r*l,this._onChangeCallback(),this}slerp(t,e){if(e===0)return this;if(e===1)return this.copy(t);let n=this._x,s=this._y,r=this._z,a=this._w,o=a*t._w+n*t._x+s*t._y+r*t._z;if(o<0?(this._w=-t._w,this._x=-t._x,this._y=-t._y,this._z=-t._z,o=-o):this.copy(t),o>=1)return this._w=a,this._x=n,this._y=s,this._z=r,this;let c=1-o*o;if(c<=Number.EPSILON){let d=1-e;return this._w=d*a+e*this._w,this._x=d*n+e*this._x,this._y=d*s+e*this._y,this._z=d*r+e*this._z,this.normalize(),this}let l=Math.sqrt(c),h=Math.atan2(l,o),u=Math.sin((1-e)*h)/l,f=Math.sin(e*h)/l;return this._w=a*u+this._w*f,this._x=n*u+this._x*f,this._y=s*u+this._y*f,this._z=r*u+this._z*f,this._onChangeCallback(),this}slerpQuaternions(t,e,n){return this.copy(t).slerp(e,n)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),n=Math.random(),s=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(s*Math.sin(t),s*Math.cos(t),r*Math.sin(e),r*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},V=class i{constructor(t=0,e=0,n=0){i.prototype.isVector3=!0,this.x=t,this.y=e,this.z=n}set(t,e,n){return n===void 0&&(n=this.z),this.x=t,this.y=e,this.z=n,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(Qf.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(Qf.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,n=this.y,s=this.z,r=t.elements;return this.x=r[0]*e+r[3]*n+r[6]*s,this.y=r[1]*e+r[4]*n+r[7]*s,this.z=r[2]*e+r[5]*n+r[8]*s,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,n=this.y,s=this.z,r=t.elements,a=1/(r[3]*e+r[7]*n+r[11]*s+r[15]);return this.x=(r[0]*e+r[4]*n+r[8]*s+r[12])*a,this.y=(r[1]*e+r[5]*n+r[9]*s+r[13])*a,this.z=(r[2]*e+r[6]*n+r[10]*s+r[14])*a,this}applyQuaternion(t){let e=this.x,n=this.y,s=this.z,r=t.x,a=t.y,o=t.z,c=t.w,l=2*(a*s-o*n),h=2*(o*e-r*s),u=2*(r*n-a*e);return this.x=e+c*l+a*u-o*h,this.y=n+c*h+o*l-r*u,this.z=s+c*u+r*h-a*l,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,n=this.y,s=this.z,r=t.elements;return this.x=r[0]*e+r[4]*n+r[8]*s,this.y=r[1]*e+r[5]*n+r[9]*s,this.z=r[2]*e+r[6]*n+r[10]*s,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=ne(this.x,t.x,e.x),this.y=ne(this.y,t.y,e.y),this.z=ne(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=ne(this.x,t,e),this.y=ne(this.y,t,e),this.z=ne(this.z,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(ne(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let n=t.x,s=t.y,r=t.z,a=e.x,o=e.y,c=e.z;return this.x=s*c-r*o,this.y=r*a-n*c,this.z=n*o-s*a,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let n=t.dot(this)/e;return this.copy(t).multiplyScalar(n)}projectOnPlane(t){return jl.copy(this).projectOnVector(t),this.sub(jl)}reflect(t){return this.sub(jl.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(ne(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y,s=this.z-t.z;return e*e+n*n+s*s}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,n){let s=Math.sin(e)*t;return this.x=s*Math.sin(n),this.y=Math.cos(e)*t,this.z=s*Math.cos(n),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,n){return this.x=t*Math.sin(e),this.y=n,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),n=this.setFromMatrixColumn(t,1).length(),s=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=n,this.z=s,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,n=Math.sqrt(1-e*e);return this.x=n*Math.cos(t),this.y=e,this.z=n*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},jl=new V,Qf=new Bn,Jt=class i{constructor(t,e,n,s,r,a,o,c,l){i.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,n,s,r,a,o,c,l)}set(t,e,n,s,r,a,o,c,l){let h=this.elements;return h[0]=t,h[1]=s,h[2]=o,h[3]=e,h[4]=r,h[5]=c,h[6]=n,h[7]=a,h[8]=l,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],this}extractBasis(t,e,n){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,s=e.elements,r=this.elements,a=n[0],o=n[3],c=n[6],l=n[1],h=n[4],u=n[7],f=n[2],d=n[5],g=n[8],x=s[0],m=s[3],p=s[6],_=s[1],y=s[4],v=s[7],w=s[2],S=s[5],A=s[8];return r[0]=a*x+o*_+c*w,r[3]=a*m+o*y+c*S,r[6]=a*p+o*v+c*A,r[1]=l*x+h*_+u*w,r[4]=l*m+h*y+u*S,r[7]=l*p+h*v+u*A,r[2]=f*x+d*_+g*w,r[5]=f*m+d*y+g*S,r[8]=f*p+d*v+g*A,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[1],s=t[2],r=t[3],a=t[4],o=t[5],c=t[6],l=t[7],h=t[8];return e*a*h-e*o*l-n*r*h+n*o*c+s*r*l-s*a*c}invert(){let t=this.elements,e=t[0],n=t[1],s=t[2],r=t[3],a=t[4],o=t[5],c=t[6],l=t[7],h=t[8],u=h*a-o*l,f=o*c-h*r,d=l*r-a*c,g=e*u+n*f+s*d;if(g===0)return this.set(0,0,0,0,0,0,0,0,0);let x=1/g;return t[0]=u*x,t[1]=(s*l-h*n)*x,t[2]=(o*n-s*a)*x,t[3]=f*x,t[4]=(h*e-s*c)*x,t[5]=(s*r-o*e)*x,t[6]=d*x,t[7]=(n*c-l*e)*x,t[8]=(a*e-n*r)*x,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,n,s,r,a,o){let c=Math.cos(r),l=Math.sin(r);return this.set(n*c,n*l,-n*(c*a+l*o)+a+t,-s*l,s*c,-s*(-l*a+c*o)+o+e,0,0,1),this}scale(t,e){return this.premultiply(Ql.makeScale(t,e)),this}rotate(t){return this.premultiply(Ql.makeRotation(-t)),this}translate(t,e){return this.premultiply(Ql.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,n,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,n=t.elements;for(let s=0;s<9;s++)if(e[s]!==n[s])return!1;return!0}fromArray(t,e=0){for(let n=0;n<9;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t}clone(){return new this.constructor().fromArray(this.elements)}},Ql=new Jt;function Hh(i){for(let t=i.length-1;t>=0;--t)if(i[t]>=65535)return!0;return!1}function Zr(i){return document.createElementNS("http://www.w3.org/1999/xhtml",i)}function sp(){let i=Zr("canvas");return i.style.display="block",i}var td={};function ar(i){i in td||(td[i]=!0,console.warn(i))}function rp(i,t,e){return new Promise(function(n,s){function r(){switch(i.clientWaitSync(t,i.SYNC_FLUSH_COMMANDS_BIT,0)){case i.WAIT_FAILED:s();break;case i.TIMEOUT_EXPIRED:setTimeout(r,e);break;default:n()}}setTimeout(r,e)})}var ed=new Jt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),nd=new Jt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function qm(){let i={enabled:!0,workingColorSpace:fs,spaces:{},convert:function(s,r,a){return this.enabled===!1||r===a||!r||!a||(this.spaces[r].transfer===ue&&(s.r=mi(s.r),s.g=mi(s.g),s.b=mi(s.b)),this.spaces[r].primaries!==this.spaces[a].primaries&&(s.applyMatrix3(this.spaces[r].toXYZ),s.applyMatrix3(this.spaces[a].fromXYZ)),this.spaces[a].transfer===ue&&(s.r=ir(s.r),s.g=ir(s.g),s.b=ir(s.b))),s},workingToColorSpace:function(s,r){return this.convert(s,this.workingColorSpace,r)},colorSpaceToWorking:function(s,r){return this.convert(s,r,this.workingColorSpace)},getPrimaries:function(s){return this.spaces[s].primaries},getTransfer:function(s){return s===wi?qr:this.spaces[s].transfer},getToneMappingMode:function(s){return this.spaces[s].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(s,r=this.workingColorSpace){return s.fromArray(this.spaces[r].luminanceCoefficients)},define:function(s){Object.assign(this.spaces,s)},_getMatrix:function(s,r,a){return s.copy(this.spaces[r].toXYZ).multiply(this.spaces[a].fromXYZ)},_getDrawingBufferColorSpace:function(s){return this.spaces[s].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(s=this.workingColorSpace){return this.spaces[s].workingColorSpaceConfig.unpackColorSpace},fromWorkingColorSpace:function(s,r){return ar("THREE.ColorManagement: .fromWorkingColorSpace() has been renamed to .workingToColorSpace()."),i.workingToColorSpace(s,r)},toWorkingColorSpace:function(s,r){return ar("THREE.ColorManagement: .toWorkingColorSpace() has been renamed to .colorSpaceToWorking()."),i.colorSpaceToWorking(s,r)}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],n=[.3127,.329];return i.define({[fs]:{primaries:t,whitePoint:n,transfer:qr,toXYZ:ed,fromXYZ:nd,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:pn},outputColorSpaceConfig:{drawingBufferColorSpace:pn}},[pn]:{primaries:t,whitePoint:n,transfer:ue,toXYZ:ed,fromXYZ:nd,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:pn}}}),i}var se=qm();function mi(i){return i<.04045?i*.0773993808:Math.pow(i*.9478672986+.0521327014,2.4)}function ir(i){return i<.0031308?i*12.92:1.055*Math.pow(i,.41666)-.055}var Xs,Po=class{static getDataURL(t,e="image/png"){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let n;if(t instanceof HTMLCanvasElement)n=t;else{Xs===void 0&&(Xs=Zr("canvas")),Xs.width=t.width,Xs.height=t.height;let s=Xs.getContext("2d");t instanceof ImageData?s.putImageData(t,0,0):s.drawImage(t,0,0,t.width,t.height),n=Xs}return n.toDataURL(e)}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){let e=Zr("canvas");e.width=t.width,e.height=t.height;let n=e.getContext("2d");n.drawImage(t,0,0,t.width,t.height);let s=n.getImageData(0,0,t.width,t.height),r=s.data;for(let a=0;a<r.length;a++)r[a]=mi(r[a]/255)*255;return n.putImageData(s,0,0),e}else if(t.data){let e=t.data.slice(0);for(let n=0;n<e.length;n++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[n]=Math.floor(mi(e[n]/255)*255):e[n]=mi(e[n]);return{data:e,width:t.width,height:t.height}}else return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}},Ym=0,or=class{constructor(t=null){this.isSource=!0,Object.defineProperty(this,"id",{value:Ym++}),this.uuid=Vi(),this.data=t,this.dataReady=!0,this.version=0}getSize(t){let e=this.data;return typeof HTMLVideoElement<"u"&&e instanceof HTMLVideoElement?t.set(e.videoWidth,e.videoHeight,0):e instanceof VideoFrame?t.set(e.displayHeight,e.displayWidth,0):e!==null?t.set(e.width,e.height,e.depth||0):t.set(0,0,0),t}set needsUpdate(t){t===!0&&this.version++}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];let n={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let a=0,o=s.length;a<o;a++)s[a].isDataTexture?r.push(th(s[a].image)):r.push(th(s[a]))}else r=th(s);n.url=r}return e||(t.images[this.uuid]=n),n}};function th(i){return typeof HTMLImageElement<"u"&&i instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&i instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&i instanceof ImageBitmap?Po.getDataURL(i):i.data?{data:Array.from(i.data),width:i.width,height:i.height,type:i.data.constructor.name}:(console.warn("THREE.Texture: Unable to serialize Texture."),{})}var Zm=0,eh=new V,We=class i extends xi{constructor(t=i.DEFAULT_IMAGE,e=i.DEFAULT_MAPPING,n=Bi,s=Bi,r=$e,a=ei,o=on,c=In,l=i.DEFAULT_ANISOTROPY,h=wi){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Zm++}),this.uuid=Vi(),this.name="",this.source=new or(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=n,this.wrapT=s,this.magFilter=r,this.minFilter=a,this.anisotropy=l,this.format=o,this.internalFormat=null,this.type=c,this.offset=new jt(0,0),this.repeat=new jt(1,1),this.center=new jt(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Jt,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0}get width(){return this.source.getSize(eh).x}get height(){return this.source.getSize(eh).y}get depth(){return this.source.getSize(eh).z}get image(){return this.source.data}set image(t=null){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.renderTarget=t.renderTarget,this.isRenderTargetTexture=t.isRenderTargetTexture,this.isArrayTexture=t.isArrayTexture,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}setValues(t){for(let e in t){let n=t[e];if(n===void 0){console.warn(`THREE.Texture.setValues(): parameter '${e}' has value of undefined.`);continue}let s=this[e];if(s===void 0){console.warn(`THREE.Texture.setValues(): property '${e}' does not exist.`);continue}s&&n&&s.isVector2&&n.isVector2||s&&n&&s.isVector3&&n.isVector3||s&&n&&s.isMatrix3&&n.isMatrix3?s.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),e||(t.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==Ih)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case sr:t.x=t.x-Math.floor(t.x);break;case Bi:t.x=t.x<0?0:1;break;case Eo:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case sr:t.y=t.y-Math.floor(t.y);break;case Bi:t.y=t.y<0?0:1;break;case Eo:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};We.DEFAULT_IMAGE=null;We.DEFAULT_MAPPING=Ih;We.DEFAULT_ANISOTROPY=1;var ie=class i{constructor(t=0,e=0,n=0,s=1){i.prototype.isVector4=!0,this.x=t,this.y=e,this.z=n,this.w=s}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,n,s){return this.x=t,this.y=e,this.z=n,this.w=s,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){let e=this.x,n=this.y,s=this.z,r=this.w,a=t.elements;return this.x=a[0]*e+a[4]*n+a[8]*s+a[12]*r,this.y=a[1]*e+a[5]*n+a[9]*s+a[13]*r,this.z=a[2]*e+a[6]*n+a[10]*s+a[14]*r,this.w=a[3]*e+a[7]*n+a[11]*s+a[15]*r,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);let e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,n,s,r,c=t.elements,l=c[0],h=c[4],u=c[8],f=c[1],d=c[5],g=c[9],x=c[2],m=c[6],p=c[10];if(Math.abs(h-f)<.01&&Math.abs(u-x)<.01&&Math.abs(g-m)<.01){if(Math.abs(h+f)<.1&&Math.abs(u+x)<.1&&Math.abs(g+m)<.1&&Math.abs(l+d+p-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;let y=(l+1)/2,v=(d+1)/2,w=(p+1)/2,S=(h+f)/4,A=(u+x)/4,R=(g+m)/4;return y>v&&y>w?y<.01?(n=0,s=.707106781,r=.707106781):(n=Math.sqrt(y),s=S/n,r=A/n):v>w?v<.01?(n=.707106781,s=0,r=.707106781):(s=Math.sqrt(v),n=S/s,r=R/s):w<.01?(n=.707106781,s=.707106781,r=0):(r=Math.sqrt(w),n=A/r,s=R/r),this.set(n,s,r,e),this}let _=Math.sqrt((m-g)*(m-g)+(u-x)*(u-x)+(f-h)*(f-h));return Math.abs(_)<.001&&(_=1),this.x=(m-g)/_,this.y=(u-x)/_,this.z=(f-h)/_,this.w=Math.acos((l+d+p-1)/2),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=ne(this.x,t.x,e.x),this.y=ne(this.y,t.y,e.y),this.z=ne(this.z,t.z,e.z),this.w=ne(this.w,t.w,e.w),this}clampScalar(t,e){return this.x=ne(this.x,t,e),this.y=ne(this.y,t,e),this.z=ne(this.z,t,e),this.w=ne(this.w,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(ne(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this.w=t.w+(e.w-t.w)*n,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},Lo=class extends xi{constructor(t=1,e=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:$e,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1},n),this.isRenderTarget=!0,this.width=t,this.height=e,this.depth=n.depth,this.scissor=new ie(0,0,t,e),this.scissorTest=!1,this.viewport=new ie(0,0,t,e);let s={width:t,height:e,depth:n.depth},r=new We(s);this.textures=[];let a=n.count;for(let o=0;o<a;o++)this.textures[o]=r.clone(),this.textures[o].isRenderTargetTexture=!0,this.textures[o].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview}_setTextureOptions(t={}){let e={minFilter:$e,generateMipmaps:!1,flipY:!1,internalFormat:null};t.mapping!==void 0&&(e.mapping=t.mapping),t.wrapS!==void 0&&(e.wrapS=t.wrapS),t.wrapT!==void 0&&(e.wrapT=t.wrapT),t.wrapR!==void 0&&(e.wrapR=t.wrapR),t.magFilter!==void 0&&(e.magFilter=t.magFilter),t.minFilter!==void 0&&(e.minFilter=t.minFilter),t.format!==void 0&&(e.format=t.format),t.type!==void 0&&(e.type=t.type),t.anisotropy!==void 0&&(e.anisotropy=t.anisotropy),t.colorSpace!==void 0&&(e.colorSpace=t.colorSpace),t.flipY!==void 0&&(e.flipY=t.flipY),t.generateMipmaps!==void 0&&(e.generateMipmaps=t.generateMipmaps),t.internalFormat!==void 0&&(e.internalFormat=t.internalFormat);for(let n=0;n<this.textures.length;n++)this.textures[n].setValues(e)}get texture(){return this.textures[0]}set texture(t){this.textures[0]=t}set depthTexture(t){this._depthTexture!==null&&(this._depthTexture.renderTarget=null),t!==null&&(t.renderTarget=this),this._depthTexture=t}get depthTexture(){return this._depthTexture}setSize(t,e,n=1){if(this.width!==t||this.height!==e||this.depth!==n){this.width=t,this.height=e,this.depth=n;for(let s=0,r=this.textures.length;s<r;s++)this.textures[s].image.width=t,this.textures[s].image.height=e,this.textures[s].image.depth=n,this.textures[s].isArrayTexture=this.textures[s].image.depth>1;this.dispose()}this.viewport.set(0,0,t,e),this.scissor.set(0,0,t,e)}clone(){return new this.constructor().copy(this)}copy(t){this.width=t.width,this.height=t.height,this.depth=t.depth,this.scissor.copy(t.scissor),this.scissorTest=t.scissorTest,this.viewport.copy(t.viewport),this.textures.length=0;for(let e=0,n=t.textures.length;e<n;e++){this.textures[e]=t.textures[e].clone(),this.textures[e].isRenderTargetTexture=!0,this.textures[e].renderTarget=this;let s=Object.assign({},t.textures[e].image);this.textures[e].source=new or(s)}return this.depthBuffer=t.depthBuffer,this.stencilBuffer=t.stencilBuffer,this.resolveDepthBuffer=t.resolveDepthBuffer,this.resolveStencilBuffer=t.resolveStencilBuffer,t.depthTexture!==null&&(this.depthTexture=t.depthTexture.clone()),this.samples=t.samples,this}dispose(){this.dispatchEvent({type:"dispose"})}},Qn=class extends Lo{constructor(t=1,e=1,n={}){super(t,e,n),this.isWebGLRenderTarget=!0}},Jr=class extends We{constructor(t=null,e=1,n=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:t,width:e,height:n,depth:s},this.magFilter=rn,this.minFilter=rn,this.wrapR=Bi,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(t){this.layerUpdates.add(t)}clearLayerUpdates(){this.layerUpdates.clear()}};var Do=class extends We{constructor(t=null,e=1,n=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:t,width:e,height:n,depth:s},this.magFilter=rn,this.minFilter=rn,this.wrapR=Bi,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var Gi=class{constructor(t=new V(1/0,1/0,1/0),e=new V(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e+=3)this.expandByPoint(zn.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,n=t.count;e<n;e++)this.expandByPoint(zn.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let n=zn.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(n),this.max.copy(t).add(n),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);let n=t.geometry;if(n!==void 0){let r=n.getAttribute("position");if(e===!0&&r!==void 0&&t.isInstancedMesh!==!0)for(let a=0,o=r.count;a<o;a++)t.isMesh===!0?t.getVertexPosition(a,zn):zn.fromBufferAttribute(r,a),zn.applyMatrix4(t.matrixWorld),this.expandByPoint(zn);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),ro.copy(t.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),ro.copy(n.boundingBox)),ro.applyMatrix4(t.matrixWorld),this.union(ro)}let s=t.children;for(let r=0,a=s.length;r<a;r++)this.expandByObject(s[r],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,zn),zn.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,n;return t.normal.x>0?(e=t.normal.x*this.min.x,n=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,n=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,n+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,n+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,n+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,n+=t.normal.z*this.min.z),e<=-t.constant&&n>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(Br),ao.subVectors(this.max,Br),qs.subVectors(t.a,Br),Ys.subVectors(t.b,Br),Zs.subVectors(t.c,Br),Di.subVectors(Ys,qs),Ui.subVectors(Zs,Ys),rs.subVectors(qs,Zs);let e=[0,-Di.z,Di.y,0,-Ui.z,Ui.y,0,-rs.z,rs.y,Di.z,0,-Di.x,Ui.z,0,-Ui.x,rs.z,0,-rs.x,-Di.y,Di.x,0,-Ui.y,Ui.x,0,-rs.y,rs.x,0];return!nh(e,qs,Ys,Zs,ao)||(e=[1,0,0,0,1,0,0,0,1],!nh(e,qs,Ys,Zs,ao))?!1:(oo.crossVectors(Di,Ui),e=[oo.x,oo.y,oo.z],nh(e,qs,Ys,Zs,ao))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,zn).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(zn).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(li[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),li[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),li[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),li[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),li[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),li[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),li[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),li[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(li),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(t){return this.min.fromArray(t.min),this.max.fromArray(t.max),this}},li=[new V,new V,new V,new V,new V,new V,new V,new V],zn=new V,ro=new Gi,qs=new V,Ys=new V,Zs=new V,Di=new V,Ui=new V,rs=new V,Br=new V,ao=new V,oo=new V,as=new V;function nh(i,t,e,n,s){for(let r=0,a=i.length-3;r<=a;r+=3){as.fromArray(i,r);let o=s.x*Math.abs(as.x)+s.y*Math.abs(as.y)+s.z*Math.abs(as.z),c=t.dot(as),l=e.dot(as),h=n.dot(as);if(Math.max(-Math.max(c,l,h),Math.min(c,l,h))>o)return!1}return!0}var Jm=new Gi,Vr=new V,ih=new V,En=class{constructor(t=new V,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){let n=this.center;e!==void 0?n.copy(e):Jm.setFromPoints(t).getCenter(n);let s=0;for(let r=0,a=t.length;r<a;r++)s=Math.max(s,n.distanceToSquared(t[r]));return this.radius=Math.sqrt(s),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){let e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){let n=this.center.distanceToSquared(t);return e.copy(t),n>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;Vr.subVectors(t,this.center);let e=Vr.lengthSq();if(e>this.radius*this.radius){let n=Math.sqrt(e),s=(n-this.radius)*.5;this.center.addScaledVector(Vr,s/n),this.radius+=s}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(ih.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(Vr.copy(t.center).add(ih)),this.expandByPoint(Vr.copy(t.center).sub(ih))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(t){return this.radius=t.radius,this.center.fromArray(t.center),this}},hi=new V,sh=new V,co=new V,zi=new V,rh=new V,lo=new V,ah=new V,Uo=class{constructor(t=new V,e=new V(0,0,-1)){this.origin=t,this.direction=e}set(t,e){return this.origin.copy(t),this.direction.copy(e),this}copy(t){return this.origin.copy(t.origin),this.direction.copy(t.direction),this}at(t,e){return e.copy(this.origin).addScaledVector(this.direction,t)}lookAt(t){return this.direction.copy(t).sub(this.origin).normalize(),this}recast(t){return this.origin.copy(this.at(t,hi)),this}closestPointToPoint(t,e){e.subVectors(t,this.origin);let n=e.dot(this.direction);return n<0?e.copy(this.origin):e.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(t){return Math.sqrt(this.distanceSqToPoint(t))}distanceSqToPoint(t){let e=hi.subVectors(t,this.origin).dot(this.direction);return e<0?this.origin.distanceToSquared(t):(hi.copy(this.origin).addScaledVector(this.direction,e),hi.distanceToSquared(t))}distanceSqToSegment(t,e,n,s){sh.copy(t).add(e).multiplyScalar(.5),co.copy(e).sub(t).normalize(),zi.copy(this.origin).sub(sh);let r=t.distanceTo(e)*.5,a=-this.direction.dot(co),o=zi.dot(this.direction),c=-zi.dot(co),l=zi.lengthSq(),h=Math.abs(1-a*a),u,f,d,g;if(h>0)if(u=a*c-o,f=a*o-c,g=r*h,u>=0)if(f>=-g)if(f<=g){let x=1/h;u*=x,f*=x,d=u*(u+a*f+2*o)+f*(a*u+f+2*c)+l}else f=r,u=Math.max(0,-(a*f+o)),d=-u*u+f*(f+2*c)+l;else f=-r,u=Math.max(0,-(a*f+o)),d=-u*u+f*(f+2*c)+l;else f<=-g?(u=Math.max(0,-(-a*r+o)),f=u>0?-r:Math.min(Math.max(-r,-c),r),d=-u*u+f*(f+2*c)+l):f<=g?(u=0,f=Math.min(Math.max(-r,-c),r),d=f*(f+2*c)+l):(u=Math.max(0,-(a*r+o)),f=u>0?r:Math.min(Math.max(-r,-c),r),d=-u*u+f*(f+2*c)+l);else f=a>0?-r:r,u=Math.max(0,-(a*f+o)),d=-u*u+f*(f+2*c)+l;return n&&n.copy(this.origin).addScaledVector(this.direction,u),s&&s.copy(sh).addScaledVector(co,f),d}intersectSphere(t,e){hi.subVectors(t.center,this.origin);let n=hi.dot(this.direction),s=hi.dot(hi)-n*n,r=t.radius*t.radius;if(s>r)return null;let a=Math.sqrt(r-s),o=n-a,c=n+a;return c<0?null:o<0?this.at(c,e):this.at(o,e)}intersectsSphere(t){return t.radius<0?!1:this.distanceSqToPoint(t.center)<=t.radius*t.radius}distanceToPlane(t){let e=t.normal.dot(this.direction);if(e===0)return t.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(t.normal)+t.constant)/e;return n>=0?n:null}intersectPlane(t,e){let n=this.distanceToPlane(t);return n===null?null:this.at(n,e)}intersectsPlane(t){let e=t.distanceToPoint(this.origin);return e===0||t.normal.dot(this.direction)*e<0}intersectBox(t,e){let n,s,r,a,o,c,l=1/this.direction.x,h=1/this.direction.y,u=1/this.direction.z,f=this.origin;return l>=0?(n=(t.min.x-f.x)*l,s=(t.max.x-f.x)*l):(n=(t.max.x-f.x)*l,s=(t.min.x-f.x)*l),h>=0?(r=(t.min.y-f.y)*h,a=(t.max.y-f.y)*h):(r=(t.max.y-f.y)*h,a=(t.min.y-f.y)*h),n>a||r>s||((r>n||isNaN(n))&&(n=r),(a<s||isNaN(s))&&(s=a),u>=0?(o=(t.min.z-f.z)*u,c=(t.max.z-f.z)*u):(o=(t.max.z-f.z)*u,c=(t.min.z-f.z)*u),n>c||o>s)||((o>n||n!==n)&&(n=o),(c<s||s!==s)&&(s=c),s<0)?null:this.at(n>=0?n:s,e)}intersectsBox(t){return this.intersectBox(t,hi)!==null}intersectTriangle(t,e,n,s,r){rh.subVectors(e,t),lo.subVectors(n,t),ah.crossVectors(rh,lo);let a=this.direction.dot(ah),o;if(a>0){if(s)return null;o=1}else if(a<0)o=-1,a=-a;else return null;zi.subVectors(this.origin,t);let c=o*this.direction.dot(lo.crossVectors(zi,lo));if(c<0)return null;let l=o*this.direction.dot(rh.cross(zi));if(l<0||c+l>a)return null;let h=-o*zi.dot(ah);return h<0?null:this.at(h/a,r)}applyMatrix4(t){return this.origin.applyMatrix4(t),this.direction.transformDirection(t),this}equals(t){return t.origin.equals(this.origin)&&t.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},Pe=class i{constructor(t,e,n,s,r,a,o,c,l,h,u,f,d,g,x,m){i.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,n,s,r,a,o,c,l,h,u,f,d,g,x,m)}set(t,e,n,s,r,a,o,c,l,h,u,f,d,g,x,m){let p=this.elements;return p[0]=t,p[4]=e,p[8]=n,p[12]=s,p[1]=r,p[5]=a,p[9]=o,p[13]=c,p[2]=l,p[6]=h,p[10]=u,p[14]=f,p[3]=d,p[7]=g,p[11]=x,p[15]=m,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new i().fromArray(this.elements)}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],e[9]=n[9],e[10]=n[10],e[11]=n[11],e[12]=n[12],e[13]=n[13],e[14]=n[14],e[15]=n[15],this}copyPosition(t){let e=this.elements,n=t.elements;return e[12]=n[12],e[13]=n[13],e[14]=n[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,n){return t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this}makeBasis(t,e,n){return this.set(t.x,e.x,n.x,0,t.y,e.y,n.y,0,t.z,e.z,n.z,0,0,0,0,1),this}extractRotation(t){let e=this.elements,n=t.elements,s=1/Js.setFromMatrixColumn(t,0).length(),r=1/Js.setFromMatrixColumn(t,1).length(),a=1/Js.setFromMatrixColumn(t,2).length();return e[0]=n[0]*s,e[1]=n[1]*s,e[2]=n[2]*s,e[3]=0,e[4]=n[4]*r,e[5]=n[5]*r,e[6]=n[6]*r,e[7]=0,e[8]=n[8]*a,e[9]=n[9]*a,e[10]=n[10]*a,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,n=t.x,s=t.y,r=t.z,a=Math.cos(n),o=Math.sin(n),c=Math.cos(s),l=Math.sin(s),h=Math.cos(r),u=Math.sin(r);if(t.order==="XYZ"){let f=a*h,d=a*u,g=o*h,x=o*u;e[0]=c*h,e[4]=-c*u,e[8]=l,e[1]=d+g*l,e[5]=f-x*l,e[9]=-o*c,e[2]=x-f*l,e[6]=g+d*l,e[10]=a*c}else if(t.order==="YXZ"){let f=c*h,d=c*u,g=l*h,x=l*u;e[0]=f+x*o,e[4]=g*o-d,e[8]=a*l,e[1]=a*u,e[5]=a*h,e[9]=-o,e[2]=d*o-g,e[6]=x+f*o,e[10]=a*c}else if(t.order==="ZXY"){let f=c*h,d=c*u,g=l*h,x=l*u;e[0]=f-x*o,e[4]=-a*u,e[8]=g+d*o,e[1]=d+g*o,e[5]=a*h,e[9]=x-f*o,e[2]=-a*l,e[6]=o,e[10]=a*c}else if(t.order==="ZYX"){let f=a*h,d=a*u,g=o*h,x=o*u;e[0]=c*h,e[4]=g*l-d,e[8]=f*l+x,e[1]=c*u,e[5]=x*l+f,e[9]=d*l-g,e[2]=-l,e[6]=o*c,e[10]=a*c}else if(t.order==="YZX"){let f=a*c,d=a*l,g=o*c,x=o*l;e[0]=c*h,e[4]=x-f*u,e[8]=g*u+d,e[1]=u,e[5]=a*h,e[9]=-o*h,e[2]=-l*h,e[6]=d*u+g,e[10]=f-x*u}else if(t.order==="XZY"){let f=a*c,d=a*l,g=o*c,x=o*l;e[0]=c*h,e[4]=-u,e[8]=l*h,e[1]=f*u+x,e[5]=a*h,e[9]=d*u-g,e[2]=g*u-d,e[6]=o*h,e[10]=x*u+f}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose($m,t,Km)}lookAt(t,e,n){let s=this.elements;return fn.subVectors(t,e),fn.lengthSq()===0&&(fn.z=1),fn.normalize(),Fi.crossVectors(n,fn),Fi.lengthSq()===0&&(Math.abs(n.z)===1?fn.x+=1e-4:fn.z+=1e-4,fn.normalize(),Fi.crossVectors(n,fn)),Fi.normalize(),ho.crossVectors(fn,Fi),s[0]=Fi.x,s[4]=ho.x,s[8]=fn.x,s[1]=Fi.y,s[5]=ho.y,s[9]=fn.y,s[2]=Fi.z,s[6]=ho.z,s[10]=fn.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,s=e.elements,r=this.elements,a=n[0],o=n[4],c=n[8],l=n[12],h=n[1],u=n[5],f=n[9],d=n[13],g=n[2],x=n[6],m=n[10],p=n[14],_=n[3],y=n[7],v=n[11],w=n[15],S=s[0],A=s[4],R=s[8],b=s[12],M=s[1],C=s[5],L=s[9],D=s[13],U=s[2],F=s[6],z=s[10],W=s[14],N=s[3],X=s[7],it=s[11],vt=s[15];return r[0]=a*S+o*M+c*U+l*N,r[4]=a*A+o*C+c*F+l*X,r[8]=a*R+o*L+c*z+l*it,r[12]=a*b+o*D+c*W+l*vt,r[1]=h*S+u*M+f*U+d*N,r[5]=h*A+u*C+f*F+d*X,r[9]=h*R+u*L+f*z+d*it,r[13]=h*b+u*D+f*W+d*vt,r[2]=g*S+x*M+m*U+p*N,r[6]=g*A+x*C+m*F+p*X,r[10]=g*R+x*L+m*z+p*it,r[14]=g*b+x*D+m*W+p*vt,r[3]=_*S+y*M+v*U+w*N,r[7]=_*A+y*C+v*F+w*X,r[11]=_*R+y*L+v*z+w*it,r[15]=_*b+y*D+v*W+w*vt,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[4],s=t[8],r=t[12],a=t[1],o=t[5],c=t[9],l=t[13],h=t[2],u=t[6],f=t[10],d=t[14],g=t[3],x=t[7],m=t[11],p=t[15];return g*(+r*c*u-s*l*u-r*o*f+n*l*f+s*o*d-n*c*d)+x*(+e*c*d-e*l*f+r*a*f-s*a*d+s*l*h-r*c*h)+m*(+e*l*u-e*o*d-r*a*u+n*a*d+r*o*h-n*l*h)+p*(-s*o*h-e*c*u+e*o*f+s*a*u-n*a*f+n*c*h)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,n){let s=this.elements;return t.isVector3?(s[12]=t.x,s[13]=t.y,s[14]=t.z):(s[12]=t,s[13]=e,s[14]=n),this}invert(){let t=this.elements,e=t[0],n=t[1],s=t[2],r=t[3],a=t[4],o=t[5],c=t[6],l=t[7],h=t[8],u=t[9],f=t[10],d=t[11],g=t[12],x=t[13],m=t[14],p=t[15],_=u*m*l-x*f*l+x*c*d-o*m*d-u*c*p+o*f*p,y=g*f*l-h*m*l-g*c*d+a*m*d+h*c*p-a*f*p,v=h*x*l-g*u*l+g*o*d-a*x*d-h*o*p+a*u*p,w=g*u*c-h*x*c-g*o*f+a*x*f+h*o*m-a*u*m,S=e*_+n*y+s*v+r*w;if(S===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let A=1/S;return t[0]=_*A,t[1]=(x*f*r-u*m*r-x*s*d+n*m*d+u*s*p-n*f*p)*A,t[2]=(o*m*r-x*c*r+x*s*l-n*m*l-o*s*p+n*c*p)*A,t[3]=(u*c*r-o*f*r-u*s*l+n*f*l+o*s*d-n*c*d)*A,t[4]=y*A,t[5]=(h*m*r-g*f*r+g*s*d-e*m*d-h*s*p+e*f*p)*A,t[6]=(g*c*r-a*m*r-g*s*l+e*m*l+a*s*p-e*c*p)*A,t[7]=(a*f*r-h*c*r+h*s*l-e*f*l-a*s*d+e*c*d)*A,t[8]=v*A,t[9]=(g*u*r-h*x*r-g*n*d+e*x*d+h*n*p-e*u*p)*A,t[10]=(a*x*r-g*o*r+g*n*l-e*x*l-a*n*p+e*o*p)*A,t[11]=(h*o*r-a*u*r-h*n*l+e*u*l+a*n*d-e*o*d)*A,t[12]=w*A,t[13]=(h*x*s-g*u*s+g*n*f-e*x*f-h*n*m+e*u*m)*A,t[14]=(g*o*s-a*x*s-g*n*c+e*x*c+a*n*m-e*o*m)*A,t[15]=(a*u*s-h*o*s+h*n*c-e*u*c-a*n*f+e*o*f)*A,this}scale(t){let e=this.elements,n=t.x,s=t.y,r=t.z;return e[0]*=n,e[4]*=s,e[8]*=r,e[1]*=n,e[5]*=s,e[9]*=r,e[2]*=n,e[6]*=s,e[10]*=r,e[3]*=n,e[7]*=s,e[11]*=r,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],n=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],s=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,n,s))}makeTranslation(t,e,n){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,n,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),n=Math.sin(t);return this.set(1,0,0,0,0,e,-n,0,0,n,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,0,n,0,0,1,0,0,-n,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,0,n,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let n=Math.cos(e),s=Math.sin(e),r=1-n,a=t.x,o=t.y,c=t.z,l=r*a,h=r*o;return this.set(l*a+n,l*o-s*c,l*c+s*o,0,l*o+s*c,h*o+n,h*c-s*a,0,l*c-s*o,h*c+s*a,r*c*c+n,0,0,0,0,1),this}makeScale(t,e,n){return this.set(t,0,0,0,0,e,0,0,0,0,n,0,0,0,0,1),this}makeShear(t,e,n,s,r,a){return this.set(1,n,r,0,t,1,a,0,e,s,1,0,0,0,0,1),this}compose(t,e,n){let s=this.elements,r=e._x,a=e._y,o=e._z,c=e._w,l=r+r,h=a+a,u=o+o,f=r*l,d=r*h,g=r*u,x=a*h,m=a*u,p=o*u,_=c*l,y=c*h,v=c*u,w=n.x,S=n.y,A=n.z;return s[0]=(1-(x+p))*w,s[1]=(d+v)*w,s[2]=(g-y)*w,s[3]=0,s[4]=(d-v)*S,s[5]=(1-(f+p))*S,s[6]=(m+_)*S,s[7]=0,s[8]=(g+y)*A,s[9]=(m-_)*A,s[10]=(1-(f+x))*A,s[11]=0,s[12]=t.x,s[13]=t.y,s[14]=t.z,s[15]=1,this}decompose(t,e,n){let s=this.elements,r=Js.set(s[0],s[1],s[2]).length(),a=Js.set(s[4],s[5],s[6]).length(),o=Js.set(s[8],s[9],s[10]).length();this.determinant()<0&&(r=-r),t.x=s[12],t.y=s[13],t.z=s[14],Fn.copy(this);let l=1/r,h=1/a,u=1/o;return Fn.elements[0]*=l,Fn.elements[1]*=l,Fn.elements[2]*=l,Fn.elements[4]*=h,Fn.elements[5]*=h,Fn.elements[6]*=h,Fn.elements[8]*=u,Fn.elements[9]*=u,Fn.elements[10]*=u,e.setFromRotationMatrix(Fn),n.x=r,n.y=a,n.z=o,this}makePerspective(t,e,n,s,r,a,o=Nn,c=!1){let l=this.elements,h=2*r/(e-t),u=2*r/(n-s),f=(e+t)/(e-t),d=(n+s)/(n-s),g,x;if(c)g=r/(a-r),x=a*r/(a-r);else if(o===Nn)g=-(a+r)/(a-r),x=-2*a*r/(a-r);else if(o===Yr)g=-a/(a-r),x=-a*r/(a-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+o);return l[0]=h,l[4]=0,l[8]=f,l[12]=0,l[1]=0,l[5]=u,l[9]=d,l[13]=0,l[2]=0,l[6]=0,l[10]=g,l[14]=x,l[3]=0,l[7]=0,l[11]=-1,l[15]=0,this}makeOrthographic(t,e,n,s,r,a,o=Nn,c=!1){let l=this.elements,h=2/(e-t),u=2/(n-s),f=-(e+t)/(e-t),d=-(n+s)/(n-s),g,x;if(c)g=1/(a-r),x=a/(a-r);else if(o===Nn)g=-2/(a-r),x=-(a+r)/(a-r);else if(o===Yr)g=-1/(a-r),x=-r/(a-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+o);return l[0]=h,l[4]=0,l[8]=0,l[12]=f,l[1]=0,l[5]=u,l[9]=0,l[13]=d,l[2]=0,l[6]=0,l[10]=g,l[14]=x,l[3]=0,l[7]=0,l[11]=0,l[15]=1,this}equals(t){let e=this.elements,n=t.elements;for(let s=0;s<16;s++)if(e[s]!==n[s])return!1;return!0}fromArray(t,e=0){for(let n=0;n<16;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t[e+9]=n[9],t[e+10]=n[10],t[e+11]=n[11],t[e+12]=n[12],t[e+13]=n[13],t[e+14]=n[14],t[e+15]=n[15],t}},Js=new V,Fn=new Pe,$m=new V(0,0,0),Km=new V(1,1,1),Fi=new V,ho=new V,fn=new V,id=new Pe,sd=new Bn,Cn=class i{constructor(t=0,e=0,n=0,s=i.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=n,this._order=s}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,n,s=this._order){return this._x=t,this._y=e,this._z=n,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,n=!0){let s=t.elements,r=s[0],a=s[4],o=s[8],c=s[1],l=s[5],h=s[9],u=s[2],f=s[6],d=s[10];switch(e){case"XYZ":this._y=Math.asin(ne(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-h,d),this._z=Math.atan2(-a,r)):(this._x=Math.atan2(f,l),this._z=0);break;case"YXZ":this._x=Math.asin(-ne(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(o,d),this._z=Math.atan2(c,l)):(this._y=Math.atan2(-u,r),this._z=0);break;case"ZXY":this._x=Math.asin(ne(f,-1,1)),Math.abs(f)<.9999999?(this._y=Math.atan2(-u,d),this._z=Math.atan2(-a,l)):(this._y=0,this._z=Math.atan2(c,r));break;case"ZYX":this._y=Math.asin(-ne(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(f,d),this._z=Math.atan2(c,r)):(this._x=0,this._z=Math.atan2(-a,l));break;case"YZX":this._z=Math.asin(ne(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(-h,l),this._y=Math.atan2(-u,r)):(this._x=0,this._y=Math.atan2(o,d));break;case"XZY":this._z=Math.asin(-ne(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(f,l),this._y=Math.atan2(o,r)):(this._x=Math.atan2(-h,d),this._y=0);break;default:console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,n===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,n){return id.makeRotationFromQuaternion(t),this.setFromRotationMatrix(id,e,n)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return sd.setFromEuler(this),this.setFromQuaternion(sd,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};Cn.DEFAULT_ORDER="XYZ";var $r=class{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}},jm=0,rd=new V,$s=new Bn,ui=new Pe,uo=new V,Hr=new V,Qm=new V,t1=new Bn,ad=new V(1,0,0),od=new V(0,1,0),cd=new V(0,0,1),ld={type:"added"},e1={type:"removed"},Ks={type:"childadded",child:null},oh={type:"childremoved",child:null},Rn=class i extends xi{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:jm++}),this.uuid=Vi(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=i.DEFAULT_UP.clone();let t=new V,e=new Cn,n=new Bn,s=new V(1,1,1);function r(){n.setFromEuler(e,!1)}function a(){e.setFromQuaternion(n,void 0,!1)}e._onChange(r),n._onChange(a),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new Pe},normalMatrix:{value:new Jt}}),this.matrix=new Pe,this.matrixWorld=new Pe,this.matrixAutoUpdate=i.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=i.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new $r,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.userData={}}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return $s.setFromAxisAngle(t,e),this.quaternion.multiply($s),this}rotateOnWorldAxis(t,e){return $s.setFromAxisAngle(t,e),this.quaternion.premultiply($s),this}rotateX(t){return this.rotateOnAxis(ad,t)}rotateY(t){return this.rotateOnAxis(od,t)}rotateZ(t){return this.rotateOnAxis(cd,t)}translateOnAxis(t,e){return rd.copy(t).applyQuaternion(this.quaternion),this.position.add(rd.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(ad,t)}translateY(t){return this.translateOnAxis(od,t)}translateZ(t){return this.translateOnAxis(cd,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(ui.copy(this.matrixWorld).invert())}lookAt(t,e,n){t.isVector3?uo.copy(t):uo.set(t,e,n);let s=this.parent;this.updateWorldMatrix(!0,!1),Hr.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?ui.lookAt(Hr,uo,this.up):ui.lookAt(uo,Hr,this.up),this.quaternion.setFromRotationMatrix(ui),s&&(ui.extractRotation(s.matrixWorld),$s.setFromRotationMatrix(ui),this.quaternion.premultiply($s.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(console.error("THREE.Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(ld),Ks.child=t,this.dispatchEvent(Ks),Ks.child=null):console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(e1),oh.child=t,this.dispatchEvent(oh),oh.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),ui.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),ui.multiply(t.parent.matrixWorld)),t.applyMatrix4(ui),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(ld),Ks.child=t,this.dispatchEvent(Ks),Ks.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let n=0,s=this.children.length;n<s;n++){let a=this.children[n].getObjectByProperty(t,e);if(a!==void 0)return a}}getObjectsByProperty(t,e,n=[]){this[t]===e&&n.push(this);let s=this.children;for(let r=0,a=s.length;r<a;r++)s[r].getObjectsByProperty(t,e,n);return n}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Hr,t,Qm),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Hr,t1,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}traverse(t){t(this);let e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].traverseVisible(t)}traverseAncestors(t){let e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale),this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].updateMatrixWorld(t)}updateWorldMatrix(t,e){let n=this.parent;if(t===!0&&n!==null&&n.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),e===!0){let s=this.children;for(let r=0,a=s.length;r<a;r++)s[r].updateWorldMatrix(!1,!0)}}toJSON(t){let e=t===void 0||typeof t=="string",n={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let s={};s.uuid=this.uuid,s.type=this.type,this.name!==""&&(s.name=this.name),this.castShadow===!0&&(s.castShadow=!0),this.receiveShadow===!0&&(s.receiveShadow=!0),this.visible===!1&&(s.visible=!1),this.frustumCulled===!1&&(s.frustumCulled=!1),this.renderOrder!==0&&(s.renderOrder=this.renderOrder),Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.matrixAutoUpdate===!1&&(s.matrixAutoUpdate=!1),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.geometryInfo=this._geometryInfo.map(o=>({...o,boundingBox:o.boundingBox?o.boundingBox.toJSON():void 0,boundingSphere:o.boundingSphere?o.boundingSphere.toJSON():void 0})),s.instanceInfo=this._instanceInfo.map(o=>({...o})),s.availableInstanceIds=this._availableInstanceIds.slice(),s.availableGeometryIds=this._availableGeometryIds.slice(),s.nextIndexStart=this._nextIndexStart,s.nextVertexStart=this._nextVertexStart,s.geometryCount=this._geometryCount,s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.matricesTexture=this._matricesTexture.toJSON(t),s.indirectTexture=this._indirectTexture.toJSON(t),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(s.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(s.boundingBox=this.boundingBox.toJSON()));function r(o,c){return o[c.uuid]===void 0&&(o[c.uuid]=c.toJSON(t)),c.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(t.geometries,this.geometry);let o=this.geometry.parameters;if(o!==void 0&&o.shapes!==void 0){let c=o.shapes;if(Array.isArray(c))for(let l=0,h=c.length;l<h;l++){let u=c[l];r(t.shapes,u)}else r(t.shapes,c)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(t.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let o=[];for(let c=0,l=this.material.length;c<l;c++)o.push(r(t.materials,this.material[c]));s.material=o}else s.material=r(t.materials,this.material);if(this.children.length>0){s.children=[];for(let o=0;o<this.children.length;o++)s.children.push(this.children[o].toJSON(t).object)}if(this.animations.length>0){s.animations=[];for(let o=0;o<this.animations.length;o++){let c=this.animations[o];s.animations.push(r(t.animations,c))}}if(e){let o=a(t.geometries),c=a(t.materials),l=a(t.textures),h=a(t.images),u=a(t.shapes),f=a(t.skeletons),d=a(t.animations),g=a(t.nodes);o.length>0&&(n.geometries=o),c.length>0&&(n.materials=c),l.length>0&&(n.textures=l),h.length>0&&(n.images=h),u.length>0&&(n.shapes=u),f.length>0&&(n.skeletons=f),d.length>0&&(n.animations=d),g.length>0&&(n.nodes=g)}return n.object=s,n;function a(o){let c=[];for(let l in o){let h=o[l];delete h.metadata,c.push(h)}return c}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let n=0;n<t.children.length;n++){let s=t.children[n];this.add(s.clone())}return this}};Rn.DEFAULT_UP=new V(0,1,0);Rn.DEFAULT_MATRIX_AUTO_UPDATE=!0;Rn.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var kn=new V,fi=new V,ch=new V,di=new V,js=new V,Qs=new V,hd=new V,lh=new V,hh=new V,uh=new V,fh=new ie,dh=new ie,ph=new ie,Oi=class i{constructor(t=new V,e=new V,n=new V){this.a=t,this.b=e,this.c=n}static getNormal(t,e,n,s){s.subVectors(n,e),kn.subVectors(t,e),s.cross(kn);let r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(t,e,n,s,r){kn.subVectors(s,e),fi.subVectors(n,e),ch.subVectors(t,e);let a=kn.dot(kn),o=kn.dot(fi),c=kn.dot(ch),l=fi.dot(fi),h=fi.dot(ch),u=a*l-o*o;if(u===0)return r.set(0,0,0),null;let f=1/u,d=(l*c-o*h)*f,g=(a*h-o*c)*f;return r.set(1-d-g,g,d)}static containsPoint(t,e,n,s){return this.getBarycoord(t,e,n,s,di)===null?!1:di.x>=0&&di.y>=0&&di.x+di.y<=1}static getInterpolation(t,e,n,s,r,a,o,c){return this.getBarycoord(t,e,n,s,di)===null?(c.x=0,c.y=0,"z"in c&&(c.z=0),"w"in c&&(c.w=0),null):(c.setScalar(0),c.addScaledVector(r,di.x),c.addScaledVector(a,di.y),c.addScaledVector(o,di.z),c)}static getInterpolatedAttribute(t,e,n,s,r,a){return fh.setScalar(0),dh.setScalar(0),ph.setScalar(0),fh.fromBufferAttribute(t,e),dh.fromBufferAttribute(t,n),ph.fromBufferAttribute(t,s),a.setScalar(0),a.addScaledVector(fh,r.x),a.addScaledVector(dh,r.y),a.addScaledVector(ph,r.z),a}static isFrontFacing(t,e,n,s){return kn.subVectors(n,e),fi.subVectors(t,e),kn.cross(fi).dot(s)<0}set(t,e,n){return this.a.copy(t),this.b.copy(e),this.c.copy(n),this}setFromPointsAndIndices(t,e,n,s){return this.a.copy(t[e]),this.b.copy(t[n]),this.c.copy(t[s]),this}setFromAttributeAndIndices(t,e,n,s){return this.a.fromBufferAttribute(t,e),this.b.fromBufferAttribute(t,n),this.c.fromBufferAttribute(t,s),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return kn.subVectors(this.c,this.b),fi.subVectors(this.a,this.b),kn.cross(fi).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return i.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,e){return i.getBarycoord(t,this.a,this.b,this.c,e)}getInterpolation(t,e,n,s,r){return i.getInterpolation(t,this.a,this.b,this.c,e,n,s,r)}containsPoint(t){return i.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return i.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,e){let n=this.a,s=this.b,r=this.c,a,o;js.subVectors(s,n),Qs.subVectors(r,n),lh.subVectors(t,n);let c=js.dot(lh),l=Qs.dot(lh);if(c<=0&&l<=0)return e.copy(n);hh.subVectors(t,s);let h=js.dot(hh),u=Qs.dot(hh);if(h>=0&&u<=h)return e.copy(s);let f=c*u-h*l;if(f<=0&&c>=0&&h<=0)return a=c/(c-h),e.copy(n).addScaledVector(js,a);uh.subVectors(t,r);let d=js.dot(uh),g=Qs.dot(uh);if(g>=0&&d<=g)return e.copy(r);let x=d*l-c*g;if(x<=0&&l>=0&&g<=0)return o=l/(l-g),e.copy(n).addScaledVector(Qs,o);let m=h*g-d*u;if(m<=0&&u-h>=0&&d-g>=0)return hd.subVectors(r,s),o=(u-h)/(u-h+(d-g)),e.copy(s).addScaledVector(hd,o);let p=1/(m+x+f);return a=x*p,o=f*p,e.copy(n).addScaledVector(js,a).addScaledVector(Qs,o)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}},ap={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},ki={h:0,s:0,l:0},fo={h:0,s:0,l:0};function mh(i,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?i+(t-i)*6*e:e<1/2?t:e<2/3?i+(t-i)*6*(2/3-e):i}var Qt=class{constructor(t,e,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,n)}set(t,e,n){if(e===void 0&&n===void 0){let s=t;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(t,e,n);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=pn){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,se.colorSpaceToWorking(this,e),this}setRGB(t,e,n,s=se.workingColorSpace){return this.r=t,this.g=e,this.b=n,se.colorSpaceToWorking(this,s),this}setHSL(t,e,n,s=se.workingColorSpace){if(t=Xm(t,1),e=ne(e,0,1),n=ne(n,0,1),e===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+e):n+e-n*e,a=2*n-r;this.r=mh(a,r,t+1/3),this.g=mh(a,r,t),this.b=mh(a,r,t-1/3)}return se.colorSpaceToWorking(this,s),this}setStyle(t,e=pn){function n(r){r!==void 0&&parseFloat(r)<1&&console.warn("THREE.Color: Alpha component of "+t+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(t)){let r,a=s[1],o=s[2];switch(a){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,e);if(r=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return n(r[4]),this.setRGB(Math.min(100,parseInt(r[1],10))/100,Math.min(100,parseInt(r[2],10))/100,Math.min(100,parseInt(r[3],10))/100,e);break;case"hsl":case"hsla":if(r=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,e);break;default:console.warn("THREE.Color: Unknown color model "+t)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(t)){let r=s[1],a=r.length;if(a===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,e);if(a===6)return this.setHex(parseInt(r,16),e);console.warn("THREE.Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=pn){let n=ap[t.toLowerCase()];return n!==void 0?this.setHex(n,e):console.warn("THREE.Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=mi(t.r),this.g=mi(t.g),this.b=mi(t.b),this}copyLinearToSRGB(t){return this.r=ir(t.r),this.g=ir(t.g),this.b=ir(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=pn){return se.workingToColorSpace(He.copy(this),t),Math.round(ne(He.r*255,0,255))*65536+Math.round(ne(He.g*255,0,255))*256+Math.round(ne(He.b*255,0,255))}getHexString(t=pn){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=se.workingColorSpace){se.workingToColorSpace(He.copy(this),e);let n=He.r,s=He.g,r=He.b,a=Math.max(n,s,r),o=Math.min(n,s,r),c,l,h=(o+a)/2;if(o===a)c=0,l=0;else{let u=a-o;switch(l=h<=.5?u/(a+o):u/(2-a-o),a){case n:c=(s-r)/u+(s<r?6:0);break;case s:c=(r-n)/u+2;break;case r:c=(n-s)/u+4;break}c/=6}return t.h=c,t.s=l,t.l=h,t}getRGB(t,e=se.workingColorSpace){return se.workingToColorSpace(He.copy(this),e),t.r=He.r,t.g=He.g,t.b=He.b,t}getStyle(t=pn){se.workingToColorSpace(He.copy(this),t);let e=He.r,n=He.g,s=He.b;return t!==pn?`color(${t} ${e.toFixed(3)} ${n.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(n*255)},${Math.round(s*255)})`}offsetHSL(t,e,n){return this.getHSL(ki),this.setHSL(ki.h+t,ki.s+e,ki.l+n)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,n){return this.r=t.r+(e.r-t.r)*n,this.g=t.g+(e.g-t.g)*n,this.b=t.b+(e.b-t.b)*n,this}lerpHSL(t,e){this.getHSL(ki),t.getHSL(fo);let n=Kl(ki.h,fo.h,e),s=Kl(ki.s,fo.s,e),r=Kl(ki.l,fo.l,e);return this.setHSL(n,s,r),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){let e=this.r,n=this.g,s=this.b,r=t.elements;return this.r=r[0]*e+r[3]*n+r[6]*s,this.g=r[1]*e+r[4]*n+r[7]*s,this.b=r[2]*e+r[5]*n+r[8]*s,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},He=new Qt;Qt.NAMES=ap;var n1=0,ds=class extends xi{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:n1++}),this.uuid=Vi(),this.name="",this.type="Material",this.blending=hs,this.side=gi,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=To,this.blendDst=Ao,this.blendEquation=Hi,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new Qt(0,0,0),this.blendAlpha=0,this.depthFunc=us,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=bh,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=ls,this.stencilZFail=ls,this.stencilZPass=ls,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(let e in t){let n=t[e];if(n===void 0){console.warn(`THREE.Material: parameter '${e}' has value of undefined.`);continue}let s=this[e];if(s===void 0){console.warn(`THREE.Material: '${e}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(n):s&&s.isVector3&&n&&n.isVector3?s.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";e&&(t={textures:{},images:{}});let n={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,this.name!==""&&(n.name=this.name),this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(t).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(t).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(n.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(t).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(t).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(t).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(t).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(t).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.shadowSide!==null&&(n.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),this.blending!==hs&&(n.blending=this.blending),this.side!==gi&&(n.side=this.side),this.vertexColors===!0&&(n.vertexColors=!0),this.opacity<1&&(n.opacity=this.opacity),this.transparent===!0&&(n.transparent=!0),this.blendSrc!==To&&(n.blendSrc=this.blendSrc),this.blendDst!==Ao&&(n.blendDst=this.blendDst),this.blendEquation!==Hi&&(n.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(n.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(n.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(n.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(n.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(n.blendAlpha=this.blendAlpha),this.depthFunc!==us&&(n.depthFunc=this.depthFunc),this.depthTest===!1&&(n.depthTest=this.depthTest),this.depthWrite===!1&&(n.depthWrite=this.depthWrite),this.colorWrite===!1&&(n.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(n.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==bh&&(n.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(n.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(n.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==ls&&(n.stencilFail=this.stencilFail),this.stencilZFail!==ls&&(n.stencilZFail=this.stencilZFail),this.stencilZPass!==ls&&(n.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(n.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(n.rotation=this.rotation),this.polygonOffset===!0&&(n.polygonOffset=!0),this.polygonOffsetFactor!==0&&(n.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(n.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(n.linewidth=this.linewidth),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.dithering===!0&&(n.dithering=!0),this.alphaTest>0&&(n.alphaTest=this.alphaTest),this.alphaHash===!0&&(n.alphaHash=!0),this.alphaToCoverage===!0&&(n.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(n.premultipliedAlpha=!0),this.forceSinglePass===!0&&(n.forceSinglePass=!0),this.wireframe===!0&&(n.wireframe=!0),this.wireframeLinewidth>1&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(n.flatShading=!0),this.visible===!1&&(n.visible=!1),this.toneMapped===!1&&(n.toneMapped=!1),this.fog===!1&&(n.fog=!1),Object.keys(this.userData).length>0&&(n.userData=this.userData);function s(r){let a=[];for(let o in r){let c=r[o];delete c.metadata,a.push(c)}return a}if(e){let r=s(t.textures),a=s(t.images);r.length>0&&(n.textures=r),a.length>0&&(n.images=a)}return n}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;let e=t.clippingPlanes,n=null;if(e!==null){let s=e.length;n=new Array(s);for(let r=0;r!==s;++r)n[r]=e[r].clone()}return this.clippingPlanes=n,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}},Kr=class extends ds{constructor(t){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new Qt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Cn,this.combine=Rh,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.fog=t.fog,this}},pi=i1();function i1(){let i=new ArrayBuffer(4),t=new Float32Array(i),e=new Uint32Array(i),n=new Uint32Array(512),s=new Uint32Array(512);for(let c=0;c<256;++c){let l=c-127;l<-27?(n[c]=0,n[c|256]=32768,s[c]=24,s[c|256]=24):l<-14?(n[c]=1024>>-l-14,n[c|256]=1024>>-l-14|32768,s[c]=-l-1,s[c|256]=-l-1):l<=15?(n[c]=l+15<<10,n[c|256]=l+15<<10|32768,s[c]=13,s[c|256]=13):l<128?(n[c]=31744,n[c|256]=64512,s[c]=24,s[c|256]=24):(n[c]=31744,n[c|256]=64512,s[c]=13,s[c|256]=13)}let r=new Uint32Array(2048),a=new Uint32Array(64),o=new Uint32Array(64);for(let c=1;c<1024;++c){let l=c<<13,h=0;for(;(l&8388608)===0;)l<<=1,h-=8388608;l&=-8388609,h+=947912704,r[c]=l|h}for(let c=1024;c<2048;++c)r[c]=939524096+(c-1024<<13);for(let c=1;c<31;++c)a[c]=c<<23;a[31]=1199570944,a[32]=2147483648;for(let c=33;c<63;++c)a[c]=2147483648+(c-32<<23);a[63]=3347054592;for(let c=1;c<64;++c)c!==32&&(o[c]=1024);return{floatView:t,uint32View:e,baseTable:n,shiftTable:s,mantissaTable:r,exponentTable:a,offsetTable:o}}function nn(i){Math.abs(i)>65504&&console.warn("THREE.DataUtils.toHalfFloat(): Value out of range."),i=ne(i,-65504,65504),pi.floatView[0]=i;let t=pi.uint32View[0],e=t>>23&511;return pi.baseTable[e]+((t&8388607)>>pi.shiftTable[e])}function Wr(i){let t=i>>10;return pi.uint32View[0]=pi.mantissaTable[pi.offsetTable[t]+(i&1023)]+pi.exponentTable[t],pi.floatView[0]}var jr=class{static toHalfFloat(t){return nn(t)}static fromHalfFloat(t){return Wr(t)}},Ce=new V,po=new jt,s1=0,Te=class{constructor(t,e,n=!1){if(Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:s1++}),this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=n,this.usage=Ro,this.updateRanges=[],this.gpuType=ni,this.version=0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this}copyAt(t,e,n){t*=this.itemSize,n*=e.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[t+s]=e.array[n+s];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,n=this.count;e<n;e++)po.fromBufferAttribute(this,e),po.applyMatrix3(t),this.setXY(e,po.x,po.y);else if(this.itemSize===3)for(let e=0,n=this.count;e<n;e++)Ce.fromBufferAttribute(this,e),Ce.applyMatrix3(t),this.setXYZ(e,Ce.x,Ce.y,Ce.z);return this}applyMatrix4(t){for(let e=0,n=this.count;e<n;e++)Ce.fromBufferAttribute(this,e),Ce.applyMatrix4(t),this.setXYZ(e,Ce.x,Ce.y,Ce.z);return this}applyNormalMatrix(t){for(let e=0,n=this.count;e<n;e++)Ce.fromBufferAttribute(this,e),Ce.applyNormalMatrix(t),this.setXYZ(e,Ce.x,Ce.y,Ce.z);return this}transformDirection(t){for(let e=0,n=this.count;e<n;e++)Ce.fromBufferAttribute(this,e),Ce.transformDirection(t),this.setXYZ(e,Ce.x,Ce.y,Ce.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let n=this.array[t*this.itemSize+e];return this.normalized&&(n=sn(n,this.array)),n}setComponent(t,e,n){return this.normalized&&(n=$t(n,this.array)),this.array[t*this.itemSize+e]=n,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=sn(e,this.array)),e}setX(t,e){return this.normalized&&(e=$t(e,this.array)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=sn(e,this.array)),e}setY(t,e){return this.normalized&&(e=$t(e,this.array)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=sn(e,this.array)),e}setZ(t,e){return this.normalized&&(e=$t(e,this.array)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=sn(e,this.array)),e}setW(t,e){return this.normalized&&(e=$t(e,this.array)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,n){return t*=this.itemSize,this.normalized&&(e=$t(e,this.array),n=$t(n,this.array)),this.array[t+0]=e,this.array[t+1]=n,this}setXYZ(t,e,n,s){return t*=this.itemSize,this.normalized&&(e=$t(e,this.array),n=$t(n,this.array),s=$t(s,this.array)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=s,this}setXYZW(t,e,n,s,r){return t*=this.itemSize,this.normalized&&(e=$t(e,this.array),n=$t(n,this.array),s=$t(s,this.array),r=$t(r,this.array)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=s,this.array[t+3]=r,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(t.name=this.name),this.usage!==Ro&&(t.usage=this.usage),t}};var Qr=class extends Te{constructor(t,e,n){super(new Uint16Array(t),e,n)}};var ta=class extends Te{constructor(t,e,n){super(new Uint32Array(t),e,n)}},ea=class extends Te{constructor(t,e,n){super(new Uint16Array(t),e,n),this.isFloat16BufferAttribute=!0}getX(t){let e=Wr(this.array[t*this.itemSize]);return this.normalized&&(e=sn(e,this.array)),e}setX(t,e){return this.normalized&&(e=$t(e,this.array)),this.array[t*this.itemSize]=nn(e),this}getY(t){let e=Wr(this.array[t*this.itemSize+1]);return this.normalized&&(e=sn(e,this.array)),e}setY(t,e){return this.normalized&&(e=$t(e,this.array)),this.array[t*this.itemSize+1]=nn(e),this}getZ(t){let e=Wr(this.array[t*this.itemSize+2]);return this.normalized&&(e=sn(e,this.array)),e}setZ(t,e){return this.normalized&&(e=$t(e,this.array)),this.array[t*this.itemSize+2]=nn(e),this}getW(t){let e=Wr(this.array[t*this.itemSize+3]);return this.normalized&&(e=sn(e,this.array)),e}setW(t,e){return this.normalized&&(e=$t(e,this.array)),this.array[t*this.itemSize+3]=nn(e),this}setXY(t,e,n){return t*=this.itemSize,this.normalized&&(e=$t(e,this.array),n=$t(n,this.array)),this.array[t+0]=nn(e),this.array[t+1]=nn(n),this}setXYZ(t,e,n,s){return t*=this.itemSize,this.normalized&&(e=$t(e,this.array),n=$t(n,this.array),s=$t(s,this.array)),this.array[t+0]=nn(e),this.array[t+1]=nn(n),this.array[t+2]=nn(s),this}setXYZW(t,e,n,s,r){return t*=this.itemSize,this.normalized&&(e=$t(e,this.array),n=$t(n,this.array),s=$t(s,this.array),r=$t(r,this.array)),this.array[t+0]=nn(e),this.array[t+1]=nn(n),this.array[t+2]=nn(s),this.array[t+3]=nn(r),this}},ae=class extends Te{constructor(t,e,n){super(new Float32Array(t),e,n)}},r1=0,An=new Pe,gh=new Rn,tr=new V,dn=new Gi,Gr=new Gi,ke=new V,Ee=class i extends xi{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:r1++}),this.uuid=Vi(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={}}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(Hh(t)?ta:Qr)(t,1):this.index=t,this}setIndirect(t){return this.indirect=t,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,n=0){this.groups.push({start:t,count:e,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){let e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let r=new Jt().getNormalMatrix(t);n.applyNormalMatrix(r),n.needsUpdate=!0}let s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(t),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}applyQuaternion(t){return An.makeRotationFromQuaternion(t),this.applyMatrix4(An),this}rotateX(t){return An.makeRotationX(t),this.applyMatrix4(An),this}rotateY(t){return An.makeRotationY(t),this.applyMatrix4(An),this}rotateZ(t){return An.makeRotationZ(t),this.applyMatrix4(An),this}translate(t,e,n){return An.makeTranslation(t,e,n),this.applyMatrix4(An),this}scale(t,e,n){return An.makeScale(t,e,n),this.applyMatrix4(An),this}lookAt(t){return gh.lookAt(t),gh.updateMatrix(),this.applyMatrix4(gh.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(tr).negate(),this.translate(tr.x,tr.y,tr.z),this}setFromPoints(t){let e=this.getAttribute("position");if(e===void 0){let n=[];for(let s=0,r=t.length;s<r;s++){let a=t[s];n.push(a.x,a.y,a.z||0)}this.setAttribute("position",new ae(n,3))}else{let n=Math.min(t.length,e.count);for(let s=0;s<n;s++){let r=t[s];e.setXYZ(s,r.x,r.y,r.z||0)}t.length>e.count&&console.warn("THREE.BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Gi);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new V(-1/0,-1/0,-1/0),new V(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let n=0,s=e.length;n<s;n++){let r=e[n];dn.setFromBufferAttribute(r),this.morphTargetsRelative?(ke.addVectors(this.boundingBox.min,dn.min),this.boundingBox.expandByPoint(ke),ke.addVectors(this.boundingBox.max,dn.max),this.boundingBox.expandByPoint(ke)):(this.boundingBox.expandByPoint(dn.min),this.boundingBox.expandByPoint(dn.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new En);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new V,1/0);return}if(t){let n=this.boundingSphere.center;if(dn.setFromBufferAttribute(t),e)for(let r=0,a=e.length;r<a;r++){let o=e[r];Gr.setFromBufferAttribute(o),this.morphTargetsRelative?(ke.addVectors(dn.min,Gr.min),dn.expandByPoint(ke),ke.addVectors(dn.max,Gr.max),dn.expandByPoint(ke)):(dn.expandByPoint(Gr.min),dn.expandByPoint(Gr.max))}dn.getCenter(n);let s=0;for(let r=0,a=t.count;r<a;r++)ke.fromBufferAttribute(t,r),s=Math.max(s,n.distanceToSquared(ke));if(e)for(let r=0,a=e.length;r<a;r++){let o=e[r],c=this.morphTargetsRelative;for(let l=0,h=o.count;l<h;l++)ke.fromBufferAttribute(o,l),c&&(tr.fromBufferAttribute(t,l),ke.add(tr)),s=Math.max(s,n.distanceToSquared(ke))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let n=e.position,s=e.normal,r=e.uv;this.hasAttribute("tangent")===!1&&this.setAttribute("tangent",new Te(new Float32Array(4*n.count),4));let a=this.getAttribute("tangent"),o=[],c=[];for(let R=0;R<n.count;R++)o[R]=new V,c[R]=new V;let l=new V,h=new V,u=new V,f=new jt,d=new jt,g=new jt,x=new V,m=new V;function p(R,b,M){l.fromBufferAttribute(n,R),h.fromBufferAttribute(n,b),u.fromBufferAttribute(n,M),f.fromBufferAttribute(r,R),d.fromBufferAttribute(r,b),g.fromBufferAttribute(r,M),h.sub(l),u.sub(l),d.sub(f),g.sub(f);let C=1/(d.x*g.y-g.x*d.y);isFinite(C)&&(x.copy(h).multiplyScalar(g.y).addScaledVector(u,-d.y).multiplyScalar(C),m.copy(u).multiplyScalar(d.x).addScaledVector(h,-g.x).multiplyScalar(C),o[R].add(x),o[b].add(x),o[M].add(x),c[R].add(m),c[b].add(m),c[M].add(m))}let _=this.groups;_.length===0&&(_=[{start:0,count:t.count}]);for(let R=0,b=_.length;R<b;++R){let M=_[R],C=M.start,L=M.count;for(let D=C,U=C+L;D<U;D+=3)p(t.getX(D+0),t.getX(D+1),t.getX(D+2))}let y=new V,v=new V,w=new V,S=new V;function A(R){w.fromBufferAttribute(s,R),S.copy(w);let b=o[R];y.copy(b),y.sub(w.multiplyScalar(w.dot(b))).normalize(),v.crossVectors(S,b);let C=v.dot(c[R])<0?-1:1;a.setXYZW(R,y.x,y.y,y.z,C)}for(let R=0,b=_.length;R<b;++R){let M=_[R],C=M.start,L=M.count;for(let D=C,U=C+L;D<U;D+=3)A(t.getX(D+0)),A(t.getX(D+1)),A(t.getX(D+2))}}computeVertexNormals(){let t=this.index,e=this.getAttribute("position");if(e!==void 0){let n=this.getAttribute("normal");if(n===void 0)n=new Te(new Float32Array(e.count*3),3),this.setAttribute("normal",n);else for(let f=0,d=n.count;f<d;f++)n.setXYZ(f,0,0,0);let s=new V,r=new V,a=new V,o=new V,c=new V,l=new V,h=new V,u=new V;if(t)for(let f=0,d=t.count;f<d;f+=3){let g=t.getX(f+0),x=t.getX(f+1),m=t.getX(f+2);s.fromBufferAttribute(e,g),r.fromBufferAttribute(e,x),a.fromBufferAttribute(e,m),h.subVectors(a,r),u.subVectors(s,r),h.cross(u),o.fromBufferAttribute(n,g),c.fromBufferAttribute(n,x),l.fromBufferAttribute(n,m),o.add(h),c.add(h),l.add(h),n.setXYZ(g,o.x,o.y,o.z),n.setXYZ(x,c.x,c.y,c.z),n.setXYZ(m,l.x,l.y,l.z)}else for(let f=0,d=e.count;f<d;f+=3)s.fromBufferAttribute(e,f+0),r.fromBufferAttribute(e,f+1),a.fromBufferAttribute(e,f+2),h.subVectors(a,r),u.subVectors(s,r),h.cross(u),n.setXYZ(f+0,h.x,h.y,h.z),n.setXYZ(f+1,h.x,h.y,h.z),n.setXYZ(f+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let t=this.attributes.normal;for(let e=0,n=t.count;e<n;e++)ke.fromBufferAttribute(t,e),ke.normalize(),t.setXYZ(e,ke.x,ke.y,ke.z)}toNonIndexed(){function t(o,c){let l=o.array,h=o.itemSize,u=o.normalized,f=new l.constructor(c.length*h),d=0,g=0;for(let x=0,m=c.length;x<m;x++){o.isInterleavedBufferAttribute?d=c[x]*o.data.stride+o.offset:d=c[x]*h;for(let p=0;p<h;p++)f[g++]=l[d++]}return new Te(f,h,u)}if(this.index===null)return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let e=new i,n=this.index.array,s=this.attributes;for(let o in s){let c=s[o],l=t(c,n);e.setAttribute(o,l)}let r=this.morphAttributes;for(let o in r){let c=[],l=r[o];for(let h=0,u=l.length;h<u;h++){let f=l[h],d=t(f,n);c.push(d)}e.morphAttributes[o]=c}e.morphTargetsRelative=this.morphTargetsRelative;let a=this.groups;for(let o=0,c=a.length;o<c;o++){let l=a[o];e.addGroup(l.start,l.count,l.materialIndex)}return e}toJSON(){let t={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.type,this.name!==""&&(t.name=this.name),Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0){let c=this.parameters;for(let l in c)c[l]!==void 0&&(t[l]=c[l]);return t}t.data={attributes:{}};let e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});let n=this.attributes;for(let c in n){let l=n[c];t.data.attributes[c]=l.toJSON(t.data)}let s={},r=!1;for(let c in this.morphAttributes){let l=this.morphAttributes[c],h=[];for(let u=0,f=l.length;u<f;u++){let d=l[u];h.push(d.toJSON(t.data))}h.length>0&&(s[c]=h,r=!0)}r&&(t.data.morphAttributes=s,t.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(t.data.groups=JSON.parse(JSON.stringify(a)));let o=this.boundingSphere;return o!==null&&(t.data.boundingSphere=o.toJSON()),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let e={};this.name=t.name;let n=t.index;n!==null&&this.setIndex(n.clone());let s=t.attributes;for(let l in s){let h=s[l];this.setAttribute(l,h.clone(e))}let r=t.morphAttributes;for(let l in r){let h=[],u=r[l];for(let f=0,d=u.length;f<d;f++)h.push(u[f].clone(e));this.morphAttributes[l]=h}this.morphTargetsRelative=t.morphTargetsRelative;let a=t.groups;for(let l=0,h=a.length;l<h;l++){let u=a[l];this.addGroup(u.start,u.count,u.materialIndex)}let o=t.boundingBox;o!==null&&(this.boundingBox=o.clone());let c=t.boundingSphere;return c!==null&&(this.boundingSphere=c.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this}dispose(){this.dispatchEvent({type:"dispose"})}},ud=new Pe,os=new Uo,mo=new En,fd=new V,go=new V,xo=new V,vo=new V,xh=new V,yo=new V,dd=new V,_o=new V,de=class extends Rn{constructor(t=new Ee,e=new Kr){super(),this.isMesh=!0,this.type="Mesh",this.geometry=t,this.material=e,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),t.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=t.morphTargetInfluences.slice()),t.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary)),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}updateMorphTargets(){let e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){let s=e[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=s.length;r<a;r++){let o=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}getVertexPosition(t,e){let n=this.geometry,s=n.attributes.position,r=n.morphAttributes.position,a=n.morphTargetsRelative;e.fromBufferAttribute(s,t);let o=this.morphTargetInfluences;if(r&&o){yo.set(0,0,0);for(let c=0,l=r.length;c<l;c++){let h=o[c],u=r[c];h!==0&&(xh.fromBufferAttribute(u,t),a?yo.addScaledVector(xh,h):yo.addScaledVector(xh.sub(e),h))}e.add(yo)}return e}raycast(t,e){let n=this.geometry,s=this.material,r=this.matrixWorld;s!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),mo.copy(n.boundingSphere),mo.applyMatrix4(r),os.copy(t.ray).recast(t.near),!(mo.containsPoint(os.origin)===!1&&(os.intersectSphere(mo,fd)===null||os.origin.distanceToSquared(fd)>(t.far-t.near)**2))&&(ud.copy(r).invert(),os.copy(t.ray).applyMatrix4(ud),!(n.boundingBox!==null&&os.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(t,e,os)))}_computeIntersections(t,e,n){let s,r=this.geometry,a=this.material,o=r.index,c=r.attributes.position,l=r.attributes.uv,h=r.attributes.uv1,u=r.attributes.normal,f=r.groups,d=r.drawRange;if(o!==null)if(Array.isArray(a))for(let g=0,x=f.length;g<x;g++){let m=f[g],p=a[m.materialIndex],_=Math.max(m.start,d.start),y=Math.min(o.count,Math.min(m.start+m.count,d.start+d.count));for(let v=_,w=y;v<w;v+=3){let S=o.getX(v),A=o.getX(v+1),R=o.getX(v+2);s=Mo(this,p,t,n,l,h,u,S,A,R),s&&(s.faceIndex=Math.floor(v/3),s.face.materialIndex=m.materialIndex,e.push(s))}}else{let g=Math.max(0,d.start),x=Math.min(o.count,d.start+d.count);for(let m=g,p=x;m<p;m+=3){let _=o.getX(m),y=o.getX(m+1),v=o.getX(m+2);s=Mo(this,a,t,n,l,h,u,_,y,v),s&&(s.faceIndex=Math.floor(m/3),e.push(s))}}else if(c!==void 0)if(Array.isArray(a))for(let g=0,x=f.length;g<x;g++){let m=f[g],p=a[m.materialIndex],_=Math.max(m.start,d.start),y=Math.min(c.count,Math.min(m.start+m.count,d.start+d.count));for(let v=_,w=y;v<w;v+=3){let S=v,A=v+1,R=v+2;s=Mo(this,p,t,n,l,h,u,S,A,R),s&&(s.faceIndex=Math.floor(v/3),s.face.materialIndex=m.materialIndex,e.push(s))}}else{let g=Math.max(0,d.start),x=Math.min(c.count,d.start+d.count);for(let m=g,p=x;m<p;m+=3){let _=m,y=m+1,v=m+2;s=Mo(this,a,t,n,l,h,u,_,y,v),s&&(s.faceIndex=Math.floor(m/3),e.push(s))}}}};function a1(i,t,e,n,s,r,a,o){let c;if(t.side===Ke?c=n.intersectTriangle(a,r,s,!0,o):c=n.intersectTriangle(s,r,a,t.side===gi,o),c===null)return null;_o.copy(o),_o.applyMatrix4(i.matrixWorld);let l=e.ray.origin.distanceTo(_o);return l<e.near||l>e.far?null:{distance:l,point:_o.clone(),object:i}}function Mo(i,t,e,n,s,r,a,o,c,l){i.getVertexPosition(o,go),i.getVertexPosition(c,xo),i.getVertexPosition(l,vo);let h=a1(i,t,e,n,go,xo,vo,dd);if(h){let u=new V;Oi.getBarycoord(dd,go,xo,vo,u),s&&(h.uv=Oi.getInterpolatedAttribute(s,o,c,l,u,new jt)),r&&(h.uv1=Oi.getInterpolatedAttribute(r,o,c,l,u,new jt)),a&&(h.normal=Oi.getInterpolatedAttribute(a,o,c,l,u,new V),h.normal.dot(n.direction)>0&&h.normal.multiplyScalar(-1));let f={a:o,b:c,c:l,normal:new V,materialIndex:0};Oi.getNormal(go,xo,vo,f.normal),h.face=f,h.barycoord=u}return h}var cr=class i extends Ee{constructor(t=1,e=1,n=1,s=1,r=1,a=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:e,depth:n,widthSegments:s,heightSegments:r,depthSegments:a};let o=this;s=Math.floor(s),r=Math.floor(r),a=Math.floor(a);let c=[],l=[],h=[],u=[],f=0,d=0;g("z","y","x",-1,-1,n,e,t,a,r,0),g("z","y","x",1,-1,n,e,-t,a,r,1),g("x","z","y",1,1,t,n,e,s,a,2),g("x","z","y",1,-1,t,n,-e,s,a,3),g("x","y","z",1,-1,t,e,n,s,r,4),g("x","y","z",-1,-1,t,e,-n,s,r,5),this.setIndex(c),this.setAttribute("position",new ae(l,3)),this.setAttribute("normal",new ae(h,3)),this.setAttribute("uv",new ae(u,2));function g(x,m,p,_,y,v,w,S,A,R,b){let M=v/A,C=w/R,L=v/2,D=w/2,U=S/2,F=A+1,z=R+1,W=0,N=0,X=new V;for(let it=0;it<z;it++){let vt=it*C-D;for(let St=0;St<F;St++){let Rt=St*M-L;X[x]=Rt*_,X[m]=vt*y,X[p]=U,l.push(X.x,X.y,X.z),X[x]=0,X[m]=0,X[p]=S>0?1:-1,h.push(X.x,X.y,X.z),u.push(St/A),u.push(1-it/R),W+=1}}for(let it=0;it<R;it++)for(let vt=0;vt<A;vt++){let St=f+vt+F*it,Rt=f+vt+F*(it+1),Xt=f+(vt+1)+F*(it+1),Nt=f+(vt+1)+F*it;c.push(St,Rt,Nt),c.push(Rt,Xt,Nt),N+=6}o.addGroup(d,N,b),d+=N,f+=W}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}};function xs(i){let t={};for(let e in i){t[e]={};for(let n in i[e]){let s=i[e][n];s&&(s.isColor||s.isMatrix3||s.isMatrix4||s.isVector2||s.isVector3||s.isVector4||s.isTexture||s.isQuaternion)?s.isRenderTargetTexture?(console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][n]=null):t[e][n]=s.clone():Array.isArray(s)?t[e][n]=s.slice():t[e][n]=s}}return t}function qe(i){let t={};for(let e=0;e<i.length;e++){let n=xs(i[e]);for(let s in n)t[s]=n[s]}return t}function o1(i){let t=[];for(let e=0;e<i.length;e++)t.push(i[e].clone());return t}function Gh(i){let t=i.getRenderTarget();return t===null?i.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:se.workingColorSpace}var op={clone:xs,merge:qe},c1=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,l1=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,ge=class extends ds{constructor(t){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=c1,this.fragmentShader=l1,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,t!==void 0&&this.setValues(t)}copy(t){return super.copy(t),this.fragmentShader=t.fragmentShader,this.vertexShader=t.vertexShader,this.uniforms=xs(t.uniforms),this.uniformsGroups=o1(t.uniformsGroups),this.defines=Object.assign({},t.defines),this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.fog=t.fog,this.lights=t.lights,this.clipping=t.clipping,this.extensions=Object.assign({},t.extensions),this.glslVersion=t.glslVersion,this}toJSON(t){let e=super.toJSON(t);e.glslVersion=this.glslVersion,e.uniforms={};for(let s in this.uniforms){let a=this.uniforms[s].value;a&&a.isTexture?e.uniforms[s]={type:"t",value:a.toJSON(t).uuid}:a&&a.isColor?e.uniforms[s]={type:"c",value:a.getHex()}:a&&a.isVector2?e.uniforms[s]={type:"v2",value:a.toArray()}:a&&a.isVector3?e.uniforms[s]={type:"v3",value:a.toArray()}:a&&a.isVector4?e.uniforms[s]={type:"v4",value:a.toArray()}:a&&a.isMatrix3?e.uniforms[s]={type:"m3",value:a.toArray()}:a&&a.isMatrix4?e.uniforms[s]={type:"m4",value:a.toArray()}:e.uniforms[s]={value:a}}Object.keys(this.defines).length>0&&(e.defines=this.defines),e.vertexShader=this.vertexShader,e.fragmentShader=this.fragmentShader,e.lights=this.lights,e.clipping=this.clipping;let n={};for(let s in this.extensions)this.extensions[s]===!0&&(n[s]=!0);return Object.keys(n).length>0&&(e.extensions=n),e}},na=class extends Rn{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new Pe,this.projectionMatrix=new Pe,this.projectionMatrixInverse=new Pe,this.coordinateSystem=Nn,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(t,e){return super.copy(t,e),this.matrixWorldInverse.copy(t.matrixWorldInverse),this.projectionMatrix.copy(t.projectionMatrix),this.projectionMatrixInverse.copy(t.projectionMatrixInverse),this.coordinateSystem=t.coordinateSystem,this}getWorldDirection(t){return super.getWorldDirection(t).negate()}updateMatrixWorld(t){super.updateMatrixWorld(t),this.matrixWorldInverse.copy(this.matrixWorld).invert()}updateWorldMatrix(t,e){super.updateWorldMatrix(t,e),this.matrixWorldInverse.copy(this.matrixWorld).invert()}clone(){return new this.constructor().copy(this)}},Ni=new V,pd=new jt,md=new jt,Ge=class extends na{constructor(t=50,e=1,n=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=t,this.zoom=1,this.near=n,this.far=s,this.focus=10,this.aspect=e,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.fov=t.fov,this.zoom=t.zoom,this.near=t.near,this.far=t.far,this.focus=t.focus,this.aspect=t.aspect,this.view=t.view===null?null:Object.assign({},t.view),this.filmGauge=t.filmGauge,this.filmOffset=t.filmOffset,this}setFocalLength(t){let e=.5*this.getFilmHeight()/t;this.fov=Io*2*Math.atan(e),this.updateProjectionMatrix()}getFocalLength(){let t=Math.tan($l*.5*this.fov);return .5*this.getFilmHeight()/t}getEffectiveFOV(){return Io*2*Math.atan(Math.tan($l*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(t,e,n){Ni.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),e.set(Ni.x,Ni.y).multiplyScalar(-t/Ni.z),Ni.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(Ni.x,Ni.y).multiplyScalar(-t/Ni.z)}getViewSize(t,e){return this.getViewBounds(t,pd,md),e.subVectors(md,pd)}setViewOffset(t,e,n,s,r,a){this.aspect=t/e,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=this.near,e=t*Math.tan($l*.5*this.fov)/this.zoom,n=2*e,s=this.aspect*n,r=-.5*s,a=this.view;if(this.view!==null&&this.view.enabled){let c=a.fullWidth,l=a.fullHeight;r+=a.offsetX*s/c,e-=a.offsetY*n/l,s*=a.width/c,n*=a.height/l}let o=this.filmOffset;o!==0&&(r+=t*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,e,e-n,t,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.fov=this.fov,e.object.zoom=this.zoom,e.object.near=this.near,e.object.far=this.far,e.object.focus=this.focus,e.object.aspect=this.aspect,this.view!==null&&(e.object.view=Object.assign({},this.view)),e.object.filmGauge=this.filmGauge,e.object.filmOffset=this.filmOffset,e}},er=-90,nr=1,zo=class extends Rn{constructor(t,e,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let s=new Ge(er,nr,t,e);s.layers=this.layers,this.add(s);let r=new Ge(er,nr,t,e);r.layers=this.layers,this.add(r);let a=new Ge(er,nr,t,e);a.layers=this.layers,this.add(a);let o=new Ge(er,nr,t,e);o.layers=this.layers,this.add(o);let c=new Ge(er,nr,t,e);c.layers=this.layers,this.add(c);let l=new Ge(er,nr,t,e);l.layers=this.layers,this.add(l)}updateCoordinateSystem(){let t=this.coordinateSystem,e=this.children.concat(),[n,s,r,a,o,c]=e;for(let l of e)this.remove(l);if(t===Nn)n.up.set(0,1,0),n.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),c.up.set(0,1,0),c.lookAt(0,0,-1);else if(t===Yr)n.up.set(0,-1,0),n.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),c.up.set(0,-1,0),c.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+t);for(let l of e)this.add(l),l.updateMatrixWorld()}update(t,e){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:s}=this;this.coordinateSystem!==t.coordinateSystem&&(this.coordinateSystem=t.coordinateSystem,this.updateCoordinateSystem());let[r,a,o,c,l,h]=this.children,u=t.getRenderTarget(),f=t.getActiveCubeFace(),d=t.getActiveMipmapLevel(),g=t.xr.enabled;t.xr.enabled=!1;let x=n.texture.generateMipmaps;n.texture.generateMipmaps=!1,t.setRenderTarget(n,0,s),t.render(e,r),t.setRenderTarget(n,1,s),t.render(e,a),t.setRenderTarget(n,2,s),t.render(e,o),t.setRenderTarget(n,3,s),t.render(e,c),t.setRenderTarget(n,4,s),t.render(e,l),n.texture.generateMipmaps=x,t.setRenderTarget(n,5,s),t.render(e,h),t.setRenderTarget(u,f,d),t.xr.enabled=g,n.texture.needsPMREMUpdate=!0}},ia=class extends We{constructor(t=[],e=ms,n,s,r,a,o,c,l,h){super(t,e,n,s,r,a,o,c,l,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(t){this.image=t}},Fo=class extends Qn{constructor(t=1,e={}){super(t,t,e),this.isWebGLCubeRenderTarget=!0;let n={width:t,height:t,depth:1},s=[n,n,n,n,n,n];this.texture=new ia(s),this._setTextureOptions(e),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(t,e){this.texture.type=e.type,this.texture.colorSpace=e.colorSpace,this.texture.generateMipmaps=e.generateMipmaps,this.texture.minFilter=e.minFilter,this.texture.magFilter=e.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},s=new cr(5,5,5),r=new ge({name:"CubemapFromEquirect",uniforms:xs(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:Ke,blending:Mi});r.uniforms.tEquirect.value=e;let a=new de(s,r),o=e.minFilter;return e.minFilter===ei&&(e.minFilter=$e),new zo(1,10,this).update(t,a),e.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(t,e=!0,n=!0,s=!0){let r=t.getRenderTarget();for(let a=0;a<6;a++)t.setRenderTarget(this,a),t.clear(e,n,s);t.setRenderTarget(r)}},On=class extends Rn{constructor(){super(),this.isGroup=!0,this.type="Group"}},h1={type:"move"},lr=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new On,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new On,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new V,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new V),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new On,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new V,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new V),this._grip}dispatchEvent(t){return this._targetRay!==null&&this._targetRay.dispatchEvent(t),this._grip!==null&&this._grip.dispatchEvent(t),this._hand!==null&&this._hand.dispatchEvent(t),this}connect(t){if(t&&t.hand){let e=this._hand;if(e)for(let n of t.hand.values())this._getHandJoint(e,n)}return this.dispatchEvent({type:"connected",data:t}),this}disconnect(t){return this.dispatchEvent({type:"disconnected",data:t}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(t,e,n){let s=null,r=null,a=null,o=this._targetRay,c=this._grip,l=this._hand;if(t&&e.session.visibilityState!=="visible-blurred"){if(l&&t.hand){a=!0;for(let x of t.hand.values()){let m=e.getJointPose(x,n),p=this._getHandJoint(l,x);m!==null&&(p.matrix.fromArray(m.transform.matrix),p.matrix.decompose(p.position,p.rotation,p.scale),p.matrixWorldNeedsUpdate=!0,p.jointRadius=m.radius),p.visible=m!==null}let h=l.joints["index-finger-tip"],u=l.joints["thumb-tip"],f=h.position.distanceTo(u.position),d=.02,g=.005;l.inputState.pinching&&f>d+g?(l.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:t.handedness,target:this})):!l.inputState.pinching&&f<=d-g&&(l.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:t.handedness,target:this}))}else c!==null&&t.gripSpace&&(r=e.getPose(t.gripSpace,n),r!==null&&(c.matrix.fromArray(r.transform.matrix),c.matrix.decompose(c.position,c.rotation,c.scale),c.matrixWorldNeedsUpdate=!0,r.linearVelocity?(c.hasLinearVelocity=!0,c.linearVelocity.copy(r.linearVelocity)):c.hasLinearVelocity=!1,r.angularVelocity?(c.hasAngularVelocity=!0,c.angularVelocity.copy(r.angularVelocity)):c.hasAngularVelocity=!1));o!==null&&(s=e.getPose(t.targetRaySpace,n),s===null&&r!==null&&(s=r),s!==null&&(o.matrix.fromArray(s.transform.matrix),o.matrix.decompose(o.position,o.rotation,o.scale),o.matrixWorldNeedsUpdate=!0,s.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(s.linearVelocity)):o.hasLinearVelocity=!1,s.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(s.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(h1)))}return o!==null&&(o.visible=s!==null),c!==null&&(c.visible=r!==null),l!==null&&(l.visible=a!==null),this}_getHandJoint(t,e){if(t.joints[e.jointName]===void 0){let n=new On;n.matrixAutoUpdate=!1,n.visible=!1,t.joints[e.jointName]=n,t.add(n)}return t.joints[e.jointName]}};var sa=class extends Rn{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new Cn,this.environmentIntensity=1,this.environmentRotation=new Cn,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(t,e){return super.copy(t,e),t.background!==null&&(this.background=t.background.clone()),t.environment!==null&&(this.environment=t.environment.clone()),t.fog!==null&&(this.fog=t.fog.clone()),this.backgroundBlurriness=t.backgroundBlurriness,this.backgroundIntensity=t.backgroundIntensity,this.backgroundRotation.copy(t.backgroundRotation),this.environmentIntensity=t.environmentIntensity,this.environmentRotation.copy(t.environmentRotation),t.overrideMaterial!==null&&(this.overrideMaterial=t.overrideMaterial.clone()),this.matrixAutoUpdate=t.matrixAutoUpdate,this}toJSON(t){let e=super.toJSON(t);return this.fog!==null&&(e.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(e.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(e.object.backgroundIntensity=this.backgroundIntensity),e.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(e.object.environmentIntensity=this.environmentIntensity),e.object.environmentRotation=this.environmentRotation.toArray(),e}},hr=class{constructor(t,e){this.isInterleavedBuffer=!0,this.array=t,this.stride=e,this.count=t!==void 0?t.length/e:0,this.usage=Ro,this.updateRanges=[],this.version=0,this.uuid=Vi()}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.array=new t.array.constructor(t.array),this.count=t.count,this.stride=t.stride,this.usage=t.usage,this}copyAt(t,e,n){t*=this.stride,n*=e.stride;for(let s=0,r=this.stride;s<r;s++)this.array[t+s]=e.array[n+s];return this}set(t,e=0){return this.array.set(t,e),this}clone(t){t.arrayBuffers===void 0&&(t.arrayBuffers={}),this.array.buffer._uuid===void 0&&(this.array.buffer._uuid=Vi()),t.arrayBuffers[this.array.buffer._uuid]===void 0&&(t.arrayBuffers[this.array.buffer._uuid]=this.array.slice(0).buffer);let e=new this.array.constructor(t.arrayBuffers[this.array.buffer._uuid]),n=new this.constructor(e,this.stride);return n.setUsage(this.usage),n}onUpload(t){return this.onUploadCallback=t,this}toJSON(t){return t.arrayBuffers===void 0&&(t.arrayBuffers={}),this.array.buffer._uuid===void 0&&(this.array.buffer._uuid=Vi()),t.arrayBuffers[this.array.buffer._uuid]===void 0&&(t.arrayBuffers[this.array.buffer._uuid]=Array.from(new Uint32Array(this.array.buffer))),{uuid:this.uuid,buffer:this.array.buffer._uuid,type:this.array.constructor.name,stride:this.stride}}},Je=new V,Xe=class i{constructor(t,e,n,s=!1){this.isInterleavedBufferAttribute=!0,this.name="",this.data=t,this.itemSize=e,this.offset=n,this.normalized=s}get count(){return this.data.count}get array(){return this.data.array}set needsUpdate(t){this.data.needsUpdate=t}applyMatrix4(t){for(let e=0,n=this.data.count;e<n;e++)Je.fromBufferAttribute(this,e),Je.applyMatrix4(t),this.setXYZ(e,Je.x,Je.y,Je.z);return this}applyNormalMatrix(t){for(let e=0,n=this.count;e<n;e++)Je.fromBufferAttribute(this,e),Je.applyNormalMatrix(t),this.setXYZ(e,Je.x,Je.y,Je.z);return this}transformDirection(t){for(let e=0,n=this.count;e<n;e++)Je.fromBufferAttribute(this,e),Je.transformDirection(t),this.setXYZ(e,Je.x,Je.y,Je.z);return this}getComponent(t,e){let n=this.array[t*this.data.stride+this.offset+e];return this.normalized&&(n=sn(n,this.array)),n}setComponent(t,e,n){return this.normalized&&(n=$t(n,this.array)),this.data.array[t*this.data.stride+this.offset+e]=n,this}setX(t,e){return this.normalized&&(e=$t(e,this.array)),this.data.array[t*this.data.stride+this.offset]=e,this}setY(t,e){return this.normalized&&(e=$t(e,this.array)),this.data.array[t*this.data.stride+this.offset+1]=e,this}setZ(t,e){return this.normalized&&(e=$t(e,this.array)),this.data.array[t*this.data.stride+this.offset+2]=e,this}setW(t,e){return this.normalized&&(e=$t(e,this.array)),this.data.array[t*this.data.stride+this.offset+3]=e,this}getX(t){let e=this.data.array[t*this.data.stride+this.offset];return this.normalized&&(e=sn(e,this.array)),e}getY(t){let e=this.data.array[t*this.data.stride+this.offset+1];return this.normalized&&(e=sn(e,this.array)),e}getZ(t){let e=this.data.array[t*this.data.stride+this.offset+2];return this.normalized&&(e=sn(e,this.array)),e}getW(t){let e=this.data.array[t*this.data.stride+this.offset+3];return this.normalized&&(e=sn(e,this.array)),e}setXY(t,e,n){return t=t*this.data.stride+this.offset,this.normalized&&(e=$t(e,this.array),n=$t(n,this.array)),this.data.array[t+0]=e,this.data.array[t+1]=n,this}setXYZ(t,e,n,s){return t=t*this.data.stride+this.offset,this.normalized&&(e=$t(e,this.array),n=$t(n,this.array),s=$t(s,this.array)),this.data.array[t+0]=e,this.data.array[t+1]=n,this.data.array[t+2]=s,this}setXYZW(t,e,n,s,r){return t=t*this.data.stride+this.offset,this.normalized&&(e=$t(e,this.array),n=$t(n,this.array),s=$t(s,this.array),r=$t(r,this.array)),this.data.array[t+0]=e,this.data.array[t+1]=n,this.data.array[t+2]=s,this.data.array[t+3]=r,this}clone(t){if(t===void 0){console.log("THREE.InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.");let e=[];for(let n=0;n<this.count;n++){let s=n*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)e.push(this.data.array[s+r])}return new Te(new this.array.constructor(e),this.itemSize,this.normalized)}else return t.interleavedBuffers===void 0&&(t.interleavedBuffers={}),t.interleavedBuffers[this.data.uuid]===void 0&&(t.interleavedBuffers[this.data.uuid]=this.data.clone(t)),new i(t.interleavedBuffers[this.data.uuid],this.itemSize,this.offset,this.normalized)}toJSON(t){if(t===void 0){console.log("THREE.InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.");let e=[];for(let n=0;n<this.count;n++){let s=n*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)e.push(this.data.array[s+r])}return{itemSize:this.itemSize,type:this.array.constructor.name,array:e,normalized:this.normalized}}else return t.interleavedBuffers===void 0&&(t.interleavedBuffers={}),t.interleavedBuffers[this.data.uuid]===void 0&&(t.interleavedBuffers[this.data.uuid]=this.data.toJSON(t)),{isInterleavedBufferAttribute:!0,itemSize:this.itemSize,data:this.data.uuid,offset:this.offset,normalized:this.normalized}}};var ra=class extends We{constructor(t=null,e=1,n=1,s,r,a,o,c,l=rn,h=rn,u,f){super(null,a,o,c,l,h,s,r,u,f),this.isDataTexture=!0,this.image={data:t,width:e,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var vh=new V,u1=new V,f1=new Jt,jn=class{constructor(t=new V(1,0,0),e=0){this.isPlane=!0,this.normal=t,this.constant=e}set(t,e){return this.normal.copy(t),this.constant=e,this}setComponents(t,e,n,s){return this.normal.set(t,e,n),this.constant=s,this}setFromNormalAndCoplanarPoint(t,e){return this.normal.copy(t),this.constant=-e.dot(this.normal),this}setFromCoplanarPoints(t,e,n){let s=vh.subVectors(n,e).cross(u1.subVectors(t,e)).normalize();return this.setFromNormalAndCoplanarPoint(s,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){let t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,e){return e.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,e){let n=t.delta(vh),s=this.normal.dot(n);if(s===0)return this.distanceToPoint(t.start)===0?e.copy(t.start):null;let r=-(t.start.dot(this.normal)+this.constant)/s;return r<0||r>1?null:e.copy(t.start).addScaledVector(n,r)}intersectsLine(t){let e=this.distanceToPoint(t.start),n=this.distanceToPoint(t.end);return e<0&&n>0||n<0&&e>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,e){let n=e||f1.getNormalMatrix(t),s=this.coplanarPoint(vh).applyMatrix4(t),r=this.normal.applyMatrix3(n).normalize();return this.constant=-s.dot(r),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}},cs=new En,d1=new jt(.5,.5),bo=new V,aa=class{constructor(t=new jn,e=new jn,n=new jn,s=new jn,r=new jn,a=new jn){this.planes=[t,e,n,s,r,a]}set(t,e,n,s,r,a){let o=this.planes;return o[0].copy(t),o[1].copy(e),o[2].copy(n),o[3].copy(s),o[4].copy(r),o[5].copy(a),this}copy(t){let e=this.planes;for(let n=0;n<6;n++)e[n].copy(t.planes[n]);return this}setFromProjectionMatrix(t,e=Nn,n=!1){let s=this.planes,r=t.elements,a=r[0],o=r[1],c=r[2],l=r[3],h=r[4],u=r[5],f=r[6],d=r[7],g=r[8],x=r[9],m=r[10],p=r[11],_=r[12],y=r[13],v=r[14],w=r[15];if(s[0].setComponents(l-a,d-h,p-g,w-_).normalize(),s[1].setComponents(l+a,d+h,p+g,w+_).normalize(),s[2].setComponents(l+o,d+u,p+x,w+y).normalize(),s[3].setComponents(l-o,d-u,p-x,w-y).normalize(),n)s[4].setComponents(c,f,m,v).normalize(),s[5].setComponents(l-c,d-f,p-m,w-v).normalize();else if(s[4].setComponents(l-c,d-f,p-m,w-v).normalize(),e===Nn)s[5].setComponents(l+c,d+f,p+m,w+v).normalize();else if(e===Yr)s[5].setComponents(c,f,m,v).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+e);return this}intersectsObject(t){if(t.boundingSphere!==void 0)t.boundingSphere===null&&t.computeBoundingSphere(),cs.copy(t.boundingSphere).applyMatrix4(t.matrixWorld);else{let e=t.geometry;e.boundingSphere===null&&e.computeBoundingSphere(),cs.copy(e.boundingSphere).applyMatrix4(t.matrixWorld)}return this.intersectsSphere(cs)}intersectsSprite(t){cs.center.set(0,0,0);let e=d1.distanceTo(t.center);return cs.radius=.7071067811865476+e,cs.applyMatrix4(t.matrixWorld),this.intersectsSphere(cs)}intersectsSphere(t){let e=this.planes,n=t.center,s=-t.radius;for(let r=0;r<6;r++)if(e[r].distanceToPoint(n)<s)return!1;return!0}intersectsBox(t){let e=this.planes;for(let n=0;n<6;n++){let s=e[n];if(bo.x=s.normal.x>0?t.max.x:t.min.x,bo.y=s.normal.y>0?t.max.y:t.min.y,bo.z=s.normal.z>0?t.max.z:t.min.z,s.distanceToPoint(bo)<0)return!1}return!0}containsPoint(t){let e=this.planes;for(let n=0;n<6;n++)if(e[n].distanceToPoint(t)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}};var oa=class extends We{constructor(t,e,n=qi,s,r,a,o=rn,c=rn,l,h=rr,u=1){if(h!==rr&&h!==pr)throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");let f={width:t,height:e,depth:u};super(f,s,r,a,o,c,h,n,l),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(t){return super.copy(t),this.source=new or(Object.assign({},t.image)),this.compareFunction=t.compareFunction,this}toJSON(t){let e=super.toJSON(t);return this.compareFunction!==null&&(e.compareFunction=this.compareFunction),e}},ca=class extends We{constructor(t=null){super(),this.sourceTexture=t,this.isExternalTexture=!0}copy(t){return super.copy(t),this.sourceTexture=t.sourceTexture,this}};var ko=class i extends Ee{constructor(t=[],e=[],n=1,s=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:t,indices:e,radius:n,detail:s};let r=[],a=[];o(s),l(n),h(),this.setAttribute("position",new ae(r,3)),this.setAttribute("normal",new ae(r.slice(),3)),this.setAttribute("uv",new ae(a,2)),s===0?this.computeVertexNormals():this.normalizeNormals();function o(_){let y=new V,v=new V,w=new V;for(let S=0;S<e.length;S+=3)d(e[S+0],y),d(e[S+1],v),d(e[S+2],w),c(y,v,w,_)}function c(_,y,v,w){let S=w+1,A=[];for(let R=0;R<=S;R++){A[R]=[];let b=_.clone().lerp(v,R/S),M=y.clone().lerp(v,R/S),C=S-R;for(let L=0;L<=C;L++)L===0&&R===S?A[R][L]=b:A[R][L]=b.clone().lerp(M,L/C)}for(let R=0;R<S;R++)for(let b=0;b<2*(S-R)-1;b++){let M=Math.floor(b/2);b%2===0?(f(A[R][M+1]),f(A[R+1][M]),f(A[R][M])):(f(A[R][M+1]),f(A[R+1][M+1]),f(A[R+1][M]))}}function l(_){let y=new V;for(let v=0;v<r.length;v+=3)y.x=r[v+0],y.y=r[v+1],y.z=r[v+2],y.normalize().multiplyScalar(_),r[v+0]=y.x,r[v+1]=y.y,r[v+2]=y.z}function h(){let _=new V;for(let y=0;y<r.length;y+=3){_.x=r[y+0],_.y=r[y+1],_.z=r[y+2];let v=m(_)/2/Math.PI+.5,w=p(_)/Math.PI+.5;a.push(v,1-w)}g(),u()}function u(){for(let _=0;_<a.length;_+=6){let y=a[_+0],v=a[_+2],w=a[_+4],S=Math.max(y,v,w),A=Math.min(y,v,w);S>.9&&A<.1&&(y<.2&&(a[_+0]+=1),v<.2&&(a[_+2]+=1),w<.2&&(a[_+4]+=1))}}function f(_){r.push(_.x,_.y,_.z)}function d(_,y){let v=_*3;y.x=t[v+0],y.y=t[v+1],y.z=t[v+2]}function g(){let _=new V,y=new V,v=new V,w=new V,S=new jt,A=new jt,R=new jt;for(let b=0,M=0;b<r.length;b+=9,M+=6){_.set(r[b+0],r[b+1],r[b+2]),y.set(r[b+3],r[b+4],r[b+5]),v.set(r[b+6],r[b+7],r[b+8]),S.set(a[M+0],a[M+1]),A.set(a[M+2],a[M+3]),R.set(a[M+4],a[M+5]),w.copy(_).add(y).add(v).divideScalar(3);let C=m(w);x(S,M+0,_,C),x(A,M+2,y,C),x(R,M+4,v,C)}}function x(_,y,v,w){w<0&&_.x===1&&(a[y]=_.x-1),v.x===0&&v.z===0&&(a[y]=w/2/Math.PI+.5)}function m(_){return Math.atan2(_.z,-_.x)}function p(_){return Math.atan2(-_.y,Math.sqrt(_.x*_.x+_.z*_.z))}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.vertices,t.indices,t.radius,t.details)}},la=class i extends ko{constructor(t=1,e=0){let n=(1+Math.sqrt(5))/2,s=1/n,r=[-1,-1,-1,-1,-1,1,-1,1,-1,-1,1,1,1,-1,-1,1,-1,1,1,1,-1,1,1,1,0,-s,-n,0,-s,n,0,s,-n,0,s,n,-s,-n,0,-s,n,0,s,-n,0,s,n,0,-n,0,-s,n,0,-s,-n,0,s,n,0,s],a=[3,11,7,3,7,15,3,15,13,7,19,17,7,17,6,7,6,15,17,4,8,17,8,10,17,10,6,8,0,16,8,16,2,8,2,10,0,12,1,0,1,18,0,18,16,6,10,2,6,2,13,6,13,15,2,16,18,2,18,3,2,3,13,18,1,9,18,9,11,18,11,3,4,14,12,4,12,0,4,0,8,11,9,5,11,5,19,11,19,7,19,5,14,19,14,4,19,4,17,1,12,14,1,14,5,1,5,9];super(r,a,t,e),this.type="DodecahedronGeometry",this.parameters={radius:t,detail:e}}static fromJSON(t){return new i(t.radius,t.detail)}};var vi=class i extends Ee{constructor(t=1,e=1,n=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:t,height:e,widthSegments:n,heightSegments:s};let r=t/2,a=e/2,o=Math.floor(n),c=Math.floor(s),l=o+1,h=c+1,u=t/o,f=e/c,d=[],g=[],x=[],m=[];for(let p=0;p<h;p++){let _=p*f-a;for(let y=0;y<l;y++){let v=y*u-r;g.push(v,-_,0),x.push(0,0,1),m.push(y/o),m.push(1-p/c)}}for(let p=0;p<c;p++)for(let _=0;_<o;_++){let y=_+l*p,v=_+l*(p+1),w=_+1+l*(p+1),S=_+1+l*p;d.push(y,v,S),d.push(v,w,S)}this.setIndex(d),this.setAttribute("position",new ae(g,3)),this.setAttribute("normal",new ae(x,3)),this.setAttribute("uv",new ae(m,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.width,t.height,t.widthSegments,t.heightSegments)}};var No=class extends ds{constructor(t){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=Yd,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(t)}copy(t){return super.copy(t),this.depthPacking=t.depthPacking,this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this}},Oo=class extends ds{constructor(t){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(t)}copy(t){return super.copy(t),this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this}};function wo(i,t){return!i||i.constructor===t?i:typeof t.BYTES_PER_ELEMENT=="number"?new t(i):Array.prototype.slice.call(i)}function p1(i){return ArrayBuffer.isView(i)&&!(i instanceof DataView)}var ps=class{constructor(t,e,n,s){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=s!==void 0?s:new e.constructor(n),this.sampleValues=e,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(t){let e=this.parameterPositions,n=this._cachedIndex,s=e[n],r=e[n-1];n:{t:{let a;e:{i:if(!(t<s)){for(let o=n+2;;){if(s===void 0){if(t<r)break i;return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===o)break;if(r=s,s=e[++n],t<s)break t}a=e.length;break e}if(!(t>=r)){let o=e[1];t<o&&(n=2,r=o);for(let c=n-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===c)break;if(s=r,r=e[--n-1],t>=r)break t}a=n,n=0;break e}break n}for(;n<a;){let o=n+a>>>1;t<e[o]?a=o:n=o+1}if(s=e[n],r=e[n-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(s===void 0)return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,r,s)}return this.interpolate_(n,r,t,s)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){let e=this.resultBuffer,n=this.sampleValues,s=this.valueSize,r=t*s;for(let a=0;a!==s;++a)e[a]=n[r+a];return e}interpolate_(){throw new Error("call to abstract method")}intervalChanged_(){}},Bo=class extends ps{constructor(t,e,n,s){super(t,e,n,s),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:yh,endingEnd:yh}}intervalChanged_(t,e,n){let s=this.parameterPositions,r=t-2,a=t+1,o=s[r],c=s[a];if(o===void 0)switch(this.getSettings_().endingStart){case _h:r=t,o=2*e-n;break;case Mh:r=s.length-2,o=e+s[r]-s[r+1];break;default:r=t,o=n}if(c===void 0)switch(this.getSettings_().endingEnd){case _h:a=t,c=2*n-e;break;case Mh:a=1,c=n+s[1]-s[0];break;default:a=t-1,c=e}let l=(n-e)*.5,h=this.valueSize;this._weightPrev=l/(e-o),this._weightNext=l/(c-n),this._offsetPrev=r*h,this._offsetNext=a*h}interpolate_(t,e,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,c=t*o,l=c-o,h=this._offsetPrev,u=this._offsetNext,f=this._weightPrev,d=this._weightNext,g=(n-e)/(s-e),x=g*g,m=x*g,p=-f*m+2*f*x-f*g,_=(1+f)*m+(-1.5-2*f)*x+(-.5+f)*g+1,y=(-1-d)*m+(1.5+d)*x+.5*g,v=d*m-d*x;for(let w=0;w!==o;++w)r[w]=p*a[h+w]+_*a[l+w]+y*a[c+w]+v*a[u+w];return r}},Vo=class extends ps{constructor(t,e,n,s){super(t,e,n,s)}interpolate_(t,e,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,c=t*o,l=c-o,h=(n-e)/(s-e),u=1-h;for(let f=0;f!==o;++f)r[f]=a[l+f]*u+a[c+f]*h;return r}},Ho=class extends ps{constructor(t,e,n,s){super(t,e,n,s)}interpolate_(t){return this.copySampleValue_(t-1)}},mn=class{constructor(t,e,n,s){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=wo(e,this.TimeBufferType),this.values=wo(n,this.ValueBufferType),this.setInterpolation(s||this.DefaultInterpolation)}static toJSON(t){let e=t.constructor,n;if(e.toJSON!==this.toJSON)n=e.toJSON(t);else{n={name:t.name,times:wo(t.times,Array),values:wo(t.values,Array)};let s=t.getInterpolation();s!==t.DefaultInterpolation&&(n.interpolation=s)}return n.type=t.ValueTypeName,n}InterpolantFactoryMethodDiscrete(t){return new Ho(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new Vo(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new Bo(this.times,this.values,this.getValueSize(),t)}setInterpolation(t){let e;switch(t){case Xr:e=this.InterpolantFactoryMethodDiscrete;break;case Co:e=this.InterpolantFactoryMethodLinear;break;case So:e=this.InterpolantFactoryMethodSmooth;break}if(e===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return console.warn("THREE.KeyframeTrack:",n),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return Xr;case this.InterpolantFactoryMethodLinear:return Co;case this.InterpolantFactoryMethodSmooth:return So}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){let e=this.times;for(let n=0,s=e.length;n!==s;++n)e[n]+=t}return this}scale(t){if(t!==1){let e=this.times;for(let n=0,s=e.length;n!==s;++n)e[n]*=t}return this}trim(t,e){let n=this.times,s=n.length,r=0,a=s-1;for(;r!==s&&n[r]<t;)++r;for(;a!==-1&&n[a]>e;)--a;if(++a,r!==0||a!==s){r>=a&&(a=Math.max(a,1),r=a-1);let o=this.getValueSize();this.times=n.slice(r,a),this.values=this.values.slice(r*o,a*o)}return this}validate(){let t=!0,e=this.getValueSize();e-Math.floor(e)!==0&&(console.error("THREE.KeyframeTrack: Invalid value size in track.",this),t=!1);let n=this.times,s=this.values,r=n.length;r===0&&(console.error("THREE.KeyframeTrack: Track is empty.",this),t=!1);let a=null;for(let o=0;o!==r;o++){let c=n[o];if(typeof c=="number"&&isNaN(c)){console.error("THREE.KeyframeTrack: Time is not a valid number.",this,o,c),t=!1;break}if(a!==null&&a>c){console.error("THREE.KeyframeTrack: Out of order keys.",this,o,c,a),t=!1;break}a=c}if(s!==void 0&&p1(s))for(let o=0,c=s.length;o!==c;++o){let l=s[o];if(isNaN(l)){console.error("THREE.KeyframeTrack: Value is not a valid number.",this,o,l),t=!1;break}}return t}optimize(){let t=this.times.slice(),e=this.values.slice(),n=this.getValueSize(),s=this.getInterpolation()===So,r=t.length-1,a=1;for(let o=1;o<r;++o){let c=!1,l=t[o],h=t[o+1];if(l!==h&&(o!==1||l!==t[0]))if(s)c=!0;else{let u=o*n,f=u-n,d=u+n;for(let g=0;g!==n;++g){let x=e[u+g];if(x!==e[f+g]||x!==e[d+g]){c=!0;break}}}if(c){if(o!==a){t[a]=t[o];let u=o*n,f=a*n;for(let d=0;d!==n;++d)e[f+d]=e[u+d]}++a}}if(r>0){t[a]=t[r];for(let o=r*n,c=a*n,l=0;l!==n;++l)e[c+l]=e[o+l];++a}return a!==t.length?(this.times=t.slice(0,a),this.values=e.slice(0,a*n)):(this.times=t,this.values=e),this}clone(){let t=this.times.slice(),e=this.values.slice(),n=this.constructor,s=new n(this.name,t,e);return s.createInterpolant=this.createInterpolant,s}};mn.prototype.ValueTypeName="";mn.prototype.TimeBufferType=Float32Array;mn.prototype.ValueBufferType=Float32Array;mn.prototype.DefaultInterpolation=Co;var Wi=class extends mn{constructor(t,e,n){super(t,e,n)}};Wi.prototype.ValueTypeName="bool";Wi.prototype.ValueBufferType=Array;Wi.prototype.DefaultInterpolation=Xr;Wi.prototype.InterpolantFactoryMethodLinear=void 0;Wi.prototype.InterpolantFactoryMethodSmooth=void 0;var Go=class extends mn{constructor(t,e,n,s){super(t,e,n,s)}};Go.prototype.ValueTypeName="color";var Wo=class extends mn{constructor(t,e,n,s){super(t,e,n,s)}};Wo.prototype.ValueTypeName="number";var Xo=class extends ps{constructor(t,e,n,s){super(t,e,n,s)}interpolate_(t,e,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,c=(n-e)/(s-e),l=t*o;for(let h=l+o;l!==h;l+=4)Bn.slerpFlat(r,0,a,l-o,a,l,c);return r}},ha=class extends mn{constructor(t,e,n,s){super(t,e,n,s)}InterpolantFactoryMethodLinear(t){return new Xo(this.times,this.values,this.getValueSize(),t)}};ha.prototype.ValueTypeName="quaternion";ha.prototype.InterpolantFactoryMethodSmooth=void 0;var Xi=class extends mn{constructor(t,e,n){super(t,e,n)}};Xi.prototype.ValueTypeName="string";Xi.prototype.ValueBufferType=Array;Xi.prototype.DefaultInterpolation=Xr;Xi.prototype.InterpolantFactoryMethodLinear=void 0;Xi.prototype.InterpolantFactoryMethodSmooth=void 0;var qo=class extends mn{constructor(t,e,n,s){super(t,e,n,s)}};qo.prototype.ValueTypeName="vector";var Yo=class{constructor(t,e,n){let s=this,r=!1,a=0,o=0,c,l=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=n,this.abortController=new AbortController,this.itemStart=function(h){o++,r===!1&&s.onStart!==void 0&&s.onStart(h,a,o),r=!0},this.itemEnd=function(h){a++,s.onProgress!==void 0&&s.onProgress(h,a,o),a===o&&(r=!1,s.onLoad!==void 0&&s.onLoad())},this.itemError=function(h){s.onError!==void 0&&s.onError(h)},this.resolveURL=function(h){return c?c(h):h},this.setURLModifier=function(h){return c=h,this},this.addHandler=function(h,u){return l.push(h,u),this},this.removeHandler=function(h){let u=l.indexOf(h);return u!==-1&&l.splice(u,2),this},this.getHandler=function(h){for(let u=0,f=l.length;u<f;u+=2){let d=l[u],g=l[u+1];if(d.global&&(d.lastIndex=0),d.test(h))return g}return null},this.abort=function(){return this.abortController.abort(),this.abortController=new AbortController,this}}},cp=new Yo,Zo=class{constructor(t){this.manager=t!==void 0?t:cp,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={}}load(){}loadAsync(t,e){let n=this;return new Promise(function(s,r){n.load(t,s,e,r)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}abort(){return this}};Zo.DEFAULT_MATERIAL_NAME="__DEFAULT";var Jo=class extends na{constructor(t=-1,e=1,n=1,s=-1,r=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=t,this.right=e,this.top=n,this.bottom=s,this.near=r,this.far=a,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.left=t.left,this.right=t.right,this.top=t.top,this.bottom=t.bottom,this.near=t.near,this.far=t.far,this.zoom=t.zoom,this.view=t.view===null?null:Object.assign({},t.view),this}setViewOffset(t,e,n,s,r,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=(this.right-this.left)/(2*this.zoom),e=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,s=(this.top+this.bottom)/2,r=n-t,a=n+t,o=s+e,c=s-e;if(this.view!==null&&this.view.enabled){let l=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=l*this.view.offsetX,a=r+l*this.view.width,o-=h*this.view.offsetY,c=o-h*this.view.height}this.projectionMatrix.makeOrthographic(r,a,o,c,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.zoom=this.zoom,e.object.left=this.left,e.object.right=this.right,e.object.top=this.top,e.object.bottom=this.bottom,e.object.near=this.near,e.object.far=this.far,this.view!==null&&(e.object.view=Object.assign({},this.view)),e}};var yi=class extends Ee{constructor(){super(),this.isInstancedBufferGeometry=!0,this.type="InstancedBufferGeometry",this.instanceCount=1/0}copy(t){return super.copy(t),this.instanceCount=t.instanceCount,this}toJSON(){let t=super.toJSON();return t.instanceCount=this.instanceCount,t.isInstancedBufferGeometry=!0,t}};var $o=class extends Ge{constructor(t=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=t}};var Wh="\\[\\]\\.:\\/",m1=new RegExp("["+Wh+"]","g"),Xh="[^"+Wh+"]",g1="[^"+Wh.replace("\\.","")+"]",x1=/((?:WC+[\/:])*)/.source.replace("WC",Xh),v1=/(WCOD+)?/.source.replace("WCOD",g1),y1=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",Xh),_1=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",Xh),M1=new RegExp("^"+x1+v1+y1+_1+"$"),b1=["material","materials","bones","map"],wh=class{constructor(t,e,n){let s=n||_e.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,s)}getValue(t,e){this.bind();let n=this._targetGroup.nCachedObjects_,s=this._bindings[n];s!==void 0&&s.getValue(t,e)}setValue(t,e){let n=this._bindings;for(let s=this._targetGroup.nCachedObjects_,r=n.length;s!==r;++s)n[s].setValue(t,e)}bind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].bind()}unbind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].unbind()}},_e=class i{constructor(t,e,n){this.path=e,this.parsedPath=n||i.parseTrackName(e),this.node=i.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,n){return t&&t.isAnimationObjectGroup?new i.Composite(t,e,n):new i(t,e,n)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(m1,"")}static parseTrackName(t){let e=M1.exec(t);if(e===null)throw new Error("PropertyBinding: Cannot parse trackName: "+t);let n={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},s=n.nodeName&&n.nodeName.lastIndexOf(".");if(s!==void 0&&s!==-1){let r=n.nodeName.substring(s+1);b1.indexOf(r)!==-1&&(n.nodeName=n.nodeName.substring(0,s),n.objectName=r)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("PropertyBinding: can not parse propertyName from trackName: "+t);return n}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){let n=t.skeleton.getBoneByName(e);if(n!==void 0)return n}if(t.children){let n=function(r){for(let a=0;a<r.length;a++){let o=r[a];if(o.name===e||o.uuid===e)return o;let c=n(o.children);if(c)return c}return null},s=n(t.children);if(s)return s}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)t[e++]=n[s]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=t[e++]}_setValue_array_setNeedsUpdate(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node,e=this.parsedPath,n=e.objectName,s=e.propertyName,r=e.propertyIndex;if(t||(t=i.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){console.warn("THREE.PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let l=e.objectIndex;switch(n){case"materials":if(!t.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){console.error("THREE.PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){console.error("THREE.PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let h=0;h<t.length;h++)if(t[h].name===l){l=h;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){console.error("THREE.PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[n]===void 0){console.error("THREE.PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[n]}if(l!==void 0){if(t[l]===void 0){console.error("THREE.PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[l]}}let a=t[s];if(a===void 0){let l=e.nodeName;console.error("THREE.PropertyBinding: Trying to update property for track: "+l+"."+s+" but it wasn't found.",t);return}let o=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?o=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(o=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(r!==void 0){if(s==="morphTargetInfluences"){if(!t.geometry){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[r]!==void 0&&(r=t.morphTargetDictionary[r])}c=this.BindingType.ArrayElement,this.resolvedProperty=a,this.propertyIndex=r}else a.fromArray!==void 0&&a.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=a):Array.isArray(a)?(c=this.BindingType.EntireArray,this.resolvedProperty=a):this.propertyName=s;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][o]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};_e.Composite=wh;_e.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};_e.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};_e.prototype.GetterByBindingType=[_e.prototype._getValue_direct,_e.prototype._getValue_array,_e.prototype._getValue_arrayElement,_e.prototype._getValue_toArray];_e.prototype.SetterByBindingTypeAndVersioning=[[_e.prototype._setValue_direct,_e.prototype._setValue_direct_setNeedsUpdate,_e.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[_e.prototype._setValue_array,_e.prototype._setValue_array_setNeedsUpdate,_e.prototype._setValue_array_setMatrixWorldNeedsUpdate],[_e.prototype._setValue_arrayElement,_e.prototype._setValue_arrayElement_setNeedsUpdate,_e.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[_e.prototype._setValue_fromArray,_e.prototype._setValue_fromArray_setNeedsUpdate,_e.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var xb=new Float32Array(1);var _i=class extends hr{constructor(t,e,n=1){super(t,e),this.isInstancedInterleavedBuffer=!0,this.meshPerAttribute=n}copy(t){return super.copy(t),this.meshPerAttribute=t.meshPerAttribute,this}clone(t){let e=super.clone(t);return e.meshPerAttribute=this.meshPerAttribute,e}toJSON(t){let e=super.toJSON(t);return e.isInstancedInterleavedBuffer=!0,e.meshPerAttribute=this.meshPerAttribute,e}};function qh(i,t,e,n){let s=w1(n);switch(e){case Fh:return i*t;case Nh:return i*t/s.components*s.byteLength;case hc:return i*t/s.components*s.byteLength;case Oh:return i*t*2/s.components*s.byteLength;case uc:return i*t*2/s.components*s.byteLength;case kh:return i*t*3/s.components*s.byteLength;case on:return i*t*4/s.components*s.byteLength;case fc:return i*t*4/s.components*s.byteLength;case da:case pa:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*8;case ma:case ga:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case pc:case gc:return Math.max(i,16)*Math.max(t,8)/4;case dc:case mc:return Math.max(i,8)*Math.max(t,8)/2;case xc:case vc:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*8;case yc:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case _c:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case Mc:return Math.floor((i+4)/5)*Math.floor((t+3)/4)*16;case bc:return Math.floor((i+4)/5)*Math.floor((t+4)/5)*16;case wc:return Math.floor((i+5)/6)*Math.floor((t+4)/5)*16;case Sc:return Math.floor((i+5)/6)*Math.floor((t+5)/6)*16;case Tc:return Math.floor((i+7)/8)*Math.floor((t+4)/5)*16;case Ac:return Math.floor((i+7)/8)*Math.floor((t+5)/6)*16;case Ec:return Math.floor((i+7)/8)*Math.floor((t+7)/8)*16;case Cc:return Math.floor((i+9)/10)*Math.floor((t+4)/5)*16;case Rc:return Math.floor((i+9)/10)*Math.floor((t+5)/6)*16;case Ic:return Math.floor((i+9)/10)*Math.floor((t+7)/8)*16;case Pc:return Math.floor((i+9)/10)*Math.floor((t+9)/10)*16;case Lc:return Math.floor((i+11)/12)*Math.floor((t+9)/10)*16;case Dc:return Math.floor((i+11)/12)*Math.floor((t+11)/12)*16;case Uc:case zc:case Fc:return Math.ceil(i/4)*Math.ceil(t/4)*16;case kc:case Nc:return Math.ceil(i/4)*Math.ceil(t/4)*8;case Oc:case Bc:return Math.ceil(i/4)*Math.ceil(t/4)*16}throw new Error(`Unable to determine texture byte length for ${e} format.`)}function w1(i){switch(i){case In:case Lh:return{byteLength:1,components:1};case ur:case Dh:case fr:return{byteLength:2,components:1};case cc:case lc:return{byteLength:2,components:4};case qi:case oc:case ni:return{byteLength:4,components:1};case Uh:case zh:return{byteLength:4,components:3}}throw new Error(`Unknown texture type ${i}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"180"}}));typeof window<"u"&&(window.__THREE__?console.warn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="180");/**
 * @license
 * Copyright 2010-2025 Three.js Authors
 * SPDX-License-Identifier: MIT
 */function Lp(){let i=null,t=!1,e=null,n=null;function s(r,a){e(r,a),n=i.requestAnimationFrame(s)}return{start:function(){t!==!0&&e!==null&&(n=i.requestAnimationFrame(s),t=!0)},stop:function(){i.cancelAnimationFrame(n),t=!1},setAnimationLoop:function(r){e=r},setContext:function(r){i=r}}}function T1(i){let t=new WeakMap;function e(o,c){let l=o.array,h=o.usage,u=l.byteLength,f=i.createBuffer();i.bindBuffer(c,f),i.bufferData(c,l,h),o.onUploadCallback();let d;if(l instanceof Float32Array)d=i.FLOAT;else if(typeof Float16Array<"u"&&l instanceof Float16Array)d=i.HALF_FLOAT;else if(l instanceof Uint16Array)o.isFloat16BufferAttribute?d=i.HALF_FLOAT:d=i.UNSIGNED_SHORT;else if(l instanceof Int16Array)d=i.SHORT;else if(l instanceof Uint32Array)d=i.UNSIGNED_INT;else if(l instanceof Int32Array)d=i.INT;else if(l instanceof Int8Array)d=i.BYTE;else if(l instanceof Uint8Array)d=i.UNSIGNED_BYTE;else if(l instanceof Uint8ClampedArray)d=i.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+l);return{buffer:f,type:d,bytesPerElement:l.BYTES_PER_ELEMENT,version:o.version,size:u}}function n(o,c,l){let h=c.array,u=c.updateRanges;if(i.bindBuffer(l,o),u.length===0)i.bufferSubData(l,0,h);else{u.sort((d,g)=>d.start-g.start);let f=0;for(let d=1;d<u.length;d++){let g=u[f],x=u[d];x.start<=g.start+g.count+1?g.count=Math.max(g.count,x.start+x.count-g.start):(++f,u[f]=x)}u.length=f+1;for(let d=0,g=u.length;d<g;d++){let x=u[d];i.bufferSubData(l,x.start*h.BYTES_PER_ELEMENT,h,x.start,x.count)}c.clearUpdateRanges()}c.onUploadCallback()}function s(o){return o.isInterleavedBufferAttribute&&(o=o.data),t.get(o)}function r(o){o.isInterleavedBufferAttribute&&(o=o.data);let c=t.get(o);c&&(i.deleteBuffer(c.buffer),t.delete(o))}function a(o,c){if(o.isInterleavedBufferAttribute&&(o=o.data),o.isGLBufferAttribute){let h=t.get(o);(!h||h.version<o.version)&&t.set(o,{buffer:o.buffer,type:o.type,bytesPerElement:o.elementSize,version:o.version});return}let l=t.get(o);if(l===void 0)t.set(o,e(o,c));else if(l.version<o.version){if(l.size!==o.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(l.buffer,o,c),l.version=o.version}}return{get:s,remove:r,update:a}}var A1=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,E1=`#ifdef USE_ALPHAHASH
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
#endif`,C1=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,R1=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,I1=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,P1=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,L1=`#ifdef USE_AOMAP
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
#endif`,D1=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,U1=`#ifdef USE_BATCHING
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
#endif`,z1=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,F1=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,k1=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,N1=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,O1=`#ifdef USE_IRIDESCENCE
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
#endif`,B1=`#ifdef USE_BUMPMAP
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
#endif`,V1=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,H1=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,G1=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,W1=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,X1=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,q1=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,Y1=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,Z1=`#if defined( USE_COLOR_ALPHA )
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
#endif`,J1=`#define PI 3.141592653589793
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
} // validated`,$1=`#ifdef ENVMAP_TYPE_CUBE_UV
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
#endif`,K1=`vec3 transformedNormal = objectNormal;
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
#endif`,j1=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,Q1=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,tg=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,eg=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,ng="gl_FragColor = linearToOutputTexel( gl_FragColor );",ig=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,sg=`#ifdef USE_ENVMAP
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
#endif`,rg=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`,ag=`#ifdef USE_ENVMAP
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
#endif`,og=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,cg=`#ifdef USE_ENVMAP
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
#endif`,lg=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,hg=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,ug=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,fg=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,dg=`#ifdef USE_GRADIENTMAP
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
}`,pg=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,mg=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,gg=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,xg=`uniform bool receiveShadow;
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
#endif`,vg=`#ifdef USE_ENVMAP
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
#endif`,yg=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,_g=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,Mg=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,bg=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,wg=`PhysicalMaterial material;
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
#endif`,Sg=`struct PhysicalMaterial {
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
}`,Tg=`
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
#endif`,Ag=`#if defined( RE_IndirectDiffuse )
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
#endif`,Eg=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,Cg=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,Rg=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Ig=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Pg=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,Lg=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,Dg=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,Ug=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,zg=`#if defined( USE_POINTS_UV )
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
#endif`,Fg=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,kg=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Ng=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,Og=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,Bg=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Vg=`#ifdef USE_MORPHTARGETS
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
#endif`,Hg=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Gg=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,Wg=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,Xg=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,qg=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Yg=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,Zg=`#ifdef USE_NORMALMAP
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
#endif`,Jg=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,$g=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,Kg=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,jg=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Qg=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,tx=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,ex=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,nx=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,ix=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,sx=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,rx=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,ax=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,ox=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,cx=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,lx=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,hx=`float getShadowMask() {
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
}`,ux=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,fx=`#ifdef USE_SKINNING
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
#endif`,dx=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,px=`#ifdef USE_SKINNING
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
#endif`,mx=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,gx=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,xx=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,vx=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,yx=`#ifdef USE_TRANSMISSION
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
#endif`,_x=`#ifdef USE_TRANSMISSION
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
#endif`,Mx=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,bx=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,wx=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Sx=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,Tx=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,Ax=`uniform sampler2D t2D;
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
}`,Ex=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Cx=`#ifdef ENVMAP_TYPE_CUBE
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
}`,Rx=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Ix=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Px=`#include <common>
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
}`,Lx=`#if DEPTH_PACKING == 3200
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
}`,Dx=`#define DISTANCE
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
}`,Ux=`#define DISTANCE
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
}`,zx=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,Fx=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,kx=`uniform float scale;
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
}`,Nx=`uniform vec3 diffuse;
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
}`,Ox=`#include <common>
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
}`,Bx=`uniform vec3 diffuse;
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
}`,Vx=`#define LAMBERT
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
}`,Hx=`#define LAMBERT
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
}`,Gx=`#define MATCAP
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
}`,Wx=`#define MATCAP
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
}`,Xx=`#define NORMAL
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
}`,qx=`#define NORMAL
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
}`,Yx=`#define PHONG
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
}`,Zx=`#define PHONG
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
}`,Jx=`#define STANDARD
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
}`,$x=`#define STANDARD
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
}`,Kx=`#define TOON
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
}`,jx=`#define TOON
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
}`,Qx=`uniform float size;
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
}`,tv=`uniform vec3 diffuse;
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
}`,ev=`#include <common>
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
}`,nv=`uniform vec3 color;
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
}`,iv=`uniform float rotation;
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
}`,sv=`uniform vec3 diffuse;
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
}`,Kt={alphahash_fragment:A1,alphahash_pars_fragment:E1,alphamap_fragment:C1,alphamap_pars_fragment:R1,alphatest_fragment:I1,alphatest_pars_fragment:P1,aomap_fragment:L1,aomap_pars_fragment:D1,batching_pars_vertex:U1,batching_vertex:z1,begin_vertex:F1,beginnormal_vertex:k1,bsdfs:N1,iridescence_fragment:O1,bumpmap_pars_fragment:B1,clipping_planes_fragment:V1,clipping_planes_pars_fragment:H1,clipping_planes_pars_vertex:G1,clipping_planes_vertex:W1,color_fragment:X1,color_pars_fragment:q1,color_pars_vertex:Y1,color_vertex:Z1,common:J1,cube_uv_reflection_fragment:$1,defaultnormal_vertex:K1,displacementmap_pars_vertex:j1,displacementmap_vertex:Q1,emissivemap_fragment:tg,emissivemap_pars_fragment:eg,colorspace_fragment:ng,colorspace_pars_fragment:ig,envmap_fragment:sg,envmap_common_pars_fragment:rg,envmap_pars_fragment:ag,envmap_pars_vertex:og,envmap_physical_pars_fragment:vg,envmap_vertex:cg,fog_vertex:lg,fog_pars_vertex:hg,fog_fragment:ug,fog_pars_fragment:fg,gradientmap_pars_fragment:dg,lightmap_pars_fragment:pg,lights_lambert_fragment:mg,lights_lambert_pars_fragment:gg,lights_pars_begin:xg,lights_toon_fragment:yg,lights_toon_pars_fragment:_g,lights_phong_fragment:Mg,lights_phong_pars_fragment:bg,lights_physical_fragment:wg,lights_physical_pars_fragment:Sg,lights_fragment_begin:Tg,lights_fragment_maps:Ag,lights_fragment_end:Eg,logdepthbuf_fragment:Cg,logdepthbuf_pars_fragment:Rg,logdepthbuf_pars_vertex:Ig,logdepthbuf_vertex:Pg,map_fragment:Lg,map_pars_fragment:Dg,map_particle_fragment:Ug,map_particle_pars_fragment:zg,metalnessmap_fragment:Fg,metalnessmap_pars_fragment:kg,morphinstance_vertex:Ng,morphcolor_vertex:Og,morphnormal_vertex:Bg,morphtarget_pars_vertex:Vg,morphtarget_vertex:Hg,normal_fragment_begin:Gg,normal_fragment_maps:Wg,normal_pars_fragment:Xg,normal_pars_vertex:qg,normal_vertex:Yg,normalmap_pars_fragment:Zg,clearcoat_normal_fragment_begin:Jg,clearcoat_normal_fragment_maps:$g,clearcoat_pars_fragment:Kg,iridescence_pars_fragment:jg,opaque_fragment:Qg,packing:tx,premultiplied_alpha_fragment:ex,project_vertex:nx,dithering_fragment:ix,dithering_pars_fragment:sx,roughnessmap_fragment:rx,roughnessmap_pars_fragment:ax,shadowmap_pars_fragment:ox,shadowmap_pars_vertex:cx,shadowmap_vertex:lx,shadowmask_pars_fragment:hx,skinbase_vertex:ux,skinning_pars_vertex:fx,skinning_vertex:dx,skinnormal_vertex:px,specularmap_fragment:mx,specularmap_pars_fragment:gx,tonemapping_fragment:xx,tonemapping_pars_fragment:vx,transmission_fragment:yx,transmission_pars_fragment:_x,uv_pars_fragment:Mx,uv_pars_vertex:bx,uv_vertex:wx,worldpos_vertex:Sx,background_vert:Tx,background_frag:Ax,backgroundCube_vert:Ex,backgroundCube_frag:Cx,cube_vert:Rx,cube_frag:Ix,depth_vert:Px,depth_frag:Lx,distanceRGBA_vert:Dx,distanceRGBA_frag:Ux,equirect_vert:zx,equirect_frag:Fx,linedashed_vert:kx,linedashed_frag:Nx,meshbasic_vert:Ox,meshbasic_frag:Bx,meshlambert_vert:Vx,meshlambert_frag:Hx,meshmatcap_vert:Gx,meshmatcap_frag:Wx,meshnormal_vert:Xx,meshnormal_frag:qx,meshphong_vert:Yx,meshphong_frag:Zx,meshphysical_vert:Jx,meshphysical_frag:$x,meshtoon_vert:Kx,meshtoon_frag:jx,points_vert:Qx,points_frag:tv,shadow_vert:ev,shadow_frag:nv,sprite_vert:iv,sprite_frag:sv},wt={common:{diffuse:{value:new Qt(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Jt},alphaMap:{value:null},alphaMapTransform:{value:new Jt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Jt}},envmap:{envMap:{value:null},envMapRotation:{value:new Jt},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Jt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Jt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Jt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Jt},normalScale:{value:new jt(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Jt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Jt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Jt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Jt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Qt(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new Qt(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Jt},alphaTest:{value:0},uvTransform:{value:new Jt}},sprite:{diffuse:{value:new Qt(16777215)},opacity:{value:1},center:{value:new jt(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Jt},alphaMap:{value:null},alphaMapTransform:{value:new Jt},alphaTest:{value:0}}},ii={basic:{uniforms:qe([wt.common,wt.specularmap,wt.envmap,wt.aomap,wt.lightmap,wt.fog]),vertexShader:Kt.meshbasic_vert,fragmentShader:Kt.meshbasic_frag},lambert:{uniforms:qe([wt.common,wt.specularmap,wt.envmap,wt.aomap,wt.lightmap,wt.emissivemap,wt.bumpmap,wt.normalmap,wt.displacementmap,wt.fog,wt.lights,{emissive:{value:new Qt(0)}}]),vertexShader:Kt.meshlambert_vert,fragmentShader:Kt.meshlambert_frag},phong:{uniforms:qe([wt.common,wt.specularmap,wt.envmap,wt.aomap,wt.lightmap,wt.emissivemap,wt.bumpmap,wt.normalmap,wt.displacementmap,wt.fog,wt.lights,{emissive:{value:new Qt(0)},specular:{value:new Qt(1118481)},shininess:{value:30}}]),vertexShader:Kt.meshphong_vert,fragmentShader:Kt.meshphong_frag},standard:{uniforms:qe([wt.common,wt.envmap,wt.aomap,wt.lightmap,wt.emissivemap,wt.bumpmap,wt.normalmap,wt.displacementmap,wt.roughnessmap,wt.metalnessmap,wt.fog,wt.lights,{emissive:{value:new Qt(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Kt.meshphysical_vert,fragmentShader:Kt.meshphysical_frag},toon:{uniforms:qe([wt.common,wt.aomap,wt.lightmap,wt.emissivemap,wt.bumpmap,wt.normalmap,wt.displacementmap,wt.gradientmap,wt.fog,wt.lights,{emissive:{value:new Qt(0)}}]),vertexShader:Kt.meshtoon_vert,fragmentShader:Kt.meshtoon_frag},matcap:{uniforms:qe([wt.common,wt.bumpmap,wt.normalmap,wt.displacementmap,wt.fog,{matcap:{value:null}}]),vertexShader:Kt.meshmatcap_vert,fragmentShader:Kt.meshmatcap_frag},points:{uniforms:qe([wt.points,wt.fog]),vertexShader:Kt.points_vert,fragmentShader:Kt.points_frag},dashed:{uniforms:qe([wt.common,wt.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Kt.linedashed_vert,fragmentShader:Kt.linedashed_frag},depth:{uniforms:qe([wt.common,wt.displacementmap]),vertexShader:Kt.depth_vert,fragmentShader:Kt.depth_frag},normal:{uniforms:qe([wt.common,wt.bumpmap,wt.normalmap,wt.displacementmap,{opacity:{value:1}}]),vertexShader:Kt.meshnormal_vert,fragmentShader:Kt.meshnormal_frag},sprite:{uniforms:qe([wt.sprite,wt.fog]),vertexShader:Kt.sprite_vert,fragmentShader:Kt.sprite_frag},background:{uniforms:{uvTransform:{value:new Jt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Kt.background_vert,fragmentShader:Kt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Jt}},vertexShader:Kt.backgroundCube_vert,fragmentShader:Kt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Kt.cube_vert,fragmentShader:Kt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Kt.equirect_vert,fragmentShader:Kt.equirect_frag},distanceRGBA:{uniforms:qe([wt.common,wt.displacementmap,{referencePosition:{value:new V},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Kt.distanceRGBA_vert,fragmentShader:Kt.distanceRGBA_frag},shadow:{uniforms:qe([wt.lights,wt.fog,{color:{value:new Qt(0)},opacity:{value:1}}]),vertexShader:Kt.shadow_vert,fragmentShader:Kt.shadow_frag}};ii.physical={uniforms:qe([ii.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Jt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Jt},clearcoatNormalScale:{value:new jt(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Jt},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Jt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Jt},sheen:{value:0},sheenColor:{value:new Qt(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Jt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Jt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Jt},transmissionSamplerSize:{value:new jt},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Jt},attenuationDistance:{value:0},attenuationColor:{value:new Qt(0)},specularColor:{value:new Qt(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Jt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Jt},anisotropyVector:{value:new jt},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Jt}}]),vertexShader:Kt.meshphysical_vert,fragmentShader:Kt.meshphysical_frag};var Vc={r:0,b:0,g:0},vs=new Cn,rv=new Pe;function av(i,t,e,n,s,r,a){let o=new Qt(0),c=r===!0?0:1,l,h,u=null,f=0,d=null;function g(y){let v=y.isScene===!0?y.background:null;return v&&v.isTexture&&(v=(y.backgroundBlurriness>0?e:t).get(v)),v}function x(y){let v=!1,w=g(y);w===null?p(o,c):w&&w.isColor&&(p(w,1),v=!0);let S=i.xr.getEnvironmentBlendMode();S==="additive"?n.buffers.color.setClear(0,0,0,1,a):S==="alpha-blend"&&n.buffers.color.setClear(0,0,0,0,a),(i.autoClear||v)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),i.clear(i.autoClearColor,i.autoClearDepth,i.autoClearStencil))}function m(y,v){let w=g(v);w&&(w.isCubeTexture||w.mapping===ua)?(h===void 0&&(h=new de(new cr(1,1,1),new ge({name:"BackgroundCubeMaterial",uniforms:xs(ii.backgroundCube.uniforms),vertexShader:ii.backgroundCube.vertexShader,fragmentShader:ii.backgroundCube.fragmentShader,side:Ke,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),h.geometry.deleteAttribute("normal"),h.geometry.deleteAttribute("uv"),h.onBeforeRender=function(S,A,R){this.matrixWorld.copyPosition(R.matrixWorld)},Object.defineProperty(h.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),s.update(h)),vs.copy(v.backgroundRotation),vs.x*=-1,vs.y*=-1,vs.z*=-1,w.isCubeTexture&&w.isRenderTargetTexture===!1&&(vs.y*=-1,vs.z*=-1),h.material.uniforms.envMap.value=w,h.material.uniforms.flipEnvMap.value=w.isCubeTexture&&w.isRenderTargetTexture===!1?-1:1,h.material.uniforms.backgroundBlurriness.value=v.backgroundBlurriness,h.material.uniforms.backgroundIntensity.value=v.backgroundIntensity,h.material.uniforms.backgroundRotation.value.setFromMatrix4(rv.makeRotationFromEuler(vs)),h.material.toneMapped=se.getTransfer(w.colorSpace)!==ue,(u!==w||f!==w.version||d!==i.toneMapping)&&(h.material.needsUpdate=!0,u=w,f=w.version,d=i.toneMapping),h.layers.enableAll(),y.unshift(h,h.geometry,h.material,0,0,null)):w&&w.isTexture&&(l===void 0&&(l=new de(new vi(2,2),new ge({name:"BackgroundMaterial",uniforms:xs(ii.background.uniforms),vertexShader:ii.background.vertexShader,fragmentShader:ii.background.fragmentShader,side:gi,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),s.update(l)),l.material.uniforms.t2D.value=w,l.material.uniforms.backgroundIntensity.value=v.backgroundIntensity,l.material.toneMapped=se.getTransfer(w.colorSpace)!==ue,w.matrixAutoUpdate===!0&&w.updateMatrix(),l.material.uniforms.uvTransform.value.copy(w.matrix),(u!==w||f!==w.version||d!==i.toneMapping)&&(l.material.needsUpdate=!0,u=w,f=w.version,d=i.toneMapping),l.layers.enableAll(),y.unshift(l,l.geometry,l.material,0,0,null))}function p(y,v){y.getRGB(Vc,Gh(i)),n.buffers.color.setClear(Vc.r,Vc.g,Vc.b,v,a)}function _(){h!==void 0&&(h.geometry.dispose(),h.material.dispose(),h=void 0),l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0)}return{getClearColor:function(){return o},setClearColor:function(y,v=1){o.set(y),c=v,p(o,c)},getClearAlpha:function(){return c},setClearAlpha:function(y){c=y,p(o,c)},render:x,addToRenderList:m,dispose:_}}function ov(i,t){let e=i.getParameter(i.MAX_VERTEX_ATTRIBS),n={},s=f(null),r=s,a=!1;function o(M,C,L,D,U){let F=!1,z=u(D,L,C);r!==z&&(r=z,l(r.object)),F=d(M,D,L,U),F&&g(M,D,L,U),U!==null&&t.update(U,i.ELEMENT_ARRAY_BUFFER),(F||a)&&(a=!1,v(M,C,L,D),U!==null&&i.bindBuffer(i.ELEMENT_ARRAY_BUFFER,t.get(U).buffer))}function c(){return i.createVertexArray()}function l(M){return i.bindVertexArray(M)}function h(M){return i.deleteVertexArray(M)}function u(M,C,L){let D=L.wireframe===!0,U=n[M.id];U===void 0&&(U={},n[M.id]=U);let F=U[C.id];F===void 0&&(F={},U[C.id]=F);let z=F[D];return z===void 0&&(z=f(c()),F[D]=z),z}function f(M){let C=[],L=[],D=[];for(let U=0;U<e;U++)C[U]=0,L[U]=0,D[U]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:C,enabledAttributes:L,attributeDivisors:D,object:M,attributes:{},index:null}}function d(M,C,L,D){let U=r.attributes,F=C.attributes,z=0,W=L.getAttributes();for(let N in W)if(W[N].location>=0){let it=U[N],vt=F[N];if(vt===void 0&&(N==="instanceMatrix"&&M.instanceMatrix&&(vt=M.instanceMatrix),N==="instanceColor"&&M.instanceColor&&(vt=M.instanceColor)),it===void 0||it.attribute!==vt||vt&&it.data!==vt.data)return!0;z++}return r.attributesNum!==z||r.index!==D}function g(M,C,L,D){let U={},F=C.attributes,z=0,W=L.getAttributes();for(let N in W)if(W[N].location>=0){let it=F[N];it===void 0&&(N==="instanceMatrix"&&M.instanceMatrix&&(it=M.instanceMatrix),N==="instanceColor"&&M.instanceColor&&(it=M.instanceColor));let vt={};vt.attribute=it,it&&it.data&&(vt.data=it.data),U[N]=vt,z++}r.attributes=U,r.attributesNum=z,r.index=D}function x(){let M=r.newAttributes;for(let C=0,L=M.length;C<L;C++)M[C]=0}function m(M){p(M,0)}function p(M,C){let L=r.newAttributes,D=r.enabledAttributes,U=r.attributeDivisors;L[M]=1,D[M]===0&&(i.enableVertexAttribArray(M),D[M]=1),U[M]!==C&&(i.vertexAttribDivisor(M,C),U[M]=C)}function _(){let M=r.newAttributes,C=r.enabledAttributes;for(let L=0,D=C.length;L<D;L++)C[L]!==M[L]&&(i.disableVertexAttribArray(L),C[L]=0)}function y(M,C,L,D,U,F,z){z===!0?i.vertexAttribIPointer(M,C,L,U,F):i.vertexAttribPointer(M,C,L,D,U,F)}function v(M,C,L,D){x();let U=D.attributes,F=L.getAttributes(),z=C.defaultAttributeValues;for(let W in F){let N=F[W];if(N.location>=0){let X=U[W];if(X===void 0&&(W==="instanceMatrix"&&M.instanceMatrix&&(X=M.instanceMatrix),W==="instanceColor"&&M.instanceColor&&(X=M.instanceColor)),X!==void 0){let it=X.normalized,vt=X.itemSize,St=t.get(X);if(St===void 0)continue;let Rt=St.buffer,Xt=St.type,Nt=St.bytesPerElement,$=Xt===i.INT||Xt===i.UNSIGNED_INT||X.gpuType===oc;if(X.isInterleavedBufferAttribute){let rt=X.data,q=rt.stride,Q=X.offset;if(rt.isInstancedInterleavedBuffer){for(let st=0;st<N.locationSize;st++)p(N.location+st,rt.meshPerAttribute);M.isInstancedMesh!==!0&&D._maxInstanceCount===void 0&&(D._maxInstanceCount=rt.meshPerAttribute*rt.count)}else for(let st=0;st<N.locationSize;st++)m(N.location+st);i.bindBuffer(i.ARRAY_BUFFER,Rt);for(let st=0;st<N.locationSize;st++)y(N.location+st,vt/N.locationSize,Xt,it,q*Nt,(Q+vt/N.locationSize*st)*Nt,$)}else{if(X.isInstancedBufferAttribute){for(let rt=0;rt<N.locationSize;rt++)p(N.location+rt,X.meshPerAttribute);M.isInstancedMesh!==!0&&D._maxInstanceCount===void 0&&(D._maxInstanceCount=X.meshPerAttribute*X.count)}else for(let rt=0;rt<N.locationSize;rt++)m(N.location+rt);i.bindBuffer(i.ARRAY_BUFFER,Rt);for(let rt=0;rt<N.locationSize;rt++)y(N.location+rt,vt/N.locationSize,Xt,it,vt*Nt,vt/N.locationSize*rt*Nt,$)}}else if(z!==void 0){let it=z[W];if(it!==void 0)switch(it.length){case 2:i.vertexAttrib2fv(N.location,it);break;case 3:i.vertexAttrib3fv(N.location,it);break;case 4:i.vertexAttrib4fv(N.location,it);break;default:i.vertexAttrib1fv(N.location,it)}}}}_()}function w(){R();for(let M in n){let C=n[M];for(let L in C){let D=C[L];for(let U in D)h(D[U].object),delete D[U];delete C[L]}delete n[M]}}function S(M){if(n[M.id]===void 0)return;let C=n[M.id];for(let L in C){let D=C[L];for(let U in D)h(D[U].object),delete D[U];delete C[L]}delete n[M.id]}function A(M){for(let C in n){let L=n[C];if(L[M.id]===void 0)continue;let D=L[M.id];for(let U in D)h(D[U].object),delete D[U];delete L[M.id]}}function R(){b(),a=!0,r!==s&&(r=s,l(r.object))}function b(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:o,reset:R,resetDefaultState:b,dispose:w,releaseStatesOfGeometry:S,releaseStatesOfProgram:A,initAttributes:x,enableAttribute:m,disableUnusedAttributes:_}}function cv(i,t,e){let n;function s(l){n=l}function r(l,h){i.drawArrays(n,l,h),e.update(h,n,1)}function a(l,h,u){u!==0&&(i.drawArraysInstanced(n,l,h,u),e.update(h,n,u))}function o(l,h,u){if(u===0)return;t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,l,0,h,0,u);let d=0;for(let g=0;g<u;g++)d+=h[g];e.update(d,n,1)}function c(l,h,u,f){if(u===0)return;let d=t.get("WEBGL_multi_draw");if(d===null)for(let g=0;g<l.length;g++)a(l[g],h[g],f[g]);else{d.multiDrawArraysInstancedWEBGL(n,l,0,h,0,f,0,u);let g=0;for(let x=0;x<u;x++)g+=h[x]*f[x];e.update(g,n,1)}}this.setMode=s,this.render=r,this.renderInstances=a,this.renderMultiDraw=o,this.renderMultiDrawInstances=c}function lv(i,t,e,n){let s;function r(){if(s!==void 0)return s;if(t.has("EXT_texture_filter_anisotropic")===!0){let A=t.get("EXT_texture_filter_anisotropic");s=i.getParameter(A.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function a(A){return!(A!==on&&n.convert(A)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_FORMAT))}function o(A){let R=A===fr&&(t.has("EXT_color_buffer_half_float")||t.has("EXT_color_buffer_float"));return!(A!==In&&n.convert(A)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_TYPE)&&A!==ni&&!R)}function c(A){if(A==="highp"){if(i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.HIGH_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.HIGH_FLOAT).precision>0)return"highp";A="mediump"}return A==="mediump"&&i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.MEDIUM_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let l=e.precision!==void 0?e.precision:"highp",h=c(l);h!==l&&(console.warn("THREE.WebGLRenderer:",l,"not supported, using",h,"instead."),l=h);let u=e.logarithmicDepthBuffer===!0,f=e.reversedDepthBuffer===!0&&t.has("EXT_clip_control"),d=i.getParameter(i.MAX_TEXTURE_IMAGE_UNITS),g=i.getParameter(i.MAX_VERTEX_TEXTURE_IMAGE_UNITS),x=i.getParameter(i.MAX_TEXTURE_SIZE),m=i.getParameter(i.MAX_CUBE_MAP_TEXTURE_SIZE),p=i.getParameter(i.MAX_VERTEX_ATTRIBS),_=i.getParameter(i.MAX_VERTEX_UNIFORM_VECTORS),y=i.getParameter(i.MAX_VARYING_VECTORS),v=i.getParameter(i.MAX_FRAGMENT_UNIFORM_VECTORS),w=g>0,S=i.getParameter(i.MAX_SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:c,textureFormatReadable:a,textureTypeReadable:o,precision:l,logarithmicDepthBuffer:u,reversedDepthBuffer:f,maxTextures:d,maxVertexTextures:g,maxTextureSize:x,maxCubemapSize:m,maxAttributes:p,maxVertexUniforms:_,maxVaryings:y,maxFragmentUniforms:v,vertexTextures:w,maxSamples:S}}function hv(i){let t=this,e=null,n=0,s=!1,r=!1,a=new jn,o=new Jt,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(u,f){let d=u.length!==0||f||n!==0||s;return s=f,n=u.length,d},this.beginShadows=function(){r=!0,h(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(u,f){e=h(u,f,0)},this.setState=function(u,f,d){let g=u.clippingPlanes,x=u.clipIntersection,m=u.clipShadows,p=i.get(u);if(!s||g===null||g.length===0||r&&!m)r?h(null):l();else{let _=r?0:n,y=_*4,v=p.clippingState||null;c.value=v,v=h(g,f,y,d);for(let w=0;w!==y;++w)v[w]=e[w];p.clippingState=v,this.numIntersection=x?this.numPlanes:0,this.numPlanes+=_}};function l(){c.value!==e&&(c.value=e,c.needsUpdate=n>0),t.numPlanes=n,t.numIntersection=0}function h(u,f,d,g){let x=u!==null?u.length:0,m=null;if(x!==0){if(m=c.value,g!==!0||m===null){let p=d+x*4,_=f.matrixWorldInverse;o.getNormalMatrix(_),(m===null||m.length<p)&&(m=new Float32Array(p));for(let y=0,v=d;y!==x;++y,v+=4)a.copy(u[y]).applyMatrix4(_,o),a.normal.toArray(m,v),m[v+3]=a.constant}c.value=m,c.needsUpdate=!0}return t.numPlanes=x,t.numIntersection=0,m}}function uv(i){let t=new WeakMap;function e(a,o){return o===sc?a.mapping=ms:o===rc&&(a.mapping=gs),a}function n(a){if(a&&a.isTexture){let o=a.mapping;if(o===sc||o===rc)if(t.has(a)){let c=t.get(a).texture;return e(c,a.mapping)}else{let c=a.image;if(c&&c.height>0){let l=new Fo(c.height);return l.fromEquirectangularTexture(i,a),t.set(a,l),a.addEventListener("dispose",s),e(l.texture,a.mapping)}else return null}}return a}function s(a){let o=a.target;o.removeEventListener("dispose",s);let c=t.get(o);c!==void 0&&(t.delete(o),c.dispose())}function r(){t=new WeakMap}return{get:n,dispose:r}}var gr=4,lp=[.125,.215,.35,.446,.526,.582],Ms=20,Yh=new Jo,hp=new Qt,Zh=null,Jh=0,$h=0,Kh=!1,_s=(1+Math.sqrt(5))/2,mr=1/_s,up=[new V(-_s,mr,0),new V(_s,mr,0),new V(-mr,0,_s),new V(mr,0,_s),new V(0,_s,-mr),new V(0,_s,mr),new V(-1,1,-1),new V(1,1,-1),new V(-1,1,1),new V(1,1,1)],fv=new V,Wc=class{constructor(t){this._renderer=t,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(t,e=0,n=.1,s=100,r={}){let{size:a=256,position:o=fv}=r;Zh=this._renderer.getRenderTarget(),Jh=this._renderer.getActiveCubeFace(),$h=this._renderer.getActiveMipmapLevel(),Kh=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(a);let c=this._allocateTargets();return c.depthBuffer=!0,this._sceneToCubeUV(t,n,s,c,o),e>0&&this._blur(c,0,0,e),this._applyPMREM(c),this._cleanup(c),c}fromEquirectangular(t,e=null){return this._fromTexture(t,e)}fromCubemap(t,e=null){return this._fromTexture(t,e)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=pp(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=dp(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(t){this._lodMax=Math.floor(Math.log2(t)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let t=0;t<this._lodPlanes.length;t++)this._lodPlanes[t].dispose()}_cleanup(t){this._renderer.setRenderTarget(Zh,Jh,$h),this._renderer.xr.enabled=Kh,t.scissorTest=!1,Hc(t,0,0,t.width,t.height)}_fromTexture(t,e){t.mapping===ms||t.mapping===gs?this._setSize(t.image.length===0?16:t.image[0].width||t.image[0].image.width):this._setSize(t.image.width/4),Zh=this._renderer.getRenderTarget(),Jh=this._renderer.getActiveCubeFace(),$h=this._renderer.getActiveMipmapLevel(),Kh=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;let n=e||this._allocateTargets();return this._textureToCubeUV(t,n),this._applyPMREM(n),this._cleanup(n),n}_allocateTargets(){let t=3*Math.max(this._cubeSize,112),e=4*this._cubeSize,n={magFilter:$e,minFilter:$e,generateMipmaps:!1,type:fr,format:on,colorSpace:fs,depthBuffer:!1},s=fp(t,e,n);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==t||this._pingPongRenderTarget.height!==e){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=fp(t,e,n);let{_lodMax:r}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=dv(r)),this._blurMaterial=pv(r,t,e)}return s}_compileMaterial(t){let e=new de(this._lodPlanes[0],t);this._renderer.compile(e,Yh)}_sceneToCubeUV(t,e,n,s,r){let c=new Ge(90,1,e,n),l=[1,-1,1,1,1,1],h=[1,1,1,-1,-1,-1],u=this._renderer,f=u.autoClear,d=u.toneMapping;u.getClearColor(hp),u.toneMapping=bi,u.autoClear=!1,u.state.buffers.depth.getReversed()&&(u.setRenderTarget(s),u.clearDepth(),u.setRenderTarget(null));let x=new Kr({name:"PMREM.Background",side:Ke,depthWrite:!1,depthTest:!1}),m=new de(new cr,x),p=!1,_=t.background;_?_.isColor&&(x.color.copy(_),t.background=null,p=!0):(x.color.copy(hp),p=!0);for(let y=0;y<6;y++){let v=y%3;v===0?(c.up.set(0,l[y],0),c.position.set(r.x,r.y,r.z),c.lookAt(r.x+h[y],r.y,r.z)):v===1?(c.up.set(0,0,l[y]),c.position.set(r.x,r.y,r.z),c.lookAt(r.x,r.y+h[y],r.z)):(c.up.set(0,l[y],0),c.position.set(r.x,r.y,r.z),c.lookAt(r.x,r.y,r.z+h[y]));let w=this._cubeSize;Hc(s,v*w,y>2?w:0,w,w),u.setRenderTarget(s),p&&u.render(m,c),u.render(t,c)}m.geometry.dispose(),m.material.dispose(),u.toneMapping=d,u.autoClear=f,t.background=_}_textureToCubeUV(t,e){let n=this._renderer,s=t.mapping===ms||t.mapping===gs;s?(this._cubemapMaterial===null&&(this._cubemapMaterial=pp()),this._cubemapMaterial.uniforms.flipEnvMap.value=t.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=dp());let r=s?this._cubemapMaterial:this._equirectMaterial,a=new de(this._lodPlanes[0],r),o=r.uniforms;o.envMap.value=t;let c=this._cubeSize;Hc(e,0,0,3*c,2*c),n.setRenderTarget(e),n.render(a,Yh)}_applyPMREM(t){let e=this._renderer,n=e.autoClear;e.autoClear=!1;let s=this._lodPlanes.length;for(let r=1;r<s;r++){let a=Math.sqrt(this._sigmas[r]*this._sigmas[r]-this._sigmas[r-1]*this._sigmas[r-1]),o=up[(s-r-1)%up.length];this._blur(t,r-1,r,a,o)}e.autoClear=n}_blur(t,e,n,s,r){let a=this._pingPongRenderTarget;this._halfBlur(t,a,e,n,s,"latitudinal",r),this._halfBlur(a,t,n,n,s,"longitudinal",r)}_halfBlur(t,e,n,s,r,a,o){let c=this._renderer,l=this._blurMaterial;a!=="latitudinal"&&a!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");let h=3,u=new de(this._lodPlanes[s],l),f=l.uniforms,d=this._sizeLods[n]-1,g=isFinite(r)?Math.PI/(2*d):2*Math.PI/(2*Ms-1),x=r/g,m=isFinite(r)?1+Math.floor(h*x):Ms;m>Ms&&console.warn(`sigmaRadians, ${r}, is too large and will clip, as it requested ${m} samples when the maximum is set to ${Ms}`);let p=[],_=0;for(let A=0;A<Ms;++A){let R=A/x,b=Math.exp(-R*R/2);p.push(b),A===0?_+=b:A<m&&(_+=2*b)}for(let A=0;A<p.length;A++)p[A]=p[A]/_;f.envMap.value=t.texture,f.samples.value=m,f.weights.value=p,f.latitudinal.value=a==="latitudinal",o&&(f.poleAxis.value=o);let{_lodMax:y}=this;f.dTheta.value=g,f.mipInt.value=y-n;let v=this._sizeLods[s],w=3*v*(s>y-gr?s-y+gr:0),S=4*(this._cubeSize-v);Hc(e,w,S,3*v,2*v),c.setRenderTarget(e),c.render(u,Yh)}};function dv(i){let t=[],e=[],n=[],s=i,r=i-gr+1+lp.length;for(let a=0;a<r;a++){let o=Math.pow(2,s);e.push(o);let c=1/o;a>i-gr?c=lp[a-i+gr-1]:a===0&&(c=0),n.push(c);let l=1/(o-2),h=-l,u=1+l,f=[h,h,u,h,u,u,h,h,u,u,h,u],d=6,g=6,x=3,m=2,p=1,_=new Float32Array(x*g*d),y=new Float32Array(m*g*d),v=new Float32Array(p*g*d);for(let S=0;S<d;S++){let A=S%3*2/3-1,R=S>2?0:-1,b=[A,R,0,A+2/3,R,0,A+2/3,R+1,0,A,R,0,A+2/3,R+1,0,A,R+1,0];_.set(b,x*g*S),y.set(f,m*g*S);let M=[S,S,S,S,S,S];v.set(M,p*g*S)}let w=new Ee;w.setAttribute("position",new Te(_,x)),w.setAttribute("uv",new Te(y,m)),w.setAttribute("faceIndex",new Te(v,p)),t.push(w),s>gr&&s--}return{lodPlanes:t,sizeLods:e,sigmas:n}}function fp(i,t,e){let n=new Qn(i,t,e);return n.texture.mapping=ua,n.texture.name="PMREM.cubeUv",n.scissorTest=!0,n}function Hc(i,t,e,n,s){i.viewport.set(t,e,n,s),i.scissor.set(t,e,n,s)}function pv(i,t,e){let n=new Float32Array(Ms),s=new V(0,1,0);return new ge({name:"SphericalGaussianBlur",defines:{n:Ms,CUBEUV_TEXEL_WIDTH:1/t,CUBEUV_TEXEL_HEIGHT:1/e,CUBEUV_MAX_MIP:`${i}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:n},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:s}},vertexShader:ou(),fragmentShader:`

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
		`,blending:Mi,depthTest:!1,depthWrite:!1})}function dp(){return new ge({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:ou(),fragmentShader:`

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
		`,blending:Mi,depthTest:!1,depthWrite:!1})}function pp(){return new ge({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:ou(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:Mi,depthTest:!1,depthWrite:!1})}function ou(){return`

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
	`}function mv(i){let t=new WeakMap,e=null;function n(o){if(o&&o.isTexture){let c=o.mapping,l=c===sc||c===rc,h=c===ms||c===gs;if(l||h){let u=t.get(o),f=u!==void 0?u.texture.pmremVersion:0;if(o.isRenderTargetTexture&&o.pmremVersion!==f)return e===null&&(e=new Wc(i)),u=l?e.fromEquirectangular(o,u):e.fromCubemap(o,u),u.texture.pmremVersion=o.pmremVersion,t.set(o,u),u.texture;if(u!==void 0)return u.texture;{let d=o.image;return l&&d&&d.height>0||h&&d&&s(d)?(e===null&&(e=new Wc(i)),u=l?e.fromEquirectangular(o):e.fromCubemap(o),u.texture.pmremVersion=o.pmremVersion,t.set(o,u),o.addEventListener("dispose",r),u.texture):null}}}return o}function s(o){let c=0,l=6;for(let h=0;h<l;h++)o[h]!==void 0&&c++;return c===l}function r(o){let c=o.target;c.removeEventListener("dispose",r);let l=t.get(c);l!==void 0&&(t.delete(c),l.dispose())}function a(){t=new WeakMap,e!==null&&(e.dispose(),e=null)}return{get:n,dispose:a}}function gv(i){let t={};function e(n){if(t[n]!==void 0)return t[n];let s;switch(n){case"WEBGL_depth_texture":s=i.getExtension("WEBGL_depth_texture")||i.getExtension("MOZ_WEBGL_depth_texture")||i.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":s=i.getExtension("EXT_texture_filter_anisotropic")||i.getExtension("MOZ_EXT_texture_filter_anisotropic")||i.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":s=i.getExtension("WEBGL_compressed_texture_s3tc")||i.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||i.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":s=i.getExtension("WEBGL_compressed_texture_pvrtc")||i.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:s=i.getExtension(n)}return t[n]=s,s}return{has:function(n){return e(n)!==null},init:function(){e("EXT_color_buffer_float"),e("WEBGL_clip_cull_distance"),e("OES_texture_float_linear"),e("EXT_color_buffer_half_float"),e("WEBGL_multisampled_render_to_texture"),e("WEBGL_render_shared_exponent")},get:function(n){let s=e(n);return s===null&&ar("THREE.WebGLRenderer: "+n+" extension not supported."),s}}}function xv(i,t,e,n){let s={},r=new WeakMap;function a(u){let f=u.target;f.index!==null&&t.remove(f.index);for(let g in f.attributes)t.remove(f.attributes[g]);f.removeEventListener("dispose",a),delete s[f.id];let d=r.get(f);d&&(t.remove(d),r.delete(f)),n.releaseStatesOfGeometry(f),f.isInstancedBufferGeometry===!0&&delete f._maxInstanceCount,e.memory.geometries--}function o(u,f){return s[f.id]===!0||(f.addEventListener("dispose",a),s[f.id]=!0,e.memory.geometries++),f}function c(u){let f=u.attributes;for(let d in f)t.update(f[d],i.ARRAY_BUFFER)}function l(u){let f=[],d=u.index,g=u.attributes.position,x=0;if(d!==null){let _=d.array;x=d.version;for(let y=0,v=_.length;y<v;y+=3){let w=_[y+0],S=_[y+1],A=_[y+2];f.push(w,S,S,A,A,w)}}else if(g!==void 0){let _=g.array;x=g.version;for(let y=0,v=_.length/3-1;y<v;y+=3){let w=y+0,S=y+1,A=y+2;f.push(w,S,S,A,A,w)}}else return;let m=new(Hh(f)?ta:Qr)(f,1);m.version=x;let p=r.get(u);p&&t.remove(p),r.set(u,m)}function h(u){let f=r.get(u);if(f){let d=u.index;d!==null&&f.version<d.version&&l(u)}else l(u);return r.get(u)}return{get:o,update:c,getWireframeAttribute:h}}function vv(i,t,e){let n;function s(f){n=f}let r,a;function o(f){r=f.type,a=f.bytesPerElement}function c(f,d){i.drawElements(n,d,r,f*a),e.update(d,n,1)}function l(f,d,g){g!==0&&(i.drawElementsInstanced(n,d,r,f*a,g),e.update(d,n,g))}function h(f,d,g){if(g===0)return;t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,d,0,r,f,0,g);let m=0;for(let p=0;p<g;p++)m+=d[p];e.update(m,n,1)}function u(f,d,g,x){if(g===0)return;let m=t.get("WEBGL_multi_draw");if(m===null)for(let p=0;p<f.length;p++)l(f[p]/a,d[p],x[p]);else{m.multiDrawElementsInstancedWEBGL(n,d,0,r,f,0,x,0,g);let p=0;for(let _=0;_<g;_++)p+=d[_]*x[_];e.update(p,n,1)}}this.setMode=s,this.setIndex=o,this.render=c,this.renderInstances=l,this.renderMultiDraw=h,this.renderMultiDrawInstances=u}function yv(i){let t={geometries:0,textures:0},e={frame:0,calls:0,triangles:0,points:0,lines:0};function n(r,a,o){switch(e.calls++,a){case i.TRIANGLES:e.triangles+=o*(r/3);break;case i.LINES:e.lines+=o*(r/2);break;case i.LINE_STRIP:e.lines+=o*(r-1);break;case i.LINE_LOOP:e.lines+=o*r;break;case i.POINTS:e.points+=o*r;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",a);break}}function s(){e.calls=0,e.triangles=0,e.points=0,e.lines=0}return{memory:t,render:e,programs:null,autoReset:!0,reset:s,update:n}}function _v(i,t,e){let n=new WeakMap,s=new ie;function r(a,o,c){let l=a.morphTargetInfluences,h=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=h!==void 0?h.length:0,f=n.get(o);if(f===void 0||f.count!==u){let b=function(){A.dispose(),n.delete(o),o.removeEventListener("dispose",b)};f!==void 0&&f.texture.dispose();let d=o.morphAttributes.position!==void 0,g=o.morphAttributes.normal!==void 0,x=o.morphAttributes.color!==void 0,m=o.morphAttributes.position||[],p=o.morphAttributes.normal||[],_=o.morphAttributes.color||[],y=0;d===!0&&(y=1),g===!0&&(y=2),x===!0&&(y=3);let v=o.attributes.position.count*y,w=1;v>t.maxTextureSize&&(w=Math.ceil(v/t.maxTextureSize),v=t.maxTextureSize);let S=new Float32Array(v*w*4*u),A=new Jr(S,v,w,u);A.type=ni,A.needsUpdate=!0;let R=y*4;for(let M=0;M<u;M++){let C=m[M],L=p[M],D=_[M],U=v*w*4*M;for(let F=0;F<C.count;F++){let z=F*R;d===!0&&(s.fromBufferAttribute(C,F),S[U+z+0]=s.x,S[U+z+1]=s.y,S[U+z+2]=s.z,S[U+z+3]=0),g===!0&&(s.fromBufferAttribute(L,F),S[U+z+4]=s.x,S[U+z+5]=s.y,S[U+z+6]=s.z,S[U+z+7]=0),x===!0&&(s.fromBufferAttribute(D,F),S[U+z+8]=s.x,S[U+z+9]=s.y,S[U+z+10]=s.z,S[U+z+11]=D.itemSize===4?s.w:1)}}f={count:u,texture:A,size:new jt(v,w)},n.set(o,f),o.addEventListener("dispose",b)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)c.getUniforms().setValue(i,"morphTexture",a.morphTexture,e);else{let d=0;for(let x=0;x<l.length;x++)d+=l[x];let g=o.morphTargetsRelative?1:1-d;c.getUniforms().setValue(i,"morphTargetBaseInfluence",g),c.getUniforms().setValue(i,"morphTargetInfluences",l)}c.getUniforms().setValue(i,"morphTargetsTexture",f.texture,e),c.getUniforms().setValue(i,"morphTargetsTextureSize",f.size)}return{update:r}}function Mv(i,t,e,n){let s=new WeakMap;function r(c){let l=n.render.frame,h=c.geometry,u=t.get(c,h);if(s.get(u)!==l&&(t.update(u),s.set(u,l)),c.isInstancedMesh&&(c.hasEventListener("dispose",o)===!1&&c.addEventListener("dispose",o),s.get(c)!==l&&(e.update(c.instanceMatrix,i.ARRAY_BUFFER),c.instanceColor!==null&&e.update(c.instanceColor,i.ARRAY_BUFFER),s.set(c,l))),c.isSkinnedMesh){let f=c.skeleton;s.get(f)!==l&&(f.update(),s.set(f,l))}return u}function a(){s=new WeakMap}function o(c){let l=c.target;l.removeEventListener("dispose",o),e.remove(l.instanceMatrix),l.instanceColor!==null&&e.remove(l.instanceColor)}return{update:r,dispose:a}}var Dp=new We,mp=new oa(1,1),Up=new Jr,zp=new Do,Fp=new ia,gp=[],xp=[],vp=new Float32Array(16),yp=new Float32Array(9),_p=new Float32Array(4);function vr(i,t,e){let n=i[0];if(n<=0||n>0)return i;let s=t*e,r=gp[s];if(r===void 0&&(r=new Float32Array(s),gp[s]=r),t!==0){n.toArray(r,0);for(let a=1,o=0;a!==t;++a)o+=e,i[a].toArray(r,o)}return r}function Le(i,t){if(i.length!==t.length)return!1;for(let e=0,n=i.length;e<n;e++)if(i[e]!==t[e])return!1;return!0}function De(i,t){for(let e=0,n=t.length;e<n;e++)i[e]=t[e]}function qc(i,t){let e=xp[t];e===void 0&&(e=new Int32Array(t),xp[t]=e);for(let n=0;n!==t;++n)e[n]=i.allocateTextureUnit();return e}function bv(i,t){let e=this.cache;e[0]!==t&&(i.uniform1f(this.addr,t),e[0]=t)}function wv(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2f(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Le(e,t))return;i.uniform2fv(this.addr,t),De(e,t)}}function Sv(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3f(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else if(t.r!==void 0)(e[0]!==t.r||e[1]!==t.g||e[2]!==t.b)&&(i.uniform3f(this.addr,t.r,t.g,t.b),e[0]=t.r,e[1]=t.g,e[2]=t.b);else{if(Le(e,t))return;i.uniform3fv(this.addr,t),De(e,t)}}function Tv(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4f(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Le(e,t))return;i.uniform4fv(this.addr,t),De(e,t)}}function Av(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(Le(e,t))return;i.uniformMatrix2fv(this.addr,!1,t),De(e,t)}else{if(Le(e,n))return;_p.set(n),i.uniformMatrix2fv(this.addr,!1,_p),De(e,n)}}function Ev(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(Le(e,t))return;i.uniformMatrix3fv(this.addr,!1,t),De(e,t)}else{if(Le(e,n))return;yp.set(n),i.uniformMatrix3fv(this.addr,!1,yp),De(e,n)}}function Cv(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(Le(e,t))return;i.uniformMatrix4fv(this.addr,!1,t),De(e,t)}else{if(Le(e,n))return;vp.set(n),i.uniformMatrix4fv(this.addr,!1,vp),De(e,n)}}function Rv(i,t){let e=this.cache;e[0]!==t&&(i.uniform1i(this.addr,t),e[0]=t)}function Iv(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2i(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Le(e,t))return;i.uniform2iv(this.addr,t),De(e,t)}}function Pv(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3i(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(Le(e,t))return;i.uniform3iv(this.addr,t),De(e,t)}}function Lv(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4i(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Le(e,t))return;i.uniform4iv(this.addr,t),De(e,t)}}function Dv(i,t){let e=this.cache;e[0]!==t&&(i.uniform1ui(this.addr,t),e[0]=t)}function Uv(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2ui(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Le(e,t))return;i.uniform2uiv(this.addr,t),De(e,t)}}function zv(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3ui(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(Le(e,t))return;i.uniform3uiv(this.addr,t),De(e,t)}}function Fv(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4ui(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Le(e,t))return;i.uniform4uiv(this.addr,t),De(e,t)}}function kv(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_2D_SHADOW?(mp.compareFunction=Bh,r=mp):r=Dp,e.setTexture2D(t||r,s)}function Nv(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),e.setTexture3D(t||zp,s)}function Ov(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),e.setTextureCube(t||Fp,s)}function Bv(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),e.setTexture2DArray(t||Up,s)}function Vv(i){switch(i){case 5126:return bv;case 35664:return wv;case 35665:return Sv;case 35666:return Tv;case 35674:return Av;case 35675:return Ev;case 35676:return Cv;case 5124:case 35670:return Rv;case 35667:case 35671:return Iv;case 35668:case 35672:return Pv;case 35669:case 35673:return Lv;case 5125:return Dv;case 36294:return Uv;case 36295:return zv;case 36296:return Fv;case 35678:case 36198:case 36298:case 36306:case 35682:return kv;case 35679:case 36299:case 36307:return Nv;case 35680:case 36300:case 36308:case 36293:return Ov;case 36289:case 36303:case 36311:case 36292:return Bv}}function Hv(i,t){i.uniform1fv(this.addr,t)}function Gv(i,t){let e=vr(t,this.size,2);i.uniform2fv(this.addr,e)}function Wv(i,t){let e=vr(t,this.size,3);i.uniform3fv(this.addr,e)}function Xv(i,t){let e=vr(t,this.size,4);i.uniform4fv(this.addr,e)}function qv(i,t){let e=vr(t,this.size,4);i.uniformMatrix2fv(this.addr,!1,e)}function Yv(i,t){let e=vr(t,this.size,9);i.uniformMatrix3fv(this.addr,!1,e)}function Zv(i,t){let e=vr(t,this.size,16);i.uniformMatrix4fv(this.addr,!1,e)}function Jv(i,t){i.uniform1iv(this.addr,t)}function $v(i,t){i.uniform2iv(this.addr,t)}function Kv(i,t){i.uniform3iv(this.addr,t)}function jv(i,t){i.uniform4iv(this.addr,t)}function Qv(i,t){i.uniform1uiv(this.addr,t)}function ty(i,t){i.uniform2uiv(this.addr,t)}function ey(i,t){i.uniform3uiv(this.addr,t)}function ny(i,t){i.uniform4uiv(this.addr,t)}function iy(i,t,e){let n=this.cache,s=t.length,r=qc(e,s);Le(n,r)||(i.uniform1iv(this.addr,r),De(n,r));for(let a=0;a!==s;++a)e.setTexture2D(t[a]||Dp,r[a])}function sy(i,t,e){let n=this.cache,s=t.length,r=qc(e,s);Le(n,r)||(i.uniform1iv(this.addr,r),De(n,r));for(let a=0;a!==s;++a)e.setTexture3D(t[a]||zp,r[a])}function ry(i,t,e){let n=this.cache,s=t.length,r=qc(e,s);Le(n,r)||(i.uniform1iv(this.addr,r),De(n,r));for(let a=0;a!==s;++a)e.setTextureCube(t[a]||Fp,r[a])}function ay(i,t,e){let n=this.cache,s=t.length,r=qc(e,s);Le(n,r)||(i.uniform1iv(this.addr,r),De(n,r));for(let a=0;a!==s;++a)e.setTexture2DArray(t[a]||Up,r[a])}function oy(i){switch(i){case 5126:return Hv;case 35664:return Gv;case 35665:return Wv;case 35666:return Xv;case 35674:return qv;case 35675:return Yv;case 35676:return Zv;case 5124:case 35670:return Jv;case 35667:case 35671:return $v;case 35668:case 35672:return Kv;case 35669:case 35673:return jv;case 5125:return Qv;case 36294:return ty;case 36295:return ey;case 36296:return ny;case 35678:case 36198:case 36298:case 36306:case 35682:return iy;case 35679:case 36299:case 36307:return sy;case 35680:case 36300:case 36308:case 36293:return ry;case 36289:case 36303:case 36311:case 36292:return ay}}var Qh=class{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.setValue=Vv(e.type)}},tu=class{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.size=e.size,this.setValue=oy(e.type)}},eu=class{constructor(t){this.id=t,this.seq=[],this.map={}}setValue(t,e,n){let s=this.seq;for(let r=0,a=s.length;r!==a;++r){let o=s[r];o.setValue(t,e[o.id],n)}}},jh=/(\w+)(\])?(\[|\.)?/g;function Mp(i,t){i.seq.push(t),i.map[t.id]=t}function cy(i,t,e){let n=i.name,s=n.length;for(jh.lastIndex=0;;){let r=jh.exec(n),a=jh.lastIndex,o=r[1],c=r[2]==="]",l=r[3];if(c&&(o=o|0),l===void 0||l==="["&&a+2===s){Mp(e,l===void 0?new Qh(o,i,t):new tu(o,i,t));break}else{let u=e.map[o];u===void 0&&(u=new eu(o),Mp(e,u)),e=u}}}var xr=class{constructor(t,e){this.seq=[],this.map={};let n=t.getProgramParameter(e,t.ACTIVE_UNIFORMS);for(let s=0;s<n;++s){let r=t.getActiveUniform(e,s),a=t.getUniformLocation(e,r.name);cy(r,a,this)}}setValue(t,e,n,s){let r=this.map[e];r!==void 0&&r.setValue(t,n,s)}setOptional(t,e,n){let s=e[n];s!==void 0&&this.setValue(t,n,s)}static upload(t,e,n,s){for(let r=0,a=e.length;r!==a;++r){let o=e[r],c=n[o.id];c.needsUpdate!==!1&&o.setValue(t,c.value,s)}}static seqWithValue(t,e){let n=[];for(let s=0,r=t.length;s!==r;++s){let a=t[s];a.id in e&&n.push(a)}return n}};function bp(i,t,e){let n=i.createShader(t);return i.shaderSource(n,e),i.compileShader(n),n}var ly=37297,hy=0;function uy(i,t){let e=i.split(`
`),n=[],s=Math.max(t-6,0),r=Math.min(t+6,e.length);for(let a=s;a<r;a++){let o=a+1;n.push(`${o===t?">":" "} ${o}: ${e[a]}`)}return n.join(`
`)}var wp=new Jt;function fy(i){se._getMatrix(wp,se.workingColorSpace,i);let t=`mat3( ${wp.elements.map(e=>e.toFixed(4))} )`;switch(se.getTransfer(i)){case qr:return[t,"LinearTransferOETF"];case ue:return[t,"sRGBTransferOETF"];default:return console.warn("THREE.WebGLProgram: Unsupported color space: ",i),[t,"LinearTransferOETF"]}}function Sp(i,t,e){let n=i.getShaderParameter(t,i.COMPILE_STATUS),r=(i.getShaderInfoLog(t)||"").trim();if(n&&r==="")return"";let a=/ERROR: 0:(\d+)/.exec(r);if(a){let o=parseInt(a[1]);return e.toUpperCase()+`

`+r+`

`+uy(i.getShaderSource(t),o)}else return r}function dy(i,t){let e=fy(t);return[`vec4 ${i}( vec4 value ) {`,`	return ${e[1]}( vec4( value.rgb * ${e[0]}, value.a ) );`,"}"].join(`
`)}function py(i,t){let e;switch(t){case Od:e="Linear";break;case Bd:e="Reinhard";break;case Vd:e="Cineon";break;case Hd:e="ACESFilmic";break;case Wd:e="AgX";break;case Xd:e="Neutral";break;case Gd:e="Custom";break;default:console.warn("THREE.WebGLProgram: Unsupported toneMapping:",t),e="Linear"}return"vec3 "+i+"( vec3 color ) { return "+e+"ToneMapping( color ); }"}var Gc=new V;function my(){se.getLuminanceCoefficients(Gc);let i=Gc.x.toFixed(4),t=Gc.y.toFixed(4),e=Gc.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${i}, ${t}, ${e} );`,"	return dot( weights, rgb );","}"].join(`
`)}function gy(i){return[i.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",i.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(xa).join(`
`)}function xy(i){let t=[];for(let e in i){let n=i[e];n!==!1&&t.push("#define "+e+" "+n)}return t.join(`
`)}function vy(i,t){let e={},n=i.getProgramParameter(t,i.ACTIVE_ATTRIBUTES);for(let s=0;s<n;s++){let r=i.getActiveAttrib(t,s),a=r.name,o=1;r.type===i.FLOAT_MAT2&&(o=2),r.type===i.FLOAT_MAT3&&(o=3),r.type===i.FLOAT_MAT4&&(o=4),e[a]={type:r.type,location:i.getAttribLocation(t,a),locationSize:o}}return e}function xa(i){return i!==""}function Tp(i,t){let e=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return i.replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,e).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows)}function Ap(i,t){return i.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var yy=/^[ \t]*#include +<([\w\d./]+)>/gm;function nu(i){return i.replace(yy,My)}var _y=new Map;function My(i,t){let e=Kt[t];if(e===void 0){let n=_y.get(t);if(n!==void 0)e=Kt[n],console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',t,n);else throw new Error("Can not resolve #include <"+t+">")}return nu(e)}var by=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Ep(i){return i.replace(by,wy)}function wy(i,t,e,n){let s="";for(let r=parseInt(t);r<parseInt(e);r++)s+=n.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return s}function Cp(i){let t=`precision ${i.precision} float;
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
#define LOW_PRECISION`),t}function Sy(i){let t="SHADOWMAP_TYPE_BASIC";return i.shadowMapType===Th?t="SHADOWMAP_TYPE_PCF":i.shadowMapType===vd?t="SHADOWMAP_TYPE_PCF_SOFT":i.shadowMapType===ti&&(t="SHADOWMAP_TYPE_VSM"),t}function Ty(i){let t="ENVMAP_TYPE_CUBE";if(i.envMap)switch(i.envMapMode){case ms:case gs:t="ENVMAP_TYPE_CUBE";break;case ua:t="ENVMAP_TYPE_CUBE_UV";break}return t}function Ay(i){let t="ENVMAP_MODE_REFLECTION";if(i.envMap)switch(i.envMapMode){case gs:t="ENVMAP_MODE_REFRACTION";break}return t}function Ey(i){let t="ENVMAP_BLENDING_NONE";if(i.envMap)switch(i.combine){case Rh:t="ENVMAP_BLENDING_MULTIPLY";break;case kd:t="ENVMAP_BLENDING_MIX";break;case Nd:t="ENVMAP_BLENDING_ADD";break}return t}function Cy(i){let t=i.envMapCubeUVHeight;if(t===null)return null;let e=Math.log2(t)-2,n=1/t;return{texelWidth:1/(3*Math.max(Math.pow(2,e),112)),texelHeight:n,maxMip:e}}function Ry(i,t,e,n){let s=i.getContext(),r=e.defines,a=e.vertexShader,o=e.fragmentShader,c=Sy(e),l=Ty(e),h=Ay(e),u=Ey(e),f=Cy(e),d=gy(e),g=xy(r),x=s.createProgram(),m,p,_=e.glslVersion?"#version "+e.glslVersion+`
`:"";e.isRawShaderMaterial?(m=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g].filter(xa).join(`
`),m.length>0&&(m+=`
`),p=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g].filter(xa).join(`
`),p.length>0&&(p+=`
`)):(m=[Cp(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g,e.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",e.batching?"#define USE_BATCHING":"",e.batchingColor?"#define USE_BATCHING_COLOR":"",e.instancing?"#define USE_INSTANCING":"",e.instancingColor?"#define USE_INSTANCING_COLOR":"",e.instancingMorph?"#define USE_INSTANCING_MORPH":"",e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.map?"#define USE_MAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+h:"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.displacementMap?"#define USE_DISPLACEMENTMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.mapUv?"#define MAP_UV "+e.mapUv:"",e.alphaMapUv?"#define ALPHAMAP_UV "+e.alphaMapUv:"",e.lightMapUv?"#define LIGHTMAP_UV "+e.lightMapUv:"",e.aoMapUv?"#define AOMAP_UV "+e.aoMapUv:"",e.emissiveMapUv?"#define EMISSIVEMAP_UV "+e.emissiveMapUv:"",e.bumpMapUv?"#define BUMPMAP_UV "+e.bumpMapUv:"",e.normalMapUv?"#define NORMALMAP_UV "+e.normalMapUv:"",e.displacementMapUv?"#define DISPLACEMENTMAP_UV "+e.displacementMapUv:"",e.metalnessMapUv?"#define METALNESSMAP_UV "+e.metalnessMapUv:"",e.roughnessMapUv?"#define ROUGHNESSMAP_UV "+e.roughnessMapUv:"",e.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+e.anisotropyMapUv:"",e.clearcoatMapUv?"#define CLEARCOATMAP_UV "+e.clearcoatMapUv:"",e.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+e.clearcoatNormalMapUv:"",e.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+e.clearcoatRoughnessMapUv:"",e.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+e.iridescenceMapUv:"",e.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+e.iridescenceThicknessMapUv:"",e.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+e.sheenColorMapUv:"",e.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+e.sheenRoughnessMapUv:"",e.specularMapUv?"#define SPECULARMAP_UV "+e.specularMapUv:"",e.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+e.specularColorMapUv:"",e.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+e.specularIntensityMapUv:"",e.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+e.transmissionMapUv:"",e.thicknessMapUv?"#define THICKNESSMAP_UV "+e.thicknessMapUv:"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.flatShading?"#define FLAT_SHADED":"",e.skinning?"#define USE_SKINNING":"",e.morphTargets?"#define USE_MORPHTARGETS":"",e.morphNormals&&e.flatShading===!1?"#define USE_MORPHNORMALS":"",e.morphColors?"#define USE_MORPHCOLORS":"",e.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+e.morphTextureStride:"",e.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+e.morphTargetsCount:"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+c:"",e.sizeAttenuation?"#define USE_SIZEATTENUATION":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",e.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(xa).join(`
`),p=[Cp(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,g,e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",e.map?"#define USE_MAP":"",e.matcap?"#define USE_MATCAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+l:"",e.envMap?"#define "+h:"",e.envMap?"#define "+u:"",f?"#define CUBEUV_TEXEL_WIDTH "+f.texelWidth:"",f?"#define CUBEUV_TEXEL_HEIGHT "+f.texelHeight:"",f?"#define CUBEUV_MAX_MIP "+f.maxMip+".0":"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoat?"#define USE_CLEARCOAT":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.dispersion?"#define USE_DISPERSION":"",e.iridescence?"#define USE_IRIDESCENCE":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaTest?"#define USE_ALPHATEST":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.sheen?"#define USE_SHEEN":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors||e.instancingColor||e.batchingColor?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.gradientMap?"#define USE_GRADIENTMAP":"",e.flatShading?"#define FLAT_SHADED":"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+c:"",e.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",e.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",e.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",e.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",e.toneMapping!==bi?"#define TONE_MAPPING":"",e.toneMapping!==bi?Kt.tonemapping_pars_fragment:"",e.toneMapping!==bi?py("toneMapping",e.toneMapping):"",e.dithering?"#define DITHERING":"",e.opaque?"#define OPAQUE":"",Kt.colorspace_pars_fragment,dy("linearToOutputTexel",e.outputColorSpace),my(),e.useDepthPacking?"#define DEPTH_PACKING "+e.depthPacking:"",`
`].filter(xa).join(`
`)),a=nu(a),a=Tp(a,e),a=Ap(a,e),o=nu(o),o=Tp(o,e),o=Ap(o,e),a=Ep(a),o=Ep(o),e.isRawShaderMaterial!==!0&&(_=`#version 300 es
`,m=[d,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+m,p=["#define varying in",e.glslVersion===Vh?"":"layout(location = 0) out highp vec4 pc_fragColor;",e.glslVersion===Vh?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+p);let y=_+m+a,v=_+p+o,w=bp(s,s.VERTEX_SHADER,y),S=bp(s,s.FRAGMENT_SHADER,v);s.attachShader(x,w),s.attachShader(x,S),e.index0AttributeName!==void 0?s.bindAttribLocation(x,0,e.index0AttributeName):e.morphTargets===!0&&s.bindAttribLocation(x,0,"position"),s.linkProgram(x);function A(C){if(i.debug.checkShaderErrors){let L=s.getProgramInfoLog(x)||"",D=s.getShaderInfoLog(w)||"",U=s.getShaderInfoLog(S)||"",F=L.trim(),z=D.trim(),W=U.trim(),N=!0,X=!0;if(s.getProgramParameter(x,s.LINK_STATUS)===!1)if(N=!1,typeof i.debug.onShaderError=="function")i.debug.onShaderError(s,x,w,S);else{let it=Sp(s,w,"vertex"),vt=Sp(s,S,"fragment");console.error("THREE.WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(x,s.VALIDATE_STATUS)+`

Material Name: `+C.name+`
Material Type: `+C.type+`

Program Info Log: `+F+`
`+it+`
`+vt)}else F!==""?console.warn("THREE.WebGLProgram: Program Info Log:",F):(z===""||W==="")&&(X=!1);X&&(C.diagnostics={runnable:N,programLog:F,vertexShader:{log:z,prefix:m},fragmentShader:{log:W,prefix:p}})}s.deleteShader(w),s.deleteShader(S),R=new xr(s,x),b=vy(s,x)}let R;this.getUniforms=function(){return R===void 0&&A(this),R};let b;this.getAttributes=function(){return b===void 0&&A(this),b};let M=e.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return M===!1&&(M=s.getProgramParameter(x,ly)),M},this.destroy=function(){n.releaseStatesOfProgram(this),s.deleteProgram(x),this.program=void 0},this.type=e.shaderType,this.name=e.shaderName,this.id=hy++,this.cacheKey=t,this.usedTimes=1,this.program=x,this.vertexShader=w,this.fragmentShader=S,this}var Iy=0,iu=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(t){let e=t.vertexShader,n=t.fragmentShader,s=this._getShaderStage(e),r=this._getShaderStage(n),a=this._getShaderCacheForMaterial(t);return a.has(s)===!1&&(a.add(s),s.usedTimes++),a.has(r)===!1&&(a.add(r),r.usedTimes++),this}remove(t){let e=this.materialCache.get(t);for(let n of e)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(t),this}getVertexShaderID(t){return this._getShaderStage(t.vertexShader).id}getFragmentShaderID(t){return this._getShaderStage(t.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(t){let e=this.materialCache,n=e.get(t);return n===void 0&&(n=new Set,e.set(t,n)),n}_getShaderStage(t){let e=this.shaderCache,n=e.get(t);return n===void 0&&(n=new su(t),e.set(t,n)),n}},su=class{constructor(t){this.id=Iy++,this.code=t,this.usedTimes=0}};function Py(i,t,e,n,s,r,a){let o=new $r,c=new iu,l=new Set,h=[],u=s.logarithmicDepthBuffer,f=s.vertexTextures,d=s.precision,g={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distanceRGBA",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function x(b){return l.add(b),b===0?"uv":`uv${b}`}function m(b,M,C,L,D){let U=L.fog,F=D.geometry,z=b.isMeshStandardMaterial?L.environment:null,W=(b.isMeshStandardMaterial?e:t).get(b.envMap||z),N=W&&W.mapping===ua?W.image.height:null,X=g[b.type];b.precision!==null&&(d=s.getMaxPrecision(b.precision),d!==b.precision&&console.warn("THREE.WebGLProgram.getParameters:",b.precision,"not supported, using",d,"instead."));let it=F.morphAttributes.position||F.morphAttributes.normal||F.morphAttributes.color,vt=it!==void 0?it.length:0,St=0;F.morphAttributes.position!==void 0&&(St=1),F.morphAttributes.normal!==void 0&&(St=2),F.morphAttributes.color!==void 0&&(St=3);let Rt,Xt,Nt,$;if(X){let le=ii[X];Rt=le.vertexShader,Xt=le.fragmentShader}else Rt=b.vertexShader,Xt=b.fragmentShader,c.update(b),Nt=c.getVertexShaderID(b),$=c.getFragmentShaderID(b);let rt=i.getRenderTarget(),q=i.state.buffers.depth.getReversed(),Q=D.isInstancedMesh===!0,st=D.isBatchedMesh===!0,dt=!!b.map,xt=!!b.matcap,I=!!W,at=!!b.aoMap,tt=!!b.lightMap,lt=!!b.bumpMap,K=!!b.normalMap,_t=!!b.displacementMap,ht=!!b.emissiveMap,At=!!b.metalnessMap,Zt=!!b.roughnessMap,te=b.anisotropy>0,P=b.clearcoat>0,T=b.dispersion>0,G=b.iridescence>0,j=b.sheen>0,ot=b.transmission>0,Z=te&&!!b.anisotropyMap,Tt=P&&!!b.clearcoatMap,ut=P&&!!b.clearcoatNormalMap,It=P&&!!b.clearcoatRoughnessMap,Dt=G&&!!b.iridescenceMap,ft=G&&!!b.iridescenceThicknessMap,Mt=j&&!!b.sheenColorMap,Ot=j&&!!b.sheenRoughnessMap,Ut=!!b.specularMap,bt=!!b.specularColorMap,qt=!!b.specularIntensityMap,k=ot&&!!b.transmissionMap,pt=ot&&!!b.thicknessMap,yt=!!b.gradientMap,zt=!!b.alphaMap,mt=b.alphaTest>0,ct=!!b.alphaHash,kt=!!b.extensions,Yt=bi;b.toneMapped&&(rt===null||rt.isXRRenderTarget===!0)&&(Yt=i.toneMapping);let ve={shaderID:X,shaderType:b.type,shaderName:b.name,vertexShader:Rt,fragmentShader:Xt,defines:b.defines,customVertexShaderID:Nt,customFragmentShaderID:$,isRawShaderMaterial:b.isRawShaderMaterial===!0,glslVersion:b.glslVersion,precision:d,batching:st,batchingColor:st&&D._colorsTexture!==null,instancing:Q,instancingColor:Q&&D.instanceColor!==null,instancingMorph:Q&&D.morphTexture!==null,supportsVertexTextures:f,outputColorSpace:rt===null?i.outputColorSpace:rt.isXRRenderTarget===!0?rt.texture.colorSpace:fs,alphaToCoverage:!!b.alphaToCoverage,map:dt,matcap:xt,envMap:I,envMapMode:I&&W.mapping,envMapCubeUVHeight:N,aoMap:at,lightMap:tt,bumpMap:lt,normalMap:K,displacementMap:f&&_t,emissiveMap:ht,normalMapObjectSpace:K&&b.normalMapType===$d,normalMapTangentSpace:K&&b.normalMapType===Jd,metalnessMap:At,roughnessMap:Zt,anisotropy:te,anisotropyMap:Z,clearcoat:P,clearcoatMap:Tt,clearcoatNormalMap:ut,clearcoatRoughnessMap:It,dispersion:T,iridescence:G,iridescenceMap:Dt,iridescenceThicknessMap:ft,sheen:j,sheenColorMap:Mt,sheenRoughnessMap:Ot,specularMap:Ut,specularColorMap:bt,specularIntensityMap:qt,transmission:ot,transmissionMap:k,thicknessMap:pt,gradientMap:yt,opaque:b.transparent===!1&&b.blending===hs&&b.alphaToCoverage===!1,alphaMap:zt,alphaTest:mt,alphaHash:ct,combine:b.combine,mapUv:dt&&x(b.map.channel),aoMapUv:at&&x(b.aoMap.channel),lightMapUv:tt&&x(b.lightMap.channel),bumpMapUv:lt&&x(b.bumpMap.channel),normalMapUv:K&&x(b.normalMap.channel),displacementMapUv:_t&&x(b.displacementMap.channel),emissiveMapUv:ht&&x(b.emissiveMap.channel),metalnessMapUv:At&&x(b.metalnessMap.channel),roughnessMapUv:Zt&&x(b.roughnessMap.channel),anisotropyMapUv:Z&&x(b.anisotropyMap.channel),clearcoatMapUv:Tt&&x(b.clearcoatMap.channel),clearcoatNormalMapUv:ut&&x(b.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:It&&x(b.clearcoatRoughnessMap.channel),iridescenceMapUv:Dt&&x(b.iridescenceMap.channel),iridescenceThicknessMapUv:ft&&x(b.iridescenceThicknessMap.channel),sheenColorMapUv:Mt&&x(b.sheenColorMap.channel),sheenRoughnessMapUv:Ot&&x(b.sheenRoughnessMap.channel),specularMapUv:Ut&&x(b.specularMap.channel),specularColorMapUv:bt&&x(b.specularColorMap.channel),specularIntensityMapUv:qt&&x(b.specularIntensityMap.channel),transmissionMapUv:k&&x(b.transmissionMap.channel),thicknessMapUv:pt&&x(b.thicknessMap.channel),alphaMapUv:zt&&x(b.alphaMap.channel),vertexTangents:!!F.attributes.tangent&&(K||te),vertexColors:b.vertexColors,vertexAlphas:b.vertexColors===!0&&!!F.attributes.color&&F.attributes.color.itemSize===4,pointsUvs:D.isPoints===!0&&!!F.attributes.uv&&(dt||zt),fog:!!U,useFog:b.fog===!0,fogExp2:!!U&&U.isFogExp2,flatShading:b.flatShading===!0&&b.wireframe===!1,sizeAttenuation:b.sizeAttenuation===!0,logarithmicDepthBuffer:u,reversedDepthBuffer:q,skinning:D.isSkinnedMesh===!0,morphTargets:F.morphAttributes.position!==void 0,morphNormals:F.morphAttributes.normal!==void 0,morphColors:F.morphAttributes.color!==void 0,morphTargetsCount:vt,morphTextureStride:St,numDirLights:M.directional.length,numPointLights:M.point.length,numSpotLights:M.spot.length,numSpotLightMaps:M.spotLightMap.length,numRectAreaLights:M.rectArea.length,numHemiLights:M.hemi.length,numDirLightShadows:M.directionalShadowMap.length,numPointLightShadows:M.pointShadowMap.length,numSpotLightShadows:M.spotShadowMap.length,numSpotLightShadowsWithMaps:M.numSpotLightShadowsWithMaps,numLightProbes:M.numLightProbes,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:b.dithering,shadowMapEnabled:i.shadowMap.enabled&&C.length>0,shadowMapType:i.shadowMap.type,toneMapping:Yt,decodeVideoTexture:dt&&b.map.isVideoTexture===!0&&se.getTransfer(b.map.colorSpace)===ue,decodeVideoTextureEmissive:ht&&b.emissiveMap.isVideoTexture===!0&&se.getTransfer(b.emissiveMap.colorSpace)===ue,premultipliedAlpha:b.premultipliedAlpha,doubleSided:b.side===an,flipSided:b.side===Ke,useDepthPacking:b.depthPacking>=0,depthPacking:b.depthPacking||0,index0AttributeName:b.index0AttributeName,extensionClipCullDistance:kt&&b.extensions.clipCullDistance===!0&&n.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(kt&&b.extensions.multiDraw===!0||st)&&n.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:n.has("KHR_parallel_shader_compile"),customProgramCacheKey:b.customProgramCacheKey()};return ve.vertexUv1s=l.has(1),ve.vertexUv2s=l.has(2),ve.vertexUv3s=l.has(3),l.clear(),ve}function p(b){let M=[];if(b.shaderID?M.push(b.shaderID):(M.push(b.customVertexShaderID),M.push(b.customFragmentShaderID)),b.defines!==void 0)for(let C in b.defines)M.push(C),M.push(b.defines[C]);return b.isRawShaderMaterial===!1&&(_(M,b),y(M,b),M.push(i.outputColorSpace)),M.push(b.customProgramCacheKey),M.join()}function _(b,M){b.push(M.precision),b.push(M.outputColorSpace),b.push(M.envMapMode),b.push(M.envMapCubeUVHeight),b.push(M.mapUv),b.push(M.alphaMapUv),b.push(M.lightMapUv),b.push(M.aoMapUv),b.push(M.bumpMapUv),b.push(M.normalMapUv),b.push(M.displacementMapUv),b.push(M.emissiveMapUv),b.push(M.metalnessMapUv),b.push(M.roughnessMapUv),b.push(M.anisotropyMapUv),b.push(M.clearcoatMapUv),b.push(M.clearcoatNormalMapUv),b.push(M.clearcoatRoughnessMapUv),b.push(M.iridescenceMapUv),b.push(M.iridescenceThicknessMapUv),b.push(M.sheenColorMapUv),b.push(M.sheenRoughnessMapUv),b.push(M.specularMapUv),b.push(M.specularColorMapUv),b.push(M.specularIntensityMapUv),b.push(M.transmissionMapUv),b.push(M.thicknessMapUv),b.push(M.combine),b.push(M.fogExp2),b.push(M.sizeAttenuation),b.push(M.morphTargetsCount),b.push(M.morphAttributeCount),b.push(M.numDirLights),b.push(M.numPointLights),b.push(M.numSpotLights),b.push(M.numSpotLightMaps),b.push(M.numHemiLights),b.push(M.numRectAreaLights),b.push(M.numDirLightShadows),b.push(M.numPointLightShadows),b.push(M.numSpotLightShadows),b.push(M.numSpotLightShadowsWithMaps),b.push(M.numLightProbes),b.push(M.shadowMapType),b.push(M.toneMapping),b.push(M.numClippingPlanes),b.push(M.numClipIntersection),b.push(M.depthPacking)}function y(b,M){o.disableAll(),M.supportsVertexTextures&&o.enable(0),M.instancing&&o.enable(1),M.instancingColor&&o.enable(2),M.instancingMorph&&o.enable(3),M.matcap&&o.enable(4),M.envMap&&o.enable(5),M.normalMapObjectSpace&&o.enable(6),M.normalMapTangentSpace&&o.enable(7),M.clearcoat&&o.enable(8),M.iridescence&&o.enable(9),M.alphaTest&&o.enable(10),M.vertexColors&&o.enable(11),M.vertexAlphas&&o.enable(12),M.vertexUv1s&&o.enable(13),M.vertexUv2s&&o.enable(14),M.vertexUv3s&&o.enable(15),M.vertexTangents&&o.enable(16),M.anisotropy&&o.enable(17),M.alphaHash&&o.enable(18),M.batching&&o.enable(19),M.dispersion&&o.enable(20),M.batchingColor&&o.enable(21),M.gradientMap&&o.enable(22),b.push(o.mask),o.disableAll(),M.fog&&o.enable(0),M.useFog&&o.enable(1),M.flatShading&&o.enable(2),M.logarithmicDepthBuffer&&o.enable(3),M.reversedDepthBuffer&&o.enable(4),M.skinning&&o.enable(5),M.morphTargets&&o.enable(6),M.morphNormals&&o.enable(7),M.morphColors&&o.enable(8),M.premultipliedAlpha&&o.enable(9),M.shadowMapEnabled&&o.enable(10),M.doubleSided&&o.enable(11),M.flipSided&&o.enable(12),M.useDepthPacking&&o.enable(13),M.dithering&&o.enable(14),M.transmission&&o.enable(15),M.sheen&&o.enable(16),M.opaque&&o.enable(17),M.pointsUvs&&o.enable(18),M.decodeVideoTexture&&o.enable(19),M.decodeVideoTextureEmissive&&o.enable(20),M.alphaToCoverage&&o.enable(21),b.push(o.mask)}function v(b){let M=g[b.type],C;if(M){let L=ii[M];C=op.clone(L.uniforms)}else C=b.uniforms;return C}function w(b,M){let C;for(let L=0,D=h.length;L<D;L++){let U=h[L];if(U.cacheKey===M){C=U,++C.usedTimes;break}}return C===void 0&&(C=new Ry(i,M,b,r),h.push(C)),C}function S(b){if(--b.usedTimes===0){let M=h.indexOf(b);h[M]=h[h.length-1],h.pop(),b.destroy()}}function A(b){c.remove(b)}function R(){c.dispose()}return{getParameters:m,getProgramCacheKey:p,getUniforms:v,acquireProgram:w,releaseProgram:S,releaseShaderCache:A,programs:h,dispose:R}}function Ly(){let i=new WeakMap;function t(a){return i.has(a)}function e(a){let o=i.get(a);return o===void 0&&(o={},i.set(a,o)),o}function n(a){i.delete(a)}function s(a,o,c){i.get(a)[o]=c}function r(){i=new WeakMap}return{has:t,get:e,remove:n,update:s,dispose:r}}function Dy(i,t){return i.groupOrder!==t.groupOrder?i.groupOrder-t.groupOrder:i.renderOrder!==t.renderOrder?i.renderOrder-t.renderOrder:i.material.id!==t.material.id?i.material.id-t.material.id:i.z!==t.z?i.z-t.z:i.id-t.id}function Rp(i,t){return i.groupOrder!==t.groupOrder?i.groupOrder-t.groupOrder:i.renderOrder!==t.renderOrder?i.renderOrder-t.renderOrder:i.z!==t.z?t.z-i.z:i.id-t.id}function Ip(){let i=[],t=0,e=[],n=[],s=[];function r(){t=0,e.length=0,n.length=0,s.length=0}function a(u,f,d,g,x,m){let p=i[t];return p===void 0?(p={id:u.id,object:u,geometry:f,material:d,groupOrder:g,renderOrder:u.renderOrder,z:x,group:m},i[t]=p):(p.id=u.id,p.object=u,p.geometry=f,p.material=d,p.groupOrder=g,p.renderOrder=u.renderOrder,p.z=x,p.group=m),t++,p}function o(u,f,d,g,x,m){let p=a(u,f,d,g,x,m);d.transmission>0?n.push(p):d.transparent===!0?s.push(p):e.push(p)}function c(u,f,d,g,x,m){let p=a(u,f,d,g,x,m);d.transmission>0?n.unshift(p):d.transparent===!0?s.unshift(p):e.unshift(p)}function l(u,f){e.length>1&&e.sort(u||Dy),n.length>1&&n.sort(f||Rp),s.length>1&&s.sort(f||Rp)}function h(){for(let u=t,f=i.length;u<f;u++){let d=i[u];if(d.id===null)break;d.id=null,d.object=null,d.geometry=null,d.material=null,d.group=null}}return{opaque:e,transmissive:n,transparent:s,init:r,push:o,unshift:c,finish:h,sort:l}}function Uy(){let i=new WeakMap;function t(n,s){let r=i.get(n),a;return r===void 0?(a=new Ip,i.set(n,[a])):s>=r.length?(a=new Ip,r.push(a)):a=r[s],a}function e(){i=new WeakMap}return{get:t,dispose:e}}function zy(){let i={};return{get:function(t){if(i[t.id]!==void 0)return i[t.id];let e;switch(t.type){case"DirectionalLight":e={direction:new V,color:new Qt};break;case"SpotLight":e={position:new V,direction:new V,color:new Qt,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":e={position:new V,color:new Qt,distance:0,decay:0};break;case"HemisphereLight":e={direction:new V,skyColor:new Qt,groundColor:new Qt};break;case"RectAreaLight":e={color:new Qt,position:new V,halfWidth:new V,halfHeight:new V};break}return i[t.id]=e,e}}}function Fy(){let i={};return{get:function(t){if(i[t.id]!==void 0)return i[t.id];let e;switch(t.type){case"DirectionalLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new jt};break;case"SpotLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new jt};break;case"PointLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new jt,shadowCameraNear:1,shadowCameraFar:1e3};break}return i[t.id]=e,e}}}var ky=0;function Ny(i,t){return(t.castShadow?2:0)-(i.castShadow?2:0)+(t.map?1:0)-(i.map?1:0)}function Oy(i){let t=new zy,e=Fy(),n={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let l=0;l<9;l++)n.probe.push(new V);let s=new V,r=new Pe,a=new Pe;function o(l){let h=0,u=0,f=0;for(let b=0;b<9;b++)n.probe[b].set(0,0,0);let d=0,g=0,x=0,m=0,p=0,_=0,y=0,v=0,w=0,S=0,A=0;l.sort(Ny);for(let b=0,M=l.length;b<M;b++){let C=l[b],L=C.color,D=C.intensity,U=C.distance,F=C.shadow&&C.shadow.map?C.shadow.map.texture:null;if(C.isAmbientLight)h+=L.r*D,u+=L.g*D,f+=L.b*D;else if(C.isLightProbe){for(let z=0;z<9;z++)n.probe[z].addScaledVector(C.sh.coefficients[z],D);A++}else if(C.isDirectionalLight){let z=t.get(C);if(z.color.copy(C.color).multiplyScalar(C.intensity),C.castShadow){let W=C.shadow,N=e.get(C);N.shadowIntensity=W.intensity,N.shadowBias=W.bias,N.shadowNormalBias=W.normalBias,N.shadowRadius=W.radius,N.shadowMapSize=W.mapSize,n.directionalShadow[d]=N,n.directionalShadowMap[d]=F,n.directionalShadowMatrix[d]=C.shadow.matrix,_++}n.directional[d]=z,d++}else if(C.isSpotLight){let z=t.get(C);z.position.setFromMatrixPosition(C.matrixWorld),z.color.copy(L).multiplyScalar(D),z.distance=U,z.coneCos=Math.cos(C.angle),z.penumbraCos=Math.cos(C.angle*(1-C.penumbra)),z.decay=C.decay,n.spot[x]=z;let W=C.shadow;if(C.map&&(n.spotLightMap[w]=C.map,w++,W.updateMatrices(C),C.castShadow&&S++),n.spotLightMatrix[x]=W.matrix,C.castShadow){let N=e.get(C);N.shadowIntensity=W.intensity,N.shadowBias=W.bias,N.shadowNormalBias=W.normalBias,N.shadowRadius=W.radius,N.shadowMapSize=W.mapSize,n.spotShadow[x]=N,n.spotShadowMap[x]=F,v++}x++}else if(C.isRectAreaLight){let z=t.get(C);z.color.copy(L).multiplyScalar(D),z.halfWidth.set(C.width*.5,0,0),z.halfHeight.set(0,C.height*.5,0),n.rectArea[m]=z,m++}else if(C.isPointLight){let z=t.get(C);if(z.color.copy(C.color).multiplyScalar(C.intensity),z.distance=C.distance,z.decay=C.decay,C.castShadow){let W=C.shadow,N=e.get(C);N.shadowIntensity=W.intensity,N.shadowBias=W.bias,N.shadowNormalBias=W.normalBias,N.shadowRadius=W.radius,N.shadowMapSize=W.mapSize,N.shadowCameraNear=W.camera.near,N.shadowCameraFar=W.camera.far,n.pointShadow[g]=N,n.pointShadowMap[g]=F,n.pointShadowMatrix[g]=C.shadow.matrix,y++}n.point[g]=z,g++}else if(C.isHemisphereLight){let z=t.get(C);z.skyColor.copy(C.color).multiplyScalar(D),z.groundColor.copy(C.groundColor).multiplyScalar(D),n.hemi[p]=z,p++}}m>0&&(i.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=wt.LTC_FLOAT_1,n.rectAreaLTC2=wt.LTC_FLOAT_2):(n.rectAreaLTC1=wt.LTC_HALF_1,n.rectAreaLTC2=wt.LTC_HALF_2)),n.ambient[0]=h,n.ambient[1]=u,n.ambient[2]=f;let R=n.hash;(R.directionalLength!==d||R.pointLength!==g||R.spotLength!==x||R.rectAreaLength!==m||R.hemiLength!==p||R.numDirectionalShadows!==_||R.numPointShadows!==y||R.numSpotShadows!==v||R.numSpotMaps!==w||R.numLightProbes!==A)&&(n.directional.length=d,n.spot.length=x,n.rectArea.length=m,n.point.length=g,n.hemi.length=p,n.directionalShadow.length=_,n.directionalShadowMap.length=_,n.pointShadow.length=y,n.pointShadowMap.length=y,n.spotShadow.length=v,n.spotShadowMap.length=v,n.directionalShadowMatrix.length=_,n.pointShadowMatrix.length=y,n.spotLightMatrix.length=v+w-S,n.spotLightMap.length=w,n.numSpotLightShadowsWithMaps=S,n.numLightProbes=A,R.directionalLength=d,R.pointLength=g,R.spotLength=x,R.rectAreaLength=m,R.hemiLength=p,R.numDirectionalShadows=_,R.numPointShadows=y,R.numSpotShadows=v,R.numSpotMaps=w,R.numLightProbes=A,n.version=ky++)}function c(l,h){let u=0,f=0,d=0,g=0,x=0,m=h.matrixWorldInverse;for(let p=0,_=l.length;p<_;p++){let y=l[p];if(y.isDirectionalLight){let v=n.directional[u];v.direction.setFromMatrixPosition(y.matrixWorld),s.setFromMatrixPosition(y.target.matrixWorld),v.direction.sub(s),v.direction.transformDirection(m),u++}else if(y.isSpotLight){let v=n.spot[d];v.position.setFromMatrixPosition(y.matrixWorld),v.position.applyMatrix4(m),v.direction.setFromMatrixPosition(y.matrixWorld),s.setFromMatrixPosition(y.target.matrixWorld),v.direction.sub(s),v.direction.transformDirection(m),d++}else if(y.isRectAreaLight){let v=n.rectArea[g];v.position.setFromMatrixPosition(y.matrixWorld),v.position.applyMatrix4(m),a.identity(),r.copy(y.matrixWorld),r.premultiply(m),a.extractRotation(r),v.halfWidth.set(y.width*.5,0,0),v.halfHeight.set(0,y.height*.5,0),v.halfWidth.applyMatrix4(a),v.halfHeight.applyMatrix4(a),g++}else if(y.isPointLight){let v=n.point[f];v.position.setFromMatrixPosition(y.matrixWorld),v.position.applyMatrix4(m),f++}else if(y.isHemisphereLight){let v=n.hemi[x];v.direction.setFromMatrixPosition(y.matrixWorld),v.direction.transformDirection(m),x++}}}return{setup:o,setupView:c,state:n}}function Pp(i){let t=new Oy(i),e=[],n=[];function s(h){l.camera=h,e.length=0,n.length=0}function r(h){e.push(h)}function a(h){n.push(h)}function o(){t.setup(e)}function c(h){t.setupView(e,h)}let l={lightsArray:e,shadowsArray:n,camera:null,lights:t,transmissionRenderTarget:{}};return{init:s,state:l,setupLights:o,setupLightsView:c,pushLight:r,pushShadow:a}}function By(i){let t=new WeakMap;function e(s,r=0){let a=t.get(s),o;return a===void 0?(o=new Pp(i),t.set(s,[o])):r>=a.length?(o=new Pp(i),a.push(o)):o=a[r],o}function n(){t=new WeakMap}return{get:e,dispose:n}}var Vy=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,Hy=`uniform sampler2D shadow_pass;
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
}`;function Gy(i,t,e){let n=new aa,s=new jt,r=new jt,a=new ie,o=new No({depthPacking:Zd}),c=new Oo,l={},h=e.maxTextureSize,u={[gi]:Ke,[Ke]:gi,[an]:an},f=new ge({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new jt},radius:{value:4}},vertexShader:Vy,fragmentShader:Hy}),d=f.clone();d.defines.HORIZONTAL_PASS=1;let g=new Ee;g.setAttribute("position",new Te(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let x=new de(g,f),m=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Th;let p=this.type;this.render=function(S,A,R){if(m.enabled===!1||m.autoUpdate===!1&&m.needsUpdate===!1||S.length===0)return;let b=i.getRenderTarget(),M=i.getActiveCubeFace(),C=i.getActiveMipmapLevel(),L=i.state;L.setBlending(Mi),L.buffers.depth.getReversed()===!0?L.buffers.color.setClear(0,0,0,0):L.buffers.color.setClear(1,1,1,1),L.buffers.depth.setTest(!0),L.setScissorTest(!1);let D=p!==ti&&this.type===ti,U=p===ti&&this.type!==ti;for(let F=0,z=S.length;F<z;F++){let W=S[F],N=W.shadow;if(N===void 0){console.warn("THREE.WebGLShadowMap:",W,"has no shadow.");continue}if(N.autoUpdate===!1&&N.needsUpdate===!1)continue;s.copy(N.mapSize);let X=N.getFrameExtents();if(s.multiply(X),r.copy(N.mapSize),(s.x>h||s.y>h)&&(s.x>h&&(r.x=Math.floor(h/X.x),s.x=r.x*X.x,N.mapSize.x=r.x),s.y>h&&(r.y=Math.floor(h/X.y),s.y=r.y*X.y,N.mapSize.y=r.y)),N.map===null||D===!0||U===!0){let vt=this.type!==ti?{minFilter:rn,magFilter:rn}:{};N.map!==null&&N.map.dispose(),N.map=new Qn(s.x,s.y,vt),N.map.texture.name=W.name+".shadowMap",N.camera.updateProjectionMatrix()}i.setRenderTarget(N.map),i.clear();let it=N.getViewportCount();for(let vt=0;vt<it;vt++){let St=N.getViewport(vt);a.set(r.x*St.x,r.y*St.y,r.x*St.z,r.y*St.w),L.viewport(a),N.updateMatrices(W,vt),n=N.getFrustum(),v(A,R,N.camera,W,this.type)}N.isPointLightShadow!==!0&&this.type===ti&&_(N,R),N.needsUpdate=!1}p=this.type,m.needsUpdate=!1,i.setRenderTarget(b,M,C)};function _(S,A){let R=t.update(x);f.defines.VSM_SAMPLES!==S.blurSamples&&(f.defines.VSM_SAMPLES=S.blurSamples,d.defines.VSM_SAMPLES=S.blurSamples,f.needsUpdate=!0,d.needsUpdate=!0),S.mapPass===null&&(S.mapPass=new Qn(s.x,s.y)),f.uniforms.shadow_pass.value=S.map.texture,f.uniforms.resolution.value=S.mapSize,f.uniforms.radius.value=S.radius,i.setRenderTarget(S.mapPass),i.clear(),i.renderBufferDirect(A,null,R,f,x,null),d.uniforms.shadow_pass.value=S.mapPass.texture,d.uniforms.resolution.value=S.mapSize,d.uniforms.radius.value=S.radius,i.setRenderTarget(S.map),i.clear(),i.renderBufferDirect(A,null,R,d,x,null)}function y(S,A,R,b){let M=null,C=R.isPointLight===!0?S.customDistanceMaterial:S.customDepthMaterial;if(C!==void 0)M=C;else if(M=R.isPointLight===!0?c:o,i.localClippingEnabled&&A.clipShadows===!0&&Array.isArray(A.clippingPlanes)&&A.clippingPlanes.length!==0||A.displacementMap&&A.displacementScale!==0||A.alphaMap&&A.alphaTest>0||A.map&&A.alphaTest>0||A.alphaToCoverage===!0){let L=M.uuid,D=A.uuid,U=l[L];U===void 0&&(U={},l[L]=U);let F=U[D];F===void 0&&(F=M.clone(),U[D]=F,A.addEventListener("dispose",w)),M=F}if(M.visible=A.visible,M.wireframe=A.wireframe,b===ti?M.side=A.shadowSide!==null?A.shadowSide:A.side:M.side=A.shadowSide!==null?A.shadowSide:u[A.side],M.alphaMap=A.alphaMap,M.alphaTest=A.alphaToCoverage===!0?.5:A.alphaTest,M.map=A.map,M.clipShadows=A.clipShadows,M.clippingPlanes=A.clippingPlanes,M.clipIntersection=A.clipIntersection,M.displacementMap=A.displacementMap,M.displacementScale=A.displacementScale,M.displacementBias=A.displacementBias,M.wireframeLinewidth=A.wireframeLinewidth,M.linewidth=A.linewidth,R.isPointLight===!0&&M.isMeshDistanceMaterial===!0){let L=i.properties.get(M);L.light=R}return M}function v(S,A,R,b,M){if(S.visible===!1)return;if(S.layers.test(A.layers)&&(S.isMesh||S.isLine||S.isPoints)&&(S.castShadow||S.receiveShadow&&M===ti)&&(!S.frustumCulled||n.intersectsObject(S))){S.modelViewMatrix.multiplyMatrices(R.matrixWorldInverse,S.matrixWorld);let D=t.update(S),U=S.material;if(Array.isArray(U)){let F=D.groups;for(let z=0,W=F.length;z<W;z++){let N=F[z],X=U[N.materialIndex];if(X&&X.visible){let it=y(S,X,b,M);S.onBeforeShadow(i,S,A,R,D,it,N),i.renderBufferDirect(R,null,D,it,S,N),S.onAfterShadow(i,S,A,R,D,it,N)}}}else if(U.visible){let F=y(S,U,b,M);S.onBeforeShadow(i,S,A,R,D,F,null),i.renderBufferDirect(R,null,D,F,S,null),S.onAfterShadow(i,S,A,R,D,F,null)}}let L=S.children;for(let D=0,U=L.length;D<U;D++)v(L[D],A,R,b,M)}function w(S){S.target.removeEventListener("dispose",w);for(let R in l){let b=l[R],M=S.target.uuid;M in b&&(b[M].dispose(),delete b[M])}}}var Wy={[Ko]:jo,[Qo]:nc,[tc]:ic,[us]:ec,[jo]:Ko,[nc]:Qo,[ic]:tc,[ec]:us};function Xy(i,t){function e(){let k=!1,pt=new ie,yt=null,zt=new ie(0,0,0,0);return{setMask:function(mt){yt!==mt&&!k&&(i.colorMask(mt,mt,mt,mt),yt=mt)},setLocked:function(mt){k=mt},setClear:function(mt,ct,kt,Yt,ve){ve===!0&&(mt*=Yt,ct*=Yt,kt*=Yt),pt.set(mt,ct,kt,Yt),zt.equals(pt)===!1&&(i.clearColor(mt,ct,kt,Yt),zt.copy(pt))},reset:function(){k=!1,yt=null,zt.set(-1,0,0,0)}}}function n(){let k=!1,pt=!1,yt=null,zt=null,mt=null;return{setReversed:function(ct){if(pt!==ct){let kt=t.get("EXT_clip_control");ct?kt.clipControlEXT(kt.LOWER_LEFT_EXT,kt.ZERO_TO_ONE_EXT):kt.clipControlEXT(kt.LOWER_LEFT_EXT,kt.NEGATIVE_ONE_TO_ONE_EXT),pt=ct;let Yt=mt;mt=null,this.setClear(Yt)}},getReversed:function(){return pt},setTest:function(ct){ct?rt(i.DEPTH_TEST):q(i.DEPTH_TEST)},setMask:function(ct){yt!==ct&&!k&&(i.depthMask(ct),yt=ct)},setFunc:function(ct){if(pt&&(ct=Wy[ct]),zt!==ct){switch(ct){case Ko:i.depthFunc(i.NEVER);break;case jo:i.depthFunc(i.ALWAYS);break;case Qo:i.depthFunc(i.LESS);break;case us:i.depthFunc(i.LEQUAL);break;case tc:i.depthFunc(i.EQUAL);break;case ec:i.depthFunc(i.GEQUAL);break;case nc:i.depthFunc(i.GREATER);break;case ic:i.depthFunc(i.NOTEQUAL);break;default:i.depthFunc(i.LEQUAL)}zt=ct}},setLocked:function(ct){k=ct},setClear:function(ct){mt!==ct&&(pt&&(ct=1-ct),i.clearDepth(ct),mt=ct)},reset:function(){k=!1,yt=null,zt=null,mt=null,pt=!1}}}function s(){let k=!1,pt=null,yt=null,zt=null,mt=null,ct=null,kt=null,Yt=null,ve=null;return{setTest:function(le){k||(le?rt(i.STENCIL_TEST):q(i.STENCIL_TEST))},setMask:function(le){pt!==le&&!k&&(i.stencilMask(le),pt=le)},setFunc:function(le,oi,Yn){(yt!==le||zt!==oi||mt!==Yn)&&(i.stencilFunc(le,oi,Yn),yt=le,zt=oi,mt=Yn)},setOp:function(le,oi,Yn){(ct!==le||kt!==oi||Yt!==Yn)&&(i.stencilOp(le,oi,Yn),ct=le,kt=oi,Yt=Yn)},setLocked:function(le){k=le},setClear:function(le){ve!==le&&(i.clearStencil(le),ve=le)},reset:function(){k=!1,pt=null,yt=null,zt=null,mt=null,ct=null,kt=null,Yt=null,ve=null}}}let r=new e,a=new n,o=new s,c=new WeakMap,l=new WeakMap,h={},u={},f=new WeakMap,d=[],g=null,x=!1,m=null,p=null,_=null,y=null,v=null,w=null,S=null,A=new Qt(0,0,0),R=0,b=!1,M=null,C=null,L=null,D=null,U=null,F=i.getParameter(i.MAX_COMBINED_TEXTURE_IMAGE_UNITS),z=!1,W=0,N=i.getParameter(i.VERSION);N.indexOf("WebGL")!==-1?(W=parseFloat(/^WebGL (\d)/.exec(N)[1]),z=W>=1):N.indexOf("OpenGL ES")!==-1&&(W=parseFloat(/^OpenGL ES (\d)/.exec(N)[1]),z=W>=2);let X=null,it={},vt=i.getParameter(i.SCISSOR_BOX),St=i.getParameter(i.VIEWPORT),Rt=new ie().fromArray(vt),Xt=new ie().fromArray(St);function Nt(k,pt,yt,zt){let mt=new Uint8Array(4),ct=i.createTexture();i.bindTexture(k,ct),i.texParameteri(k,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(k,i.TEXTURE_MAG_FILTER,i.NEAREST);for(let kt=0;kt<yt;kt++)k===i.TEXTURE_3D||k===i.TEXTURE_2D_ARRAY?i.texImage3D(pt,0,i.RGBA,1,1,zt,0,i.RGBA,i.UNSIGNED_BYTE,mt):i.texImage2D(pt+kt,0,i.RGBA,1,1,0,i.RGBA,i.UNSIGNED_BYTE,mt);return ct}let $={};$[i.TEXTURE_2D]=Nt(i.TEXTURE_2D,i.TEXTURE_2D,1),$[i.TEXTURE_CUBE_MAP]=Nt(i.TEXTURE_CUBE_MAP,i.TEXTURE_CUBE_MAP_POSITIVE_X,6),$[i.TEXTURE_2D_ARRAY]=Nt(i.TEXTURE_2D_ARRAY,i.TEXTURE_2D_ARRAY,1,1),$[i.TEXTURE_3D]=Nt(i.TEXTURE_3D,i.TEXTURE_3D,1,1),r.setClear(0,0,0,1),a.setClear(1),o.setClear(0),rt(i.DEPTH_TEST),a.setFunc(us),lt(!1),K(Sh),rt(i.CULL_FACE),at(Mi);function rt(k){h[k]!==!0&&(i.enable(k),h[k]=!0)}function q(k){h[k]!==!1&&(i.disable(k),h[k]=!1)}function Q(k,pt){return u[k]!==pt?(i.bindFramebuffer(k,pt),u[k]=pt,k===i.DRAW_FRAMEBUFFER&&(u[i.FRAMEBUFFER]=pt),k===i.FRAMEBUFFER&&(u[i.DRAW_FRAMEBUFFER]=pt),!0):!1}function st(k,pt){let yt=d,zt=!1;if(k){yt=f.get(pt),yt===void 0&&(yt=[],f.set(pt,yt));let mt=k.textures;if(yt.length!==mt.length||yt[0]!==i.COLOR_ATTACHMENT0){for(let ct=0,kt=mt.length;ct<kt;ct++)yt[ct]=i.COLOR_ATTACHMENT0+ct;yt.length=mt.length,zt=!0}}else yt[0]!==i.BACK&&(yt[0]=i.BACK,zt=!0);zt&&i.drawBuffers(yt)}function dt(k){return g!==k?(i.useProgram(k),g=k,!0):!1}let xt={[Hi]:i.FUNC_ADD,[_d]:i.FUNC_SUBTRACT,[Md]:i.FUNC_REVERSE_SUBTRACT};xt[bd]=i.MIN,xt[wd]=i.MAX;let I={[Sd]:i.ZERO,[Td]:i.ONE,[Ad]:i.SRC_COLOR,[To]:i.SRC_ALPHA,[Ld]:i.SRC_ALPHA_SATURATE,[Id]:i.DST_COLOR,[Cd]:i.DST_ALPHA,[Ed]:i.ONE_MINUS_SRC_COLOR,[Ao]:i.ONE_MINUS_SRC_ALPHA,[Pd]:i.ONE_MINUS_DST_COLOR,[Rd]:i.ONE_MINUS_DST_ALPHA,[Dd]:i.CONSTANT_COLOR,[Ud]:i.ONE_MINUS_CONSTANT_COLOR,[zd]:i.CONSTANT_ALPHA,[Fd]:i.ONE_MINUS_CONSTANT_ALPHA};function at(k,pt,yt,zt,mt,ct,kt,Yt,ve,le){if(k===Mi){x===!0&&(q(i.BLEND),x=!1);return}if(x===!1&&(rt(i.BLEND),x=!0),k!==yd){if(k!==m||le!==b){if((p!==Hi||v!==Hi)&&(i.blendEquation(i.FUNC_ADD),p=Hi,v=Hi),le)switch(k){case hs:i.blendFuncSeparate(i.ONE,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case Ah:i.blendFunc(i.ONE,i.ONE);break;case Eh:i.blendFuncSeparate(i.ZERO,i.ONE_MINUS_SRC_COLOR,i.ZERO,i.ONE);break;case Ch:i.blendFuncSeparate(i.DST_COLOR,i.ONE_MINUS_SRC_ALPHA,i.ZERO,i.ONE);break;default:console.error("THREE.WebGLState: Invalid blending: ",k);break}else switch(k){case hs:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case Ah:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE,i.ONE,i.ONE);break;case Eh:console.error("THREE.WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case Ch:console.error("THREE.WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:console.error("THREE.WebGLState: Invalid blending: ",k);break}_=null,y=null,w=null,S=null,A.set(0,0,0),R=0,m=k,b=le}return}mt=mt||pt,ct=ct||yt,kt=kt||zt,(pt!==p||mt!==v)&&(i.blendEquationSeparate(xt[pt],xt[mt]),p=pt,v=mt),(yt!==_||zt!==y||ct!==w||kt!==S)&&(i.blendFuncSeparate(I[yt],I[zt],I[ct],I[kt]),_=yt,y=zt,w=ct,S=kt),(Yt.equals(A)===!1||ve!==R)&&(i.blendColor(Yt.r,Yt.g,Yt.b,ve),A.copy(Yt),R=ve),m=k,b=!1}function tt(k,pt){k.side===an?q(i.CULL_FACE):rt(i.CULL_FACE);let yt=k.side===Ke;pt&&(yt=!yt),lt(yt),k.blending===hs&&k.transparent===!1?at(Mi):at(k.blending,k.blendEquation,k.blendSrc,k.blendDst,k.blendEquationAlpha,k.blendSrcAlpha,k.blendDstAlpha,k.blendColor,k.blendAlpha,k.premultipliedAlpha),a.setFunc(k.depthFunc),a.setTest(k.depthTest),a.setMask(k.depthWrite),r.setMask(k.colorWrite);let zt=k.stencilWrite;o.setTest(zt),zt&&(o.setMask(k.stencilWriteMask),o.setFunc(k.stencilFunc,k.stencilRef,k.stencilFuncMask),o.setOp(k.stencilFail,k.stencilZFail,k.stencilZPass)),ht(k.polygonOffset,k.polygonOffsetFactor,k.polygonOffsetUnits),k.alphaToCoverage===!0?rt(i.SAMPLE_ALPHA_TO_COVERAGE):q(i.SAMPLE_ALPHA_TO_COVERAGE)}function lt(k){M!==k&&(k?i.frontFace(i.CW):i.frontFace(i.CCW),M=k)}function K(k){k!==gd?(rt(i.CULL_FACE),k!==C&&(k===Sh?i.cullFace(i.BACK):k===xd?i.cullFace(i.FRONT):i.cullFace(i.FRONT_AND_BACK))):q(i.CULL_FACE),C=k}function _t(k){k!==L&&(z&&i.lineWidth(k),L=k)}function ht(k,pt,yt){k?(rt(i.POLYGON_OFFSET_FILL),(D!==pt||U!==yt)&&(i.polygonOffset(pt,yt),D=pt,U=yt)):q(i.POLYGON_OFFSET_FILL)}function At(k){k?rt(i.SCISSOR_TEST):q(i.SCISSOR_TEST)}function Zt(k){k===void 0&&(k=i.TEXTURE0+F-1),X!==k&&(i.activeTexture(k),X=k)}function te(k,pt,yt){yt===void 0&&(X===null?yt=i.TEXTURE0+F-1:yt=X);let zt=it[yt];zt===void 0&&(zt={type:void 0,texture:void 0},it[yt]=zt),(zt.type!==k||zt.texture!==pt)&&(X!==yt&&(i.activeTexture(yt),X=yt),i.bindTexture(k,pt||$[k]),zt.type=k,zt.texture=pt)}function P(){let k=it[X];k!==void 0&&k.type!==void 0&&(i.bindTexture(k.type,null),k.type=void 0,k.texture=void 0)}function T(){try{i.compressedTexImage2D(...arguments)}catch(k){console.error("THREE.WebGLState:",k)}}function G(){try{i.compressedTexImage3D(...arguments)}catch(k){console.error("THREE.WebGLState:",k)}}function j(){try{i.texSubImage2D(...arguments)}catch(k){console.error("THREE.WebGLState:",k)}}function ot(){try{i.texSubImage3D(...arguments)}catch(k){console.error("THREE.WebGLState:",k)}}function Z(){try{i.compressedTexSubImage2D(...arguments)}catch(k){console.error("THREE.WebGLState:",k)}}function Tt(){try{i.compressedTexSubImage3D(...arguments)}catch(k){console.error("THREE.WebGLState:",k)}}function ut(){try{i.texStorage2D(...arguments)}catch(k){console.error("THREE.WebGLState:",k)}}function It(){try{i.texStorage3D(...arguments)}catch(k){console.error("THREE.WebGLState:",k)}}function Dt(){try{i.texImage2D(...arguments)}catch(k){console.error("THREE.WebGLState:",k)}}function ft(){try{i.texImage3D(...arguments)}catch(k){console.error("THREE.WebGLState:",k)}}function Mt(k){Rt.equals(k)===!1&&(i.scissor(k.x,k.y,k.z,k.w),Rt.copy(k))}function Ot(k){Xt.equals(k)===!1&&(i.viewport(k.x,k.y,k.z,k.w),Xt.copy(k))}function Ut(k,pt){let yt=l.get(pt);yt===void 0&&(yt=new WeakMap,l.set(pt,yt));let zt=yt.get(k);zt===void 0&&(zt=i.getUniformBlockIndex(pt,k.name),yt.set(k,zt))}function bt(k,pt){let zt=l.get(pt).get(k);c.get(pt)!==zt&&(i.uniformBlockBinding(pt,zt,k.__bindingPointIndex),c.set(pt,zt))}function qt(){i.disable(i.BLEND),i.disable(i.CULL_FACE),i.disable(i.DEPTH_TEST),i.disable(i.POLYGON_OFFSET_FILL),i.disable(i.SCISSOR_TEST),i.disable(i.STENCIL_TEST),i.disable(i.SAMPLE_ALPHA_TO_COVERAGE),i.blendEquation(i.FUNC_ADD),i.blendFunc(i.ONE,i.ZERO),i.blendFuncSeparate(i.ONE,i.ZERO,i.ONE,i.ZERO),i.blendColor(0,0,0,0),i.colorMask(!0,!0,!0,!0),i.clearColor(0,0,0,0),i.depthMask(!0),i.depthFunc(i.LESS),a.setReversed(!1),i.clearDepth(1),i.stencilMask(4294967295),i.stencilFunc(i.ALWAYS,0,4294967295),i.stencilOp(i.KEEP,i.KEEP,i.KEEP),i.clearStencil(0),i.cullFace(i.BACK),i.frontFace(i.CCW),i.polygonOffset(0,0),i.activeTexture(i.TEXTURE0),i.bindFramebuffer(i.FRAMEBUFFER,null),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),i.bindFramebuffer(i.READ_FRAMEBUFFER,null),i.useProgram(null),i.lineWidth(1),i.scissor(0,0,i.canvas.width,i.canvas.height),i.viewport(0,0,i.canvas.width,i.canvas.height),h={},X=null,it={},u={},f=new WeakMap,d=[],g=null,x=!1,m=null,p=null,_=null,y=null,v=null,w=null,S=null,A=new Qt(0,0,0),R=0,b=!1,M=null,C=null,L=null,D=null,U=null,Rt.set(0,0,i.canvas.width,i.canvas.height),Xt.set(0,0,i.canvas.width,i.canvas.height),r.reset(),a.reset(),o.reset()}return{buffers:{color:r,depth:a,stencil:o},enable:rt,disable:q,bindFramebuffer:Q,drawBuffers:st,useProgram:dt,setBlending:at,setMaterial:tt,setFlipSided:lt,setCullFace:K,setLineWidth:_t,setPolygonOffset:ht,setScissorTest:At,activeTexture:Zt,bindTexture:te,unbindTexture:P,compressedTexImage2D:T,compressedTexImage3D:G,texImage2D:Dt,texImage3D:ft,updateUBOMapping:Ut,uniformBlockBinding:bt,texStorage2D:ut,texStorage3D:It,texSubImage2D:j,texSubImage3D:ot,compressedTexSubImage2D:Z,compressedTexSubImage3D:Tt,scissor:Mt,viewport:Ot,reset:qt}}function qy(i,t,e,n,s,r,a){let o=t.has("WEBGL_multisampled_render_to_texture")?t.get("WEBGL_multisampled_render_to_texture"):null,c=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),l=new jt,h=new WeakMap,u,f=new WeakMap,d=!1;try{d=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function g(P,T){return d?new OffscreenCanvas(P,T):Zr("canvas")}function x(P,T,G){let j=1,ot=te(P);if((ot.width>G||ot.height>G)&&(j=G/Math.max(ot.width,ot.height)),j<1)if(typeof HTMLImageElement<"u"&&P instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&P instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&P instanceof ImageBitmap||typeof VideoFrame<"u"&&P instanceof VideoFrame){let Z=Math.floor(j*ot.width),Tt=Math.floor(j*ot.height);u===void 0&&(u=g(Z,Tt));let ut=T?g(Z,Tt):u;return ut.width=Z,ut.height=Tt,ut.getContext("2d").drawImage(P,0,0,Z,Tt),console.warn("THREE.WebGLRenderer: Texture has been resized from ("+ot.width+"x"+ot.height+") to ("+Z+"x"+Tt+")."),ut}else return"data"in P&&console.warn("THREE.WebGLRenderer: Image in DataTexture is too big ("+ot.width+"x"+ot.height+")."),P;return P}function m(P){return P.generateMipmaps}function p(P){i.generateMipmap(P)}function _(P){return P.isWebGLCubeRenderTarget?i.TEXTURE_CUBE_MAP:P.isWebGL3DRenderTarget?i.TEXTURE_3D:P.isWebGLArrayRenderTarget||P.isCompressedArrayTexture?i.TEXTURE_2D_ARRAY:i.TEXTURE_2D}function y(P,T,G,j,ot=!1){if(P!==null){if(i[P]!==void 0)return i[P];console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '"+P+"'")}let Z=T;if(T===i.RED&&(G===i.FLOAT&&(Z=i.R32F),G===i.HALF_FLOAT&&(Z=i.R16F),G===i.UNSIGNED_BYTE&&(Z=i.R8)),T===i.RED_INTEGER&&(G===i.UNSIGNED_BYTE&&(Z=i.R8UI),G===i.UNSIGNED_SHORT&&(Z=i.R16UI),G===i.UNSIGNED_INT&&(Z=i.R32UI),G===i.BYTE&&(Z=i.R8I),G===i.SHORT&&(Z=i.R16I),G===i.INT&&(Z=i.R32I)),T===i.RG&&(G===i.FLOAT&&(Z=i.RG32F),G===i.HALF_FLOAT&&(Z=i.RG16F),G===i.UNSIGNED_BYTE&&(Z=i.RG8)),T===i.RG_INTEGER&&(G===i.UNSIGNED_BYTE&&(Z=i.RG8UI),G===i.UNSIGNED_SHORT&&(Z=i.RG16UI),G===i.UNSIGNED_INT&&(Z=i.RG32UI),G===i.BYTE&&(Z=i.RG8I),G===i.SHORT&&(Z=i.RG16I),G===i.INT&&(Z=i.RG32I)),T===i.RGB_INTEGER&&(G===i.UNSIGNED_BYTE&&(Z=i.RGB8UI),G===i.UNSIGNED_SHORT&&(Z=i.RGB16UI),G===i.UNSIGNED_INT&&(Z=i.RGB32UI),G===i.BYTE&&(Z=i.RGB8I),G===i.SHORT&&(Z=i.RGB16I),G===i.INT&&(Z=i.RGB32I)),T===i.RGBA_INTEGER&&(G===i.UNSIGNED_BYTE&&(Z=i.RGBA8UI),G===i.UNSIGNED_SHORT&&(Z=i.RGBA16UI),G===i.UNSIGNED_INT&&(Z=i.RGBA32UI),G===i.BYTE&&(Z=i.RGBA8I),G===i.SHORT&&(Z=i.RGBA16I),G===i.INT&&(Z=i.RGBA32I)),T===i.RGB&&(G===i.UNSIGNED_INT_5_9_9_9_REV&&(Z=i.RGB9_E5),G===i.UNSIGNED_INT_10F_11F_11F_REV&&(Z=i.R11F_G11F_B10F)),T===i.RGBA){let Tt=ot?qr:se.getTransfer(j);G===i.FLOAT&&(Z=i.RGBA32F),G===i.HALF_FLOAT&&(Z=i.RGBA16F),G===i.UNSIGNED_BYTE&&(Z=Tt===ue?i.SRGB8_ALPHA8:i.RGBA8),G===i.UNSIGNED_SHORT_4_4_4_4&&(Z=i.RGBA4),G===i.UNSIGNED_SHORT_5_5_5_1&&(Z=i.RGB5_A1)}return(Z===i.R16F||Z===i.R32F||Z===i.RG16F||Z===i.RG32F||Z===i.RGBA16F||Z===i.RGBA32F)&&t.get("EXT_color_buffer_float"),Z}function v(P,T){let G;return P?T===null||T===qi||T===dr?G=i.DEPTH24_STENCIL8:T===ni?G=i.DEPTH32F_STENCIL8:T===ur&&(G=i.DEPTH24_STENCIL8,console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):T===null||T===qi||T===dr?G=i.DEPTH_COMPONENT24:T===ni?G=i.DEPTH_COMPONENT32F:T===ur&&(G=i.DEPTH_COMPONENT16),G}function w(P,T){return m(P)===!0||P.isFramebufferTexture&&P.minFilter!==rn&&P.minFilter!==$e?Math.log2(Math.max(T.width,T.height))+1:P.mipmaps!==void 0&&P.mipmaps.length>0?P.mipmaps.length:P.isCompressedTexture&&Array.isArray(P.image)?T.mipmaps.length:1}function S(P){let T=P.target;T.removeEventListener("dispose",S),R(T),T.isVideoTexture&&h.delete(T)}function A(P){let T=P.target;T.removeEventListener("dispose",A),M(T)}function R(P){let T=n.get(P);if(T.__webglInit===void 0)return;let G=P.source,j=f.get(G);if(j){let ot=j[T.__cacheKey];ot.usedTimes--,ot.usedTimes===0&&b(P),Object.keys(j).length===0&&f.delete(G)}n.remove(P)}function b(P){let T=n.get(P);i.deleteTexture(T.__webglTexture);let G=P.source,j=f.get(G);delete j[T.__cacheKey],a.memory.textures--}function M(P){let T=n.get(P);if(P.depthTexture&&(P.depthTexture.dispose(),n.remove(P.depthTexture)),P.isWebGLCubeRenderTarget)for(let j=0;j<6;j++){if(Array.isArray(T.__webglFramebuffer[j]))for(let ot=0;ot<T.__webglFramebuffer[j].length;ot++)i.deleteFramebuffer(T.__webglFramebuffer[j][ot]);else i.deleteFramebuffer(T.__webglFramebuffer[j]);T.__webglDepthbuffer&&i.deleteRenderbuffer(T.__webglDepthbuffer[j])}else{if(Array.isArray(T.__webglFramebuffer))for(let j=0;j<T.__webglFramebuffer.length;j++)i.deleteFramebuffer(T.__webglFramebuffer[j]);else i.deleteFramebuffer(T.__webglFramebuffer);if(T.__webglDepthbuffer&&i.deleteRenderbuffer(T.__webglDepthbuffer),T.__webglMultisampledFramebuffer&&i.deleteFramebuffer(T.__webglMultisampledFramebuffer),T.__webglColorRenderbuffer)for(let j=0;j<T.__webglColorRenderbuffer.length;j++)T.__webglColorRenderbuffer[j]&&i.deleteRenderbuffer(T.__webglColorRenderbuffer[j]);T.__webglDepthRenderbuffer&&i.deleteRenderbuffer(T.__webglDepthRenderbuffer)}let G=P.textures;for(let j=0,ot=G.length;j<ot;j++){let Z=n.get(G[j]);Z.__webglTexture&&(i.deleteTexture(Z.__webglTexture),a.memory.textures--),n.remove(G[j])}n.remove(P)}let C=0;function L(){C=0}function D(){let P=C;return P>=s.maxTextures&&console.warn("THREE.WebGLTextures: Trying to use "+P+" texture units while this GPU supports only "+s.maxTextures),C+=1,P}function U(P){let T=[];return T.push(P.wrapS),T.push(P.wrapT),T.push(P.wrapR||0),T.push(P.magFilter),T.push(P.minFilter),T.push(P.anisotropy),T.push(P.internalFormat),T.push(P.format),T.push(P.type),T.push(P.generateMipmaps),T.push(P.premultiplyAlpha),T.push(P.flipY),T.push(P.unpackAlignment),T.push(P.colorSpace),T.join()}function F(P,T){let G=n.get(P);if(P.isVideoTexture&&At(P),P.isRenderTargetTexture===!1&&P.isExternalTexture!==!0&&P.version>0&&G.__version!==P.version){let j=P.image;if(j===null)console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");else if(j.complete===!1)console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");else{$(G,P,T);return}}else P.isExternalTexture&&(G.__webglTexture=P.sourceTexture?P.sourceTexture:null);e.bindTexture(i.TEXTURE_2D,G.__webglTexture,i.TEXTURE0+T)}function z(P,T){let G=n.get(P);if(P.isRenderTargetTexture===!1&&P.version>0&&G.__version!==P.version){$(G,P,T);return}e.bindTexture(i.TEXTURE_2D_ARRAY,G.__webglTexture,i.TEXTURE0+T)}function W(P,T){let G=n.get(P);if(P.isRenderTargetTexture===!1&&P.version>0&&G.__version!==P.version){$(G,P,T);return}e.bindTexture(i.TEXTURE_3D,G.__webglTexture,i.TEXTURE0+T)}function N(P,T){let G=n.get(P);if(P.version>0&&G.__version!==P.version){rt(G,P,T);return}e.bindTexture(i.TEXTURE_CUBE_MAP,G.__webglTexture,i.TEXTURE0+T)}let X={[sr]:i.REPEAT,[Bi]:i.CLAMP_TO_EDGE,[Eo]:i.MIRRORED_REPEAT},it={[rn]:i.NEAREST,[qd]:i.NEAREST_MIPMAP_NEAREST,[fa]:i.NEAREST_MIPMAP_LINEAR,[$e]:i.LINEAR,[ac]:i.LINEAR_MIPMAP_NEAREST,[ei]:i.LINEAR_MIPMAP_LINEAR},vt={[Kd]:i.NEVER,[ip]:i.ALWAYS,[jd]:i.LESS,[Bh]:i.LEQUAL,[Qd]:i.EQUAL,[np]:i.GEQUAL,[tp]:i.GREATER,[ep]:i.NOTEQUAL};function St(P,T){if(T.type===ni&&t.has("OES_texture_float_linear")===!1&&(T.magFilter===$e||T.magFilter===ac||T.magFilter===fa||T.magFilter===ei||T.minFilter===$e||T.minFilter===ac||T.minFilter===fa||T.minFilter===ei)&&console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),i.texParameteri(P,i.TEXTURE_WRAP_S,X[T.wrapS]),i.texParameteri(P,i.TEXTURE_WRAP_T,X[T.wrapT]),(P===i.TEXTURE_3D||P===i.TEXTURE_2D_ARRAY)&&i.texParameteri(P,i.TEXTURE_WRAP_R,X[T.wrapR]),i.texParameteri(P,i.TEXTURE_MAG_FILTER,it[T.magFilter]),i.texParameteri(P,i.TEXTURE_MIN_FILTER,it[T.minFilter]),T.compareFunction&&(i.texParameteri(P,i.TEXTURE_COMPARE_MODE,i.COMPARE_REF_TO_TEXTURE),i.texParameteri(P,i.TEXTURE_COMPARE_FUNC,vt[T.compareFunction])),t.has("EXT_texture_filter_anisotropic")===!0){if(T.magFilter===rn||T.minFilter!==fa&&T.minFilter!==ei||T.type===ni&&t.has("OES_texture_float_linear")===!1)return;if(T.anisotropy>1||n.get(T).__currentAnisotropy){let G=t.get("EXT_texture_filter_anisotropic");i.texParameterf(P,G.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(T.anisotropy,s.getMaxAnisotropy())),n.get(T).__currentAnisotropy=T.anisotropy}}}function Rt(P,T){let G=!1;P.__webglInit===void 0&&(P.__webglInit=!0,T.addEventListener("dispose",S));let j=T.source,ot=f.get(j);ot===void 0&&(ot={},f.set(j,ot));let Z=U(T);if(Z!==P.__cacheKey){ot[Z]===void 0&&(ot[Z]={texture:i.createTexture(),usedTimes:0},a.memory.textures++,G=!0),ot[Z].usedTimes++;let Tt=ot[P.__cacheKey];Tt!==void 0&&(ot[P.__cacheKey].usedTimes--,Tt.usedTimes===0&&b(T)),P.__cacheKey=Z,P.__webglTexture=ot[Z].texture}return G}function Xt(P,T,G){return Math.floor(Math.floor(P/G)/T)}function Nt(P,T,G,j){let Z=P.updateRanges;if(Z.length===0)e.texSubImage2D(i.TEXTURE_2D,0,0,0,T.width,T.height,G,j,T.data);else{Z.sort((ft,Mt)=>ft.start-Mt.start);let Tt=0;for(let ft=1;ft<Z.length;ft++){let Mt=Z[Tt],Ot=Z[ft],Ut=Mt.start+Mt.count,bt=Xt(Ot.start,T.width,4),qt=Xt(Mt.start,T.width,4);Ot.start<=Ut+1&&bt===qt&&Xt(Ot.start+Ot.count-1,T.width,4)===bt?Mt.count=Math.max(Mt.count,Ot.start+Ot.count-Mt.start):(++Tt,Z[Tt]=Ot)}Z.length=Tt+1;let ut=i.getParameter(i.UNPACK_ROW_LENGTH),It=i.getParameter(i.UNPACK_SKIP_PIXELS),Dt=i.getParameter(i.UNPACK_SKIP_ROWS);i.pixelStorei(i.UNPACK_ROW_LENGTH,T.width);for(let ft=0,Mt=Z.length;ft<Mt;ft++){let Ot=Z[ft],Ut=Math.floor(Ot.start/4),bt=Math.ceil(Ot.count/4),qt=Ut%T.width,k=Math.floor(Ut/T.width),pt=bt,yt=1;i.pixelStorei(i.UNPACK_SKIP_PIXELS,qt),i.pixelStorei(i.UNPACK_SKIP_ROWS,k),e.texSubImage2D(i.TEXTURE_2D,0,qt,k,pt,yt,G,j,T.data)}P.clearUpdateRanges(),i.pixelStorei(i.UNPACK_ROW_LENGTH,ut),i.pixelStorei(i.UNPACK_SKIP_PIXELS,It),i.pixelStorei(i.UNPACK_SKIP_ROWS,Dt)}}function $(P,T,G){let j=i.TEXTURE_2D;(T.isDataArrayTexture||T.isCompressedArrayTexture)&&(j=i.TEXTURE_2D_ARRAY),T.isData3DTexture&&(j=i.TEXTURE_3D);let ot=Rt(P,T),Z=T.source;e.bindTexture(j,P.__webglTexture,i.TEXTURE0+G);let Tt=n.get(Z);if(Z.version!==Tt.__version||ot===!0){e.activeTexture(i.TEXTURE0+G);let ut=se.getPrimaries(se.workingColorSpace),It=T.colorSpace===wi?null:se.getPrimaries(T.colorSpace),Dt=T.colorSpace===wi||ut===It?i.NONE:i.BROWSER_DEFAULT_WEBGL;i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,T.flipY),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,T.premultiplyAlpha),i.pixelStorei(i.UNPACK_ALIGNMENT,T.unpackAlignment),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,Dt);let ft=x(T.image,!1,s.maxTextureSize);ft=Zt(T,ft);let Mt=r.convert(T.format,T.colorSpace),Ot=r.convert(T.type),Ut=y(T.internalFormat,Mt,Ot,T.colorSpace,T.isVideoTexture);St(j,T);let bt,qt=T.mipmaps,k=T.isVideoTexture!==!0,pt=Tt.__version===void 0||ot===!0,yt=Z.dataReady,zt=w(T,ft);if(T.isDepthTexture)Ut=v(T.format===pr,T.type),pt&&(k?e.texStorage2D(i.TEXTURE_2D,1,Ut,ft.width,ft.height):e.texImage2D(i.TEXTURE_2D,0,Ut,ft.width,ft.height,0,Mt,Ot,null));else if(T.isDataTexture)if(qt.length>0){k&&pt&&e.texStorage2D(i.TEXTURE_2D,zt,Ut,qt[0].width,qt[0].height);for(let mt=0,ct=qt.length;mt<ct;mt++)bt=qt[mt],k?yt&&e.texSubImage2D(i.TEXTURE_2D,mt,0,0,bt.width,bt.height,Mt,Ot,bt.data):e.texImage2D(i.TEXTURE_2D,mt,Ut,bt.width,bt.height,0,Mt,Ot,bt.data);T.generateMipmaps=!1}else k?(pt&&e.texStorage2D(i.TEXTURE_2D,zt,Ut,ft.width,ft.height),yt&&Nt(T,ft,Mt,Ot)):e.texImage2D(i.TEXTURE_2D,0,Ut,ft.width,ft.height,0,Mt,Ot,ft.data);else if(T.isCompressedTexture)if(T.isCompressedArrayTexture){k&&pt&&e.texStorage3D(i.TEXTURE_2D_ARRAY,zt,Ut,qt[0].width,qt[0].height,ft.depth);for(let mt=0,ct=qt.length;mt<ct;mt++)if(bt=qt[mt],T.format!==on)if(Mt!==null)if(k){if(yt)if(T.layerUpdates.size>0){let kt=qh(bt.width,bt.height,T.format,T.type);for(let Yt of T.layerUpdates){let ve=bt.data.subarray(Yt*kt/bt.data.BYTES_PER_ELEMENT,(Yt+1)*kt/bt.data.BYTES_PER_ELEMENT);e.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,mt,0,0,Yt,bt.width,bt.height,1,Mt,ve)}T.clearLayerUpdates()}else e.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,mt,0,0,0,bt.width,bt.height,ft.depth,Mt,bt.data)}else e.compressedTexImage3D(i.TEXTURE_2D_ARRAY,mt,Ut,bt.width,bt.height,ft.depth,0,bt.data,0,0);else console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else k?yt&&e.texSubImage3D(i.TEXTURE_2D_ARRAY,mt,0,0,0,bt.width,bt.height,ft.depth,Mt,Ot,bt.data):e.texImage3D(i.TEXTURE_2D_ARRAY,mt,Ut,bt.width,bt.height,ft.depth,0,Mt,Ot,bt.data)}else{k&&pt&&e.texStorage2D(i.TEXTURE_2D,zt,Ut,qt[0].width,qt[0].height);for(let mt=0,ct=qt.length;mt<ct;mt++)bt=qt[mt],T.format!==on?Mt!==null?k?yt&&e.compressedTexSubImage2D(i.TEXTURE_2D,mt,0,0,bt.width,bt.height,Mt,bt.data):e.compressedTexImage2D(i.TEXTURE_2D,mt,Ut,bt.width,bt.height,0,bt.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):k?yt&&e.texSubImage2D(i.TEXTURE_2D,mt,0,0,bt.width,bt.height,Mt,Ot,bt.data):e.texImage2D(i.TEXTURE_2D,mt,Ut,bt.width,bt.height,0,Mt,Ot,bt.data)}else if(T.isDataArrayTexture)if(k){if(pt&&e.texStorage3D(i.TEXTURE_2D_ARRAY,zt,Ut,ft.width,ft.height,ft.depth),yt)if(T.layerUpdates.size>0){let mt=qh(ft.width,ft.height,T.format,T.type);for(let ct of T.layerUpdates){let kt=ft.data.subarray(ct*mt/ft.data.BYTES_PER_ELEMENT,(ct+1)*mt/ft.data.BYTES_PER_ELEMENT);e.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,ct,ft.width,ft.height,1,Mt,Ot,kt)}T.clearLayerUpdates()}else e.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,0,ft.width,ft.height,ft.depth,Mt,Ot,ft.data)}else e.texImage3D(i.TEXTURE_2D_ARRAY,0,Ut,ft.width,ft.height,ft.depth,0,Mt,Ot,ft.data);else if(T.isData3DTexture)k?(pt&&e.texStorage3D(i.TEXTURE_3D,zt,Ut,ft.width,ft.height,ft.depth),yt&&e.texSubImage3D(i.TEXTURE_3D,0,0,0,0,ft.width,ft.height,ft.depth,Mt,Ot,ft.data)):e.texImage3D(i.TEXTURE_3D,0,Ut,ft.width,ft.height,ft.depth,0,Mt,Ot,ft.data);else if(T.isFramebufferTexture){if(pt)if(k)e.texStorage2D(i.TEXTURE_2D,zt,Ut,ft.width,ft.height);else{let mt=ft.width,ct=ft.height;for(let kt=0;kt<zt;kt++)e.texImage2D(i.TEXTURE_2D,kt,Ut,mt,ct,0,Mt,Ot,null),mt>>=1,ct>>=1}}else if(qt.length>0){if(k&&pt){let mt=te(qt[0]);e.texStorage2D(i.TEXTURE_2D,zt,Ut,mt.width,mt.height)}for(let mt=0,ct=qt.length;mt<ct;mt++)bt=qt[mt],k?yt&&e.texSubImage2D(i.TEXTURE_2D,mt,0,0,Mt,Ot,bt):e.texImage2D(i.TEXTURE_2D,mt,Ut,Mt,Ot,bt);T.generateMipmaps=!1}else if(k){if(pt){let mt=te(ft);e.texStorage2D(i.TEXTURE_2D,zt,Ut,mt.width,mt.height)}yt&&e.texSubImage2D(i.TEXTURE_2D,0,0,0,Mt,Ot,ft)}else e.texImage2D(i.TEXTURE_2D,0,Ut,Mt,Ot,ft);m(T)&&p(j),Tt.__version=Z.version,T.onUpdate&&T.onUpdate(T)}P.__version=T.version}function rt(P,T,G){if(T.image.length!==6)return;let j=Rt(P,T),ot=T.source;e.bindTexture(i.TEXTURE_CUBE_MAP,P.__webglTexture,i.TEXTURE0+G);let Z=n.get(ot);if(ot.version!==Z.__version||j===!0){e.activeTexture(i.TEXTURE0+G);let Tt=se.getPrimaries(se.workingColorSpace),ut=T.colorSpace===wi?null:se.getPrimaries(T.colorSpace),It=T.colorSpace===wi||Tt===ut?i.NONE:i.BROWSER_DEFAULT_WEBGL;i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,T.flipY),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,T.premultiplyAlpha),i.pixelStorei(i.UNPACK_ALIGNMENT,T.unpackAlignment),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,It);let Dt=T.isCompressedTexture||T.image[0].isCompressedTexture,ft=T.image[0]&&T.image[0].isDataTexture,Mt=[];for(let ct=0;ct<6;ct++)!Dt&&!ft?Mt[ct]=x(T.image[ct],!0,s.maxCubemapSize):Mt[ct]=ft?T.image[ct].image:T.image[ct],Mt[ct]=Zt(T,Mt[ct]);let Ot=Mt[0],Ut=r.convert(T.format,T.colorSpace),bt=r.convert(T.type),qt=y(T.internalFormat,Ut,bt,T.colorSpace),k=T.isVideoTexture!==!0,pt=Z.__version===void 0||j===!0,yt=ot.dataReady,zt=w(T,Ot);St(i.TEXTURE_CUBE_MAP,T);let mt;if(Dt){k&&pt&&e.texStorage2D(i.TEXTURE_CUBE_MAP,zt,qt,Ot.width,Ot.height);for(let ct=0;ct<6;ct++){mt=Mt[ct].mipmaps;for(let kt=0;kt<mt.length;kt++){let Yt=mt[kt];T.format!==on?Ut!==null?k?yt&&e.compressedTexSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ct,kt,0,0,Yt.width,Yt.height,Ut,Yt.data):e.compressedTexImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ct,kt,qt,Yt.width,Yt.height,0,Yt.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):k?yt&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ct,kt,0,0,Yt.width,Yt.height,Ut,bt,Yt.data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ct,kt,qt,Yt.width,Yt.height,0,Ut,bt,Yt.data)}}}else{if(mt=T.mipmaps,k&&pt){mt.length>0&&zt++;let ct=te(Mt[0]);e.texStorage2D(i.TEXTURE_CUBE_MAP,zt,qt,ct.width,ct.height)}for(let ct=0;ct<6;ct++)if(ft){k?yt&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ct,0,0,0,Mt[ct].width,Mt[ct].height,Ut,bt,Mt[ct].data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ct,0,qt,Mt[ct].width,Mt[ct].height,0,Ut,bt,Mt[ct].data);for(let kt=0;kt<mt.length;kt++){let ve=mt[kt].image[ct].image;k?yt&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ct,kt+1,0,0,ve.width,ve.height,Ut,bt,ve.data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ct,kt+1,qt,ve.width,ve.height,0,Ut,bt,ve.data)}}else{k?yt&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ct,0,0,0,Ut,bt,Mt[ct]):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ct,0,qt,Ut,bt,Mt[ct]);for(let kt=0;kt<mt.length;kt++){let Yt=mt[kt];k?yt&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ct,kt+1,0,0,Ut,bt,Yt.image[ct]):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ct,kt+1,qt,Ut,bt,Yt.image[ct])}}}m(T)&&p(i.TEXTURE_CUBE_MAP),Z.__version=ot.version,T.onUpdate&&T.onUpdate(T)}P.__version=T.version}function q(P,T,G,j,ot,Z){let Tt=r.convert(G.format,G.colorSpace),ut=r.convert(G.type),It=y(G.internalFormat,Tt,ut,G.colorSpace),Dt=n.get(T),ft=n.get(G);if(ft.__renderTarget=T,!Dt.__hasExternalTextures){let Mt=Math.max(1,T.width>>Z),Ot=Math.max(1,T.height>>Z);ot===i.TEXTURE_3D||ot===i.TEXTURE_2D_ARRAY?e.texImage3D(ot,Z,It,Mt,Ot,T.depth,0,Tt,ut,null):e.texImage2D(ot,Z,It,Mt,Ot,0,Tt,ut,null)}e.bindFramebuffer(i.FRAMEBUFFER,P),ht(T)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,j,ot,ft.__webglTexture,0,_t(T)):(ot===i.TEXTURE_2D||ot>=i.TEXTURE_CUBE_MAP_POSITIVE_X&&ot<=i.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&i.framebufferTexture2D(i.FRAMEBUFFER,j,ot,ft.__webglTexture,Z),e.bindFramebuffer(i.FRAMEBUFFER,null)}function Q(P,T,G){if(i.bindRenderbuffer(i.RENDERBUFFER,P),T.depthBuffer){let j=T.depthTexture,ot=j&&j.isDepthTexture?j.type:null,Z=v(T.stencilBuffer,ot),Tt=T.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,ut=_t(T);ht(T)?o.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,ut,Z,T.width,T.height):G?i.renderbufferStorageMultisample(i.RENDERBUFFER,ut,Z,T.width,T.height):i.renderbufferStorage(i.RENDERBUFFER,Z,T.width,T.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,Tt,i.RENDERBUFFER,P)}else{let j=T.textures;for(let ot=0;ot<j.length;ot++){let Z=j[ot],Tt=r.convert(Z.format,Z.colorSpace),ut=r.convert(Z.type),It=y(Z.internalFormat,Tt,ut,Z.colorSpace),Dt=_t(T);G&&ht(T)===!1?i.renderbufferStorageMultisample(i.RENDERBUFFER,Dt,It,T.width,T.height):ht(T)?o.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,Dt,It,T.width,T.height):i.renderbufferStorage(i.RENDERBUFFER,It,T.width,T.height)}}i.bindRenderbuffer(i.RENDERBUFFER,null)}function st(P,T){if(T&&T.isWebGLCubeRenderTarget)throw new Error("Depth Texture with cube render targets is not supported");if(e.bindFramebuffer(i.FRAMEBUFFER,P),!(T.depthTexture&&T.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");let j=n.get(T.depthTexture);j.__renderTarget=T,(!j.__webglTexture||T.depthTexture.image.width!==T.width||T.depthTexture.image.height!==T.height)&&(T.depthTexture.image.width=T.width,T.depthTexture.image.height=T.height,T.depthTexture.needsUpdate=!0),F(T.depthTexture,0);let ot=j.__webglTexture,Z=_t(T);if(T.depthTexture.format===rr)ht(T)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,i.DEPTH_ATTACHMENT,i.TEXTURE_2D,ot,0,Z):i.framebufferTexture2D(i.FRAMEBUFFER,i.DEPTH_ATTACHMENT,i.TEXTURE_2D,ot,0);else if(T.depthTexture.format===pr)ht(T)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,i.DEPTH_STENCIL_ATTACHMENT,i.TEXTURE_2D,ot,0,Z):i.framebufferTexture2D(i.FRAMEBUFFER,i.DEPTH_STENCIL_ATTACHMENT,i.TEXTURE_2D,ot,0);else throw new Error("Unknown depthTexture format")}function dt(P){let T=n.get(P),G=P.isWebGLCubeRenderTarget===!0;if(T.__boundDepthTexture!==P.depthTexture){let j=P.depthTexture;if(T.__depthDisposeCallback&&T.__depthDisposeCallback(),j){let ot=()=>{delete T.__boundDepthTexture,delete T.__depthDisposeCallback,j.removeEventListener("dispose",ot)};j.addEventListener("dispose",ot),T.__depthDisposeCallback=ot}T.__boundDepthTexture=j}if(P.depthTexture&&!T.__autoAllocateDepthBuffer){if(G)throw new Error("target.depthTexture not supported in Cube render targets");let j=P.texture.mipmaps;j&&j.length>0?st(T.__webglFramebuffer[0],P):st(T.__webglFramebuffer,P)}else if(G){T.__webglDepthbuffer=[];for(let j=0;j<6;j++)if(e.bindFramebuffer(i.FRAMEBUFFER,T.__webglFramebuffer[j]),T.__webglDepthbuffer[j]===void 0)T.__webglDepthbuffer[j]=i.createRenderbuffer(),Q(T.__webglDepthbuffer[j],P,!1);else{let ot=P.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,Z=T.__webglDepthbuffer[j];i.bindRenderbuffer(i.RENDERBUFFER,Z),i.framebufferRenderbuffer(i.FRAMEBUFFER,ot,i.RENDERBUFFER,Z)}}else{let j=P.texture.mipmaps;if(j&&j.length>0?e.bindFramebuffer(i.FRAMEBUFFER,T.__webglFramebuffer[0]):e.bindFramebuffer(i.FRAMEBUFFER,T.__webglFramebuffer),T.__webglDepthbuffer===void 0)T.__webglDepthbuffer=i.createRenderbuffer(),Q(T.__webglDepthbuffer,P,!1);else{let ot=P.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,Z=T.__webglDepthbuffer;i.bindRenderbuffer(i.RENDERBUFFER,Z),i.framebufferRenderbuffer(i.FRAMEBUFFER,ot,i.RENDERBUFFER,Z)}}e.bindFramebuffer(i.FRAMEBUFFER,null)}function xt(P,T,G){let j=n.get(P);T!==void 0&&q(j.__webglFramebuffer,P,P.texture,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,0),G!==void 0&&dt(P)}function I(P){let T=P.texture,G=n.get(P),j=n.get(T);P.addEventListener("dispose",A);let ot=P.textures,Z=P.isWebGLCubeRenderTarget===!0,Tt=ot.length>1;if(Tt||(j.__webglTexture===void 0&&(j.__webglTexture=i.createTexture()),j.__version=T.version,a.memory.textures++),Z){G.__webglFramebuffer=[];for(let ut=0;ut<6;ut++)if(T.mipmaps&&T.mipmaps.length>0){G.__webglFramebuffer[ut]=[];for(let It=0;It<T.mipmaps.length;It++)G.__webglFramebuffer[ut][It]=i.createFramebuffer()}else G.__webglFramebuffer[ut]=i.createFramebuffer()}else{if(T.mipmaps&&T.mipmaps.length>0){G.__webglFramebuffer=[];for(let ut=0;ut<T.mipmaps.length;ut++)G.__webglFramebuffer[ut]=i.createFramebuffer()}else G.__webglFramebuffer=i.createFramebuffer();if(Tt)for(let ut=0,It=ot.length;ut<It;ut++){let Dt=n.get(ot[ut]);Dt.__webglTexture===void 0&&(Dt.__webglTexture=i.createTexture(),a.memory.textures++)}if(P.samples>0&&ht(P)===!1){G.__webglMultisampledFramebuffer=i.createFramebuffer(),G.__webglColorRenderbuffer=[],e.bindFramebuffer(i.FRAMEBUFFER,G.__webglMultisampledFramebuffer);for(let ut=0;ut<ot.length;ut++){let It=ot[ut];G.__webglColorRenderbuffer[ut]=i.createRenderbuffer(),i.bindRenderbuffer(i.RENDERBUFFER,G.__webglColorRenderbuffer[ut]);let Dt=r.convert(It.format,It.colorSpace),ft=r.convert(It.type),Mt=y(It.internalFormat,Dt,ft,It.colorSpace,P.isXRRenderTarget===!0),Ot=_t(P);i.renderbufferStorageMultisample(i.RENDERBUFFER,Ot,Mt,P.width,P.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+ut,i.RENDERBUFFER,G.__webglColorRenderbuffer[ut])}i.bindRenderbuffer(i.RENDERBUFFER,null),P.depthBuffer&&(G.__webglDepthRenderbuffer=i.createRenderbuffer(),Q(G.__webglDepthRenderbuffer,P,!0)),e.bindFramebuffer(i.FRAMEBUFFER,null)}}if(Z){e.bindTexture(i.TEXTURE_CUBE_MAP,j.__webglTexture),St(i.TEXTURE_CUBE_MAP,T);for(let ut=0;ut<6;ut++)if(T.mipmaps&&T.mipmaps.length>0)for(let It=0;It<T.mipmaps.length;It++)q(G.__webglFramebuffer[ut][It],P,T,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+ut,It);else q(G.__webglFramebuffer[ut],P,T,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+ut,0);m(T)&&p(i.TEXTURE_CUBE_MAP),e.unbindTexture()}else if(Tt){for(let ut=0,It=ot.length;ut<It;ut++){let Dt=ot[ut],ft=n.get(Dt),Mt=i.TEXTURE_2D;(P.isWebGL3DRenderTarget||P.isWebGLArrayRenderTarget)&&(Mt=P.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),e.bindTexture(Mt,ft.__webglTexture),St(Mt,Dt),q(G.__webglFramebuffer,P,Dt,i.COLOR_ATTACHMENT0+ut,Mt,0),m(Dt)&&p(Mt)}e.unbindTexture()}else{let ut=i.TEXTURE_2D;if((P.isWebGL3DRenderTarget||P.isWebGLArrayRenderTarget)&&(ut=P.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),e.bindTexture(ut,j.__webglTexture),St(ut,T),T.mipmaps&&T.mipmaps.length>0)for(let It=0;It<T.mipmaps.length;It++)q(G.__webglFramebuffer[It],P,T,i.COLOR_ATTACHMENT0,ut,It);else q(G.__webglFramebuffer,P,T,i.COLOR_ATTACHMENT0,ut,0);m(T)&&p(ut),e.unbindTexture()}P.depthBuffer&&dt(P)}function at(P){let T=P.textures;for(let G=0,j=T.length;G<j;G++){let ot=T[G];if(m(ot)){let Z=_(P),Tt=n.get(ot).__webglTexture;e.bindTexture(Z,Tt),p(Z),e.unbindTexture()}}}let tt=[],lt=[];function K(P){if(P.samples>0){if(ht(P)===!1){let T=P.textures,G=P.width,j=P.height,ot=i.COLOR_BUFFER_BIT,Z=P.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,Tt=n.get(P),ut=T.length>1;if(ut)for(let Dt=0;Dt<T.length;Dt++)e.bindFramebuffer(i.FRAMEBUFFER,Tt.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+Dt,i.RENDERBUFFER,null),e.bindFramebuffer(i.FRAMEBUFFER,Tt.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+Dt,i.TEXTURE_2D,null,0);e.bindFramebuffer(i.READ_FRAMEBUFFER,Tt.__webglMultisampledFramebuffer);let It=P.texture.mipmaps;It&&It.length>0?e.bindFramebuffer(i.DRAW_FRAMEBUFFER,Tt.__webglFramebuffer[0]):e.bindFramebuffer(i.DRAW_FRAMEBUFFER,Tt.__webglFramebuffer);for(let Dt=0;Dt<T.length;Dt++){if(P.resolveDepthBuffer&&(P.depthBuffer&&(ot|=i.DEPTH_BUFFER_BIT),P.stencilBuffer&&P.resolveStencilBuffer&&(ot|=i.STENCIL_BUFFER_BIT)),ut){i.framebufferRenderbuffer(i.READ_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.RENDERBUFFER,Tt.__webglColorRenderbuffer[Dt]);let ft=n.get(T[Dt]).__webglTexture;i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,ft,0)}i.blitFramebuffer(0,0,G,j,0,0,G,j,ot,i.NEAREST),c===!0&&(tt.length=0,lt.length=0,tt.push(i.COLOR_ATTACHMENT0+Dt),P.depthBuffer&&P.resolveDepthBuffer===!1&&(tt.push(Z),lt.push(Z),i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,lt)),i.invalidateFramebuffer(i.READ_FRAMEBUFFER,tt))}if(e.bindFramebuffer(i.READ_FRAMEBUFFER,null),e.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),ut)for(let Dt=0;Dt<T.length;Dt++){e.bindFramebuffer(i.FRAMEBUFFER,Tt.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+Dt,i.RENDERBUFFER,Tt.__webglColorRenderbuffer[Dt]);let ft=n.get(T[Dt]).__webglTexture;e.bindFramebuffer(i.FRAMEBUFFER,Tt.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+Dt,i.TEXTURE_2D,ft,0)}e.bindFramebuffer(i.DRAW_FRAMEBUFFER,Tt.__webglMultisampledFramebuffer)}else if(P.depthBuffer&&P.resolveDepthBuffer===!1&&c){let T=P.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,[T])}}}function _t(P){return Math.min(s.maxSamples,P.samples)}function ht(P){let T=n.get(P);return P.samples>0&&t.has("WEBGL_multisampled_render_to_texture")===!0&&T.__useRenderToTexture!==!1}function At(P){let T=a.render.frame;h.get(P)!==T&&(h.set(P,T),P.update())}function Zt(P,T){let G=P.colorSpace,j=P.format,ot=P.type;return P.isCompressedTexture===!0||P.isVideoTexture===!0||G!==fs&&G!==wi&&(se.getTransfer(G)===ue?(j!==on||ot!==In)&&console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):console.error("THREE.WebGLTextures: Unsupported texture color space:",G)),T}function te(P){return typeof HTMLImageElement<"u"&&P instanceof HTMLImageElement?(l.width=P.naturalWidth||P.width,l.height=P.naturalHeight||P.height):typeof VideoFrame<"u"&&P instanceof VideoFrame?(l.width=P.displayWidth,l.height=P.displayHeight):(l.width=P.width,l.height=P.height),l}this.allocateTextureUnit=D,this.resetTextureUnits=L,this.setTexture2D=F,this.setTexture2DArray=z,this.setTexture3D=W,this.setTextureCube=N,this.rebindTextures=xt,this.setupRenderTarget=I,this.updateRenderTargetMipmap=at,this.updateMultisampleRenderTarget=K,this.setupDepthRenderbuffer=dt,this.setupFrameBufferTexture=q,this.useMultisampledRTT=ht}function Yy(i,t){function e(n,s=wi){let r,a=se.getTransfer(s);if(n===In)return i.UNSIGNED_BYTE;if(n===cc)return i.UNSIGNED_SHORT_4_4_4_4;if(n===lc)return i.UNSIGNED_SHORT_5_5_5_1;if(n===Uh)return i.UNSIGNED_INT_5_9_9_9_REV;if(n===zh)return i.UNSIGNED_INT_10F_11F_11F_REV;if(n===Lh)return i.BYTE;if(n===Dh)return i.SHORT;if(n===ur)return i.UNSIGNED_SHORT;if(n===oc)return i.INT;if(n===qi)return i.UNSIGNED_INT;if(n===ni)return i.FLOAT;if(n===fr)return i.HALF_FLOAT;if(n===Fh)return i.ALPHA;if(n===kh)return i.RGB;if(n===on)return i.RGBA;if(n===rr)return i.DEPTH_COMPONENT;if(n===pr)return i.DEPTH_STENCIL;if(n===Nh)return i.RED;if(n===hc)return i.RED_INTEGER;if(n===Oh)return i.RG;if(n===uc)return i.RG_INTEGER;if(n===fc)return i.RGBA_INTEGER;if(n===da||n===pa||n===ma||n===ga)if(a===ue)if(r=t.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(n===da)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===pa)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===ma)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===ga)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=t.get("WEBGL_compressed_texture_s3tc"),r!==null){if(n===da)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===pa)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===ma)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===ga)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===dc||n===pc||n===mc||n===gc)if(r=t.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(n===dc)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===pc)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===mc)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===gc)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===xc||n===vc||n===yc)if(r=t.get("WEBGL_compressed_texture_etc"),r!==null){if(n===xc||n===vc)return a===ue?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(n===yc)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC}else return null;if(n===_c||n===Mc||n===bc||n===wc||n===Sc||n===Tc||n===Ac||n===Ec||n===Cc||n===Rc||n===Ic||n===Pc||n===Lc||n===Dc)if(r=t.get("WEBGL_compressed_texture_astc"),r!==null){if(n===_c)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===Mc)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===bc)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===wc)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===Sc)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===Tc)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===Ac)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===Ec)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===Cc)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===Rc)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===Ic)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===Pc)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===Lc)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===Dc)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===Uc||n===zc||n===Fc)if(r=t.get("EXT_texture_compression_bptc"),r!==null){if(n===Uc)return a===ue?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===zc)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===Fc)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===kc||n===Nc||n===Oc||n===Bc)if(r=t.get("EXT_texture_compression_rgtc"),r!==null){if(n===kc)return r.COMPRESSED_RED_RGTC1_EXT;if(n===Nc)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===Oc)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===Bc)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===dr?i.UNSIGNED_INT_24_8:i[n]!==void 0?i[n]:null}return{convert:e}}var Zy=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,Jy=`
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

}`,ru=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(t,e){if(this.texture===null){let n=new ca(t.texture);(t.depthNear!==e.depthNear||t.depthFar!==e.depthFar)&&(this.depthNear=t.depthNear,this.depthFar=t.depthFar),this.texture=n}}getMesh(t){if(this.texture!==null&&this.mesh===null){let e=t.cameras[0].viewport,n=new ge({vertexShader:Zy,fragmentShader:Jy,uniforms:{depthColor:{value:this.texture},depthWidth:{value:e.z},depthHeight:{value:e.w}}});this.mesh=new de(new vi(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},au=class extends xi{constructor(t,e){super();let n=this,s=null,r=1,a=null,o="local-floor",c=1,l=null,h=null,u=null,f=null,d=null,g=null,x=typeof XRWebGLBinding<"u",m=new ru,p={},_=e.getContextAttributes(),y=null,v=null,w=[],S=[],A=new jt,R=null,b=new Ge;b.viewport=new ie;let M=new Ge;M.viewport=new ie;let C=[b,M],L=new $o,D=null,U=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function($){let rt=w[$];return rt===void 0&&(rt=new lr,w[$]=rt),rt.getTargetRaySpace()},this.getControllerGrip=function($){let rt=w[$];return rt===void 0&&(rt=new lr,w[$]=rt),rt.getGripSpace()},this.getHand=function($){let rt=w[$];return rt===void 0&&(rt=new lr,w[$]=rt),rt.getHandSpace()};function F($){let rt=S.indexOf($.inputSource);if(rt===-1)return;let q=w[rt];q!==void 0&&(q.update($.inputSource,$.frame,l||a),q.dispatchEvent({type:$.type,data:$.inputSource}))}function z(){s.removeEventListener("select",F),s.removeEventListener("selectstart",F),s.removeEventListener("selectend",F),s.removeEventListener("squeeze",F),s.removeEventListener("squeezestart",F),s.removeEventListener("squeezeend",F),s.removeEventListener("end",z),s.removeEventListener("inputsourceschange",W);for(let $=0;$<w.length;$++){let rt=S[$];rt!==null&&(S[$]=null,w[$].disconnect(rt))}D=null,U=null,m.reset();for(let $ in p)delete p[$];t.setRenderTarget(y),d=null,f=null,u=null,s=null,v=null,Nt.stop(),n.isPresenting=!1,t.setPixelRatio(R),t.setSize(A.width,A.height,!1),n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function($){r=$,n.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function($){o=$,n.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return l||a},this.setReferenceSpace=function($){l=$},this.getBaseLayer=function(){return f!==null?f:d},this.getBinding=function(){return u===null&&x&&(u=new XRWebGLBinding(s,e)),u},this.getFrame=function(){return g},this.getSession=function(){return s},this.setSession=async function($){if(s=$,s!==null){if(y=t.getRenderTarget(),s.addEventListener("select",F),s.addEventListener("selectstart",F),s.addEventListener("selectend",F),s.addEventListener("squeeze",F),s.addEventListener("squeezestart",F),s.addEventListener("squeezeend",F),s.addEventListener("end",z),s.addEventListener("inputsourceschange",W),_.xrCompatible!==!0&&await e.makeXRCompatible(),R=t.getPixelRatio(),t.getSize(A),x&&"createProjectionLayer"in XRWebGLBinding.prototype){let q=null,Q=null,st=null;_.depth&&(st=_.stencil?e.DEPTH24_STENCIL8:e.DEPTH_COMPONENT24,q=_.stencil?pr:rr,Q=_.stencil?dr:qi);let dt={colorFormat:e.RGBA8,depthFormat:st,scaleFactor:r};u=this.getBinding(),f=u.createProjectionLayer(dt),s.updateRenderState({layers:[f]}),t.setPixelRatio(1),t.setSize(f.textureWidth,f.textureHeight,!1),v=new Qn(f.textureWidth,f.textureHeight,{format:on,type:In,depthTexture:new oa(f.textureWidth,f.textureHeight,Q,void 0,void 0,void 0,void 0,void 0,void 0,q),stencilBuffer:_.stencil,colorSpace:t.outputColorSpace,samples:_.antialias?4:0,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1})}else{let q={antialias:_.antialias,alpha:!0,depth:_.depth,stencil:_.stencil,framebufferScaleFactor:r};d=new XRWebGLLayer(s,e,q),s.updateRenderState({baseLayer:d}),t.setPixelRatio(1),t.setSize(d.framebufferWidth,d.framebufferHeight,!1),v=new Qn(d.framebufferWidth,d.framebufferHeight,{format:on,type:In,colorSpace:t.outputColorSpace,stencilBuffer:_.stencil,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1})}v.isXRRenderTarget=!0,this.setFoveation(c),l=null,a=await s.requestReferenceSpace(o),Nt.setContext(s),Nt.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return m.getDepthTexture()};function W($){for(let rt=0;rt<$.removed.length;rt++){let q=$.removed[rt],Q=S.indexOf(q);Q>=0&&(S[Q]=null,w[Q].disconnect(q))}for(let rt=0;rt<$.added.length;rt++){let q=$.added[rt],Q=S.indexOf(q);if(Q===-1){for(let dt=0;dt<w.length;dt++)if(dt>=S.length){S.push(q),Q=dt;break}else if(S[dt]===null){S[dt]=q,Q=dt;break}if(Q===-1)break}let st=w[Q];st&&st.connect(q)}}let N=new V,X=new V;function it($,rt,q){N.setFromMatrixPosition(rt.matrixWorld),X.setFromMatrixPosition(q.matrixWorld);let Q=N.distanceTo(X),st=rt.projectionMatrix.elements,dt=q.projectionMatrix.elements,xt=st[14]/(st[10]-1),I=st[14]/(st[10]+1),at=(st[9]+1)/st[5],tt=(st[9]-1)/st[5],lt=(st[8]-1)/st[0],K=(dt[8]+1)/dt[0],_t=xt*lt,ht=xt*K,At=Q/(-lt+K),Zt=At*-lt;if(rt.matrixWorld.decompose($.position,$.quaternion,$.scale),$.translateX(Zt),$.translateZ(At),$.matrixWorld.compose($.position,$.quaternion,$.scale),$.matrixWorldInverse.copy($.matrixWorld).invert(),st[10]===-1)$.projectionMatrix.copy(rt.projectionMatrix),$.projectionMatrixInverse.copy(rt.projectionMatrixInverse);else{let te=xt+At,P=I+At,T=_t-Zt,G=ht+(Q-Zt),j=at*I/P*te,ot=tt*I/P*te;$.projectionMatrix.makePerspective(T,G,j,ot,te,P),$.projectionMatrixInverse.copy($.projectionMatrix).invert()}}function vt($,rt){rt===null?$.matrixWorld.copy($.matrix):$.matrixWorld.multiplyMatrices(rt.matrixWorld,$.matrix),$.matrixWorldInverse.copy($.matrixWorld).invert()}this.updateCamera=function($){if(s===null)return;let rt=$.near,q=$.far;m.texture!==null&&(m.depthNear>0&&(rt=m.depthNear),m.depthFar>0&&(q=m.depthFar)),L.near=M.near=b.near=rt,L.far=M.far=b.far=q,(D!==L.near||U!==L.far)&&(s.updateRenderState({depthNear:L.near,depthFar:L.far}),D=L.near,U=L.far),L.layers.mask=$.layers.mask|6,b.layers.mask=L.layers.mask&3,M.layers.mask=L.layers.mask&5;let Q=$.parent,st=L.cameras;vt(L,Q);for(let dt=0;dt<st.length;dt++)vt(st[dt],Q);st.length===2?it(L,b,M):L.projectionMatrix.copy(b.projectionMatrix),St($,L,Q)};function St($,rt,q){q===null?$.matrix.copy(rt.matrixWorld):($.matrix.copy(q.matrixWorld),$.matrix.invert(),$.matrix.multiply(rt.matrixWorld)),$.matrix.decompose($.position,$.quaternion,$.scale),$.updateMatrixWorld(!0),$.projectionMatrix.copy(rt.projectionMatrix),$.projectionMatrixInverse.copy(rt.projectionMatrixInverse),$.isPerspectiveCamera&&($.fov=Io*2*Math.atan(1/$.projectionMatrix.elements[5]),$.zoom=1)}this.getCamera=function(){return L},this.getFoveation=function(){if(!(f===null&&d===null))return c},this.setFoveation=function($){c=$,f!==null&&(f.fixedFoveation=$),d!==null&&d.fixedFoveation!==void 0&&(d.fixedFoveation=$)},this.hasDepthSensing=function(){return m.texture!==null},this.getDepthSensingMesh=function(){return m.getMesh(L)},this.getCameraTexture=function($){return p[$]};let Rt=null;function Xt($,rt){if(h=rt.getViewerPose(l||a),g=rt,h!==null){let q=h.views;d!==null&&(t.setRenderTargetFramebuffer(v,d.framebuffer),t.setRenderTarget(v));let Q=!1;q.length!==L.cameras.length&&(L.cameras.length=0,Q=!0);for(let I=0;I<q.length;I++){let at=q[I],tt=null;if(d!==null)tt=d.getViewport(at);else{let K=u.getViewSubImage(f,at);tt=K.viewport,I===0&&(t.setRenderTargetTextures(v,K.colorTexture,K.depthStencilTexture),t.setRenderTarget(v))}let lt=C[I];lt===void 0&&(lt=new Ge,lt.layers.enable(I),lt.viewport=new ie,C[I]=lt),lt.matrix.fromArray(at.transform.matrix),lt.matrix.decompose(lt.position,lt.quaternion,lt.scale),lt.projectionMatrix.fromArray(at.projectionMatrix),lt.projectionMatrixInverse.copy(lt.projectionMatrix).invert(),lt.viewport.set(tt.x,tt.y,tt.width,tt.height),I===0&&(L.matrix.copy(lt.matrix),L.matrix.decompose(L.position,L.quaternion,L.scale)),Q===!0&&L.cameras.push(lt)}let st=s.enabledFeatures;if(st&&st.includes("depth-sensing")&&s.depthUsage=="gpu-optimized"&&x){u=n.getBinding();let I=u.getDepthInformation(q[0]);I&&I.isValid&&I.texture&&m.init(I,s.renderState)}if(st&&st.includes("camera-access")&&x){t.state.unbindTexture(),u=n.getBinding();for(let I=0;I<q.length;I++){let at=q[I].camera;if(at){let tt=p[at];tt||(tt=new ca,p[at]=tt);let lt=u.getCameraImage(at);tt.sourceTexture=lt}}}}for(let q=0;q<w.length;q++){let Q=S[q],st=w[q];Q!==null&&st!==void 0&&st.update(Q,rt,l||a)}Rt&&Rt($,rt),rt.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:rt}),g=null}let Nt=new Lp;Nt.setAnimationLoop(Xt),this.setAnimationLoop=function($){Rt=$},this.dispose=function(){}}},ys=new Cn,$y=new Pe;function Ky(i,t){function e(m,p){m.matrixAutoUpdate===!0&&m.updateMatrix(),p.value.copy(m.matrix)}function n(m,p){p.color.getRGB(m.fogColor.value,Gh(i)),p.isFog?(m.fogNear.value=p.near,m.fogFar.value=p.far):p.isFogExp2&&(m.fogDensity.value=p.density)}function s(m,p,_,y,v){p.isMeshBasicMaterial||p.isMeshLambertMaterial?r(m,p):p.isMeshToonMaterial?(r(m,p),u(m,p)):p.isMeshPhongMaterial?(r(m,p),h(m,p)):p.isMeshStandardMaterial?(r(m,p),f(m,p),p.isMeshPhysicalMaterial&&d(m,p,v)):p.isMeshMatcapMaterial?(r(m,p),g(m,p)):p.isMeshDepthMaterial?r(m,p):p.isMeshDistanceMaterial?(r(m,p),x(m,p)):p.isMeshNormalMaterial?r(m,p):p.isLineBasicMaterial?(a(m,p),p.isLineDashedMaterial&&o(m,p)):p.isPointsMaterial?c(m,p,_,y):p.isSpriteMaterial?l(m,p):p.isShadowMaterial?(m.color.value.copy(p.color),m.opacity.value=p.opacity):p.isShaderMaterial&&(p.uniformsNeedUpdate=!1)}function r(m,p){m.opacity.value=p.opacity,p.color&&m.diffuse.value.copy(p.color),p.emissive&&m.emissive.value.copy(p.emissive).multiplyScalar(p.emissiveIntensity),p.map&&(m.map.value=p.map,e(p.map,m.mapTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,e(p.alphaMap,m.alphaMapTransform)),p.bumpMap&&(m.bumpMap.value=p.bumpMap,e(p.bumpMap,m.bumpMapTransform),m.bumpScale.value=p.bumpScale,p.side===Ke&&(m.bumpScale.value*=-1)),p.normalMap&&(m.normalMap.value=p.normalMap,e(p.normalMap,m.normalMapTransform),m.normalScale.value.copy(p.normalScale),p.side===Ke&&m.normalScale.value.negate()),p.displacementMap&&(m.displacementMap.value=p.displacementMap,e(p.displacementMap,m.displacementMapTransform),m.displacementScale.value=p.displacementScale,m.displacementBias.value=p.displacementBias),p.emissiveMap&&(m.emissiveMap.value=p.emissiveMap,e(p.emissiveMap,m.emissiveMapTransform)),p.specularMap&&(m.specularMap.value=p.specularMap,e(p.specularMap,m.specularMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest);let _=t.get(p),y=_.envMap,v=_.envMapRotation;y&&(m.envMap.value=y,ys.copy(v),ys.x*=-1,ys.y*=-1,ys.z*=-1,y.isCubeTexture&&y.isRenderTargetTexture===!1&&(ys.y*=-1,ys.z*=-1),m.envMapRotation.value.setFromMatrix4($y.makeRotationFromEuler(ys)),m.flipEnvMap.value=y.isCubeTexture&&y.isRenderTargetTexture===!1?-1:1,m.reflectivity.value=p.reflectivity,m.ior.value=p.ior,m.refractionRatio.value=p.refractionRatio),p.lightMap&&(m.lightMap.value=p.lightMap,m.lightMapIntensity.value=p.lightMapIntensity,e(p.lightMap,m.lightMapTransform)),p.aoMap&&(m.aoMap.value=p.aoMap,m.aoMapIntensity.value=p.aoMapIntensity,e(p.aoMap,m.aoMapTransform))}function a(m,p){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,p.map&&(m.map.value=p.map,e(p.map,m.mapTransform))}function o(m,p){m.dashSize.value=p.dashSize,m.totalSize.value=p.dashSize+p.gapSize,m.scale.value=p.scale}function c(m,p,_,y){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,m.size.value=p.size*_,m.scale.value=y*.5,p.map&&(m.map.value=p.map,e(p.map,m.uvTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,e(p.alphaMap,m.alphaMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest)}function l(m,p){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,m.rotation.value=p.rotation,p.map&&(m.map.value=p.map,e(p.map,m.mapTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,e(p.alphaMap,m.alphaMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest)}function h(m,p){m.specular.value.copy(p.specular),m.shininess.value=Math.max(p.shininess,1e-4)}function u(m,p){p.gradientMap&&(m.gradientMap.value=p.gradientMap)}function f(m,p){m.metalness.value=p.metalness,p.metalnessMap&&(m.metalnessMap.value=p.metalnessMap,e(p.metalnessMap,m.metalnessMapTransform)),m.roughness.value=p.roughness,p.roughnessMap&&(m.roughnessMap.value=p.roughnessMap,e(p.roughnessMap,m.roughnessMapTransform)),p.envMap&&(m.envMapIntensity.value=p.envMapIntensity)}function d(m,p,_){m.ior.value=p.ior,p.sheen>0&&(m.sheenColor.value.copy(p.sheenColor).multiplyScalar(p.sheen),m.sheenRoughness.value=p.sheenRoughness,p.sheenColorMap&&(m.sheenColorMap.value=p.sheenColorMap,e(p.sheenColorMap,m.sheenColorMapTransform)),p.sheenRoughnessMap&&(m.sheenRoughnessMap.value=p.sheenRoughnessMap,e(p.sheenRoughnessMap,m.sheenRoughnessMapTransform))),p.clearcoat>0&&(m.clearcoat.value=p.clearcoat,m.clearcoatRoughness.value=p.clearcoatRoughness,p.clearcoatMap&&(m.clearcoatMap.value=p.clearcoatMap,e(p.clearcoatMap,m.clearcoatMapTransform)),p.clearcoatRoughnessMap&&(m.clearcoatRoughnessMap.value=p.clearcoatRoughnessMap,e(p.clearcoatRoughnessMap,m.clearcoatRoughnessMapTransform)),p.clearcoatNormalMap&&(m.clearcoatNormalMap.value=p.clearcoatNormalMap,e(p.clearcoatNormalMap,m.clearcoatNormalMapTransform),m.clearcoatNormalScale.value.copy(p.clearcoatNormalScale),p.side===Ke&&m.clearcoatNormalScale.value.negate())),p.dispersion>0&&(m.dispersion.value=p.dispersion),p.iridescence>0&&(m.iridescence.value=p.iridescence,m.iridescenceIOR.value=p.iridescenceIOR,m.iridescenceThicknessMinimum.value=p.iridescenceThicknessRange[0],m.iridescenceThicknessMaximum.value=p.iridescenceThicknessRange[1],p.iridescenceMap&&(m.iridescenceMap.value=p.iridescenceMap,e(p.iridescenceMap,m.iridescenceMapTransform)),p.iridescenceThicknessMap&&(m.iridescenceThicknessMap.value=p.iridescenceThicknessMap,e(p.iridescenceThicknessMap,m.iridescenceThicknessMapTransform))),p.transmission>0&&(m.transmission.value=p.transmission,m.transmissionSamplerMap.value=_.texture,m.transmissionSamplerSize.value.set(_.width,_.height),p.transmissionMap&&(m.transmissionMap.value=p.transmissionMap,e(p.transmissionMap,m.transmissionMapTransform)),m.thickness.value=p.thickness,p.thicknessMap&&(m.thicknessMap.value=p.thicknessMap,e(p.thicknessMap,m.thicknessMapTransform)),m.attenuationDistance.value=p.attenuationDistance,m.attenuationColor.value.copy(p.attenuationColor)),p.anisotropy>0&&(m.anisotropyVector.value.set(p.anisotropy*Math.cos(p.anisotropyRotation),p.anisotropy*Math.sin(p.anisotropyRotation)),p.anisotropyMap&&(m.anisotropyMap.value=p.anisotropyMap,e(p.anisotropyMap,m.anisotropyMapTransform))),m.specularIntensity.value=p.specularIntensity,m.specularColor.value.copy(p.specularColor),p.specularColorMap&&(m.specularColorMap.value=p.specularColorMap,e(p.specularColorMap,m.specularColorMapTransform)),p.specularIntensityMap&&(m.specularIntensityMap.value=p.specularIntensityMap,e(p.specularIntensityMap,m.specularIntensityMapTransform))}function g(m,p){p.matcap&&(m.matcap.value=p.matcap)}function x(m,p){let _=t.get(p).light;m.referencePosition.value.setFromMatrixPosition(_.matrixWorld),m.nearDistance.value=_.shadow.camera.near,m.farDistance.value=_.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:s}}function jy(i,t,e,n){let s={},r={},a=[],o=i.getParameter(i.MAX_UNIFORM_BUFFER_BINDINGS);function c(_,y){let v=y.program;n.uniformBlockBinding(_,v)}function l(_,y){let v=s[_.id];v===void 0&&(g(_),v=h(_),s[_.id]=v,_.addEventListener("dispose",m));let w=y.program;n.updateUBOMapping(_,w);let S=t.render.frame;r[_.id]!==S&&(f(_),r[_.id]=S)}function h(_){let y=u();_.__bindingPointIndex=y;let v=i.createBuffer(),w=_.__size,S=_.usage;return i.bindBuffer(i.UNIFORM_BUFFER,v),i.bufferData(i.UNIFORM_BUFFER,w,S),i.bindBuffer(i.UNIFORM_BUFFER,null),i.bindBufferBase(i.UNIFORM_BUFFER,y,v),v}function u(){for(let _=0;_<o;_++)if(a.indexOf(_)===-1)return a.push(_),_;return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function f(_){let y=s[_.id],v=_.uniforms,w=_.__cache;i.bindBuffer(i.UNIFORM_BUFFER,y);for(let S=0,A=v.length;S<A;S++){let R=Array.isArray(v[S])?v[S]:[v[S]];for(let b=0,M=R.length;b<M;b++){let C=R[b];if(d(C,S,b,w)===!0){let L=C.__offset,D=Array.isArray(C.value)?C.value:[C.value],U=0;for(let F=0;F<D.length;F++){let z=D[F],W=x(z);typeof z=="number"||typeof z=="boolean"?(C.__data[0]=z,i.bufferSubData(i.UNIFORM_BUFFER,L+U,C.__data)):z.isMatrix3?(C.__data[0]=z.elements[0],C.__data[1]=z.elements[1],C.__data[2]=z.elements[2],C.__data[3]=0,C.__data[4]=z.elements[3],C.__data[5]=z.elements[4],C.__data[6]=z.elements[5],C.__data[7]=0,C.__data[8]=z.elements[6],C.__data[9]=z.elements[7],C.__data[10]=z.elements[8],C.__data[11]=0):(z.toArray(C.__data,U),U+=W.storage/Float32Array.BYTES_PER_ELEMENT)}i.bufferSubData(i.UNIFORM_BUFFER,L,C.__data)}}}i.bindBuffer(i.UNIFORM_BUFFER,null)}function d(_,y,v,w){let S=_.value,A=y+"_"+v;if(w[A]===void 0)return typeof S=="number"||typeof S=="boolean"?w[A]=S:w[A]=S.clone(),!0;{let R=w[A];if(typeof S=="number"||typeof S=="boolean"){if(R!==S)return w[A]=S,!0}else if(R.equals(S)===!1)return R.copy(S),!0}return!1}function g(_){let y=_.uniforms,v=0,w=16;for(let A=0,R=y.length;A<R;A++){let b=Array.isArray(y[A])?y[A]:[y[A]];for(let M=0,C=b.length;M<C;M++){let L=b[M],D=Array.isArray(L.value)?L.value:[L.value];for(let U=0,F=D.length;U<F;U++){let z=D[U],W=x(z),N=v%w,X=N%W.boundary,it=N+X;v+=X,it!==0&&w-it<W.storage&&(v+=w-it),L.__data=new Float32Array(W.storage/Float32Array.BYTES_PER_ELEMENT),L.__offset=v,v+=W.storage}}}let S=v%w;return S>0&&(v+=w-S),_.__size=v,_.__cache={},this}function x(_){let y={boundary:0,storage:0};return typeof _=="number"||typeof _=="boolean"?(y.boundary=4,y.storage=4):_.isVector2?(y.boundary=8,y.storage=8):_.isVector3||_.isColor?(y.boundary=16,y.storage=12):_.isVector4?(y.boundary=16,y.storage=16):_.isMatrix3?(y.boundary=48,y.storage=48):_.isMatrix4?(y.boundary=64,y.storage=64):_.isTexture?console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group."):console.warn("THREE.WebGLRenderer: Unsupported uniform value type.",_),y}function m(_){let y=_.target;y.removeEventListener("dispose",m);let v=a.indexOf(y.__bindingPointIndex);a.splice(v,1),i.deleteBuffer(s[y.id]),delete s[y.id],delete r[y.id]}function p(){for(let _ in s)i.deleteBuffer(s[_]);a=[],s={},r={}}return{bind:c,update:l,dispose:p}}var Xc=class{constructor(t={}){let{canvas:e=sp(),context:n=null,depth:s=!0,stencil:r=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:c=!0,preserveDrawingBuffer:l=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:f=!1}=t;this.isWebGLRenderer=!0;let d;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");d=n.getContextAttributes().alpha}else d=a;let g=new Uint32Array(4),x=new Int32Array(4),m=null,p=null,_=[],y=[];this.domElement=e,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=bi,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let v=this,w=!1;this._outputColorSpace=pn;let S=0,A=0,R=null,b=-1,M=null,C=new ie,L=new ie,D=null,U=new Qt(0),F=0,z=e.width,W=e.height,N=1,X=null,it=null,vt=new ie(0,0,z,W),St=new ie(0,0,z,W),Rt=!1,Xt=new aa,Nt=!1,$=!1,rt=new Pe,q=new V,Q=new ie,st={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},dt=!1;function xt(){return R===null?N:1}let I=n;function at(E,O){return e.getContext(E,O)}try{let E={alpha:!0,depth:s,stencil:r,antialias:o,premultipliedAlpha:c,preserveDrawingBuffer:l,powerPreference:h,failIfMajorPerformanceCaveat:u};if("setAttribute"in e&&e.setAttribute("data-engine",`three.js r${"180"}`),e.addEventListener("webglcontextlost",yt,!1),e.addEventListener("webglcontextrestored",zt,!1),e.addEventListener("webglcontextcreationerror",mt,!1),I===null){let O="webgl2";if(I=at(O,E),I===null)throw at(O)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}}catch(E){throw console.error("THREE.WebGLRenderer: "+E.message),E}let tt,lt,K,_t,ht,At,Zt,te,P,T,G,j,ot,Z,Tt,ut,It,Dt,ft,Mt,Ot,Ut,bt,qt;function k(){tt=new gv(I),tt.init(),Ut=new Yy(I,tt),lt=new lv(I,tt,t,Ut),K=new Xy(I,tt),lt.reversedDepthBuffer&&f&&K.buffers.depth.setReversed(!0),_t=new yv(I),ht=new Ly,At=new qy(I,tt,K,ht,lt,Ut,_t),Zt=new uv(v),te=new mv(v),P=new T1(I),bt=new ov(I,P),T=new xv(I,P,_t,bt),G=new Mv(I,T,P,_t),ft=new _v(I,lt,At),ut=new hv(ht),j=new Py(v,Zt,te,tt,lt,bt,ut),ot=new Ky(v,ht),Z=new Uy,Tt=new By(tt),Dt=new av(v,Zt,te,K,G,d,c),It=new Gy(v,G,lt),qt=new jy(I,_t,lt,K),Mt=new cv(I,tt,_t),Ot=new vv(I,tt,_t),_t.programs=j.programs,v.capabilities=lt,v.extensions=tt,v.properties=ht,v.renderLists=Z,v.shadowMap=It,v.state=K,v.info=_t}k();let pt=new au(v,I);this.xr=pt,this.getContext=function(){return I},this.getContextAttributes=function(){return I.getContextAttributes()},this.forceContextLoss=function(){let E=tt.get("WEBGL_lose_context");E&&E.loseContext()},this.forceContextRestore=function(){let E=tt.get("WEBGL_lose_context");E&&E.restoreContext()},this.getPixelRatio=function(){return N},this.setPixelRatio=function(E){E!==void 0&&(N=E,this.setSize(z,W,!1))},this.getSize=function(E){return E.set(z,W)},this.setSize=function(E,O,Y=!0){if(pt.isPresenting){console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");return}z=E,W=O,e.width=Math.floor(E*N),e.height=Math.floor(O*N),Y===!0&&(e.style.width=E+"px",e.style.height=O+"px"),this.setViewport(0,0,E,O)},this.getDrawingBufferSize=function(E){return E.set(z*N,W*N).floor()},this.setDrawingBufferSize=function(E,O,Y){z=E,W=O,N=Y,e.width=Math.floor(E*Y),e.height=Math.floor(O*Y),this.setViewport(0,0,E,O)},this.getCurrentViewport=function(E){return E.copy(C)},this.getViewport=function(E){return E.copy(vt)},this.setViewport=function(E,O,Y,J){E.isVector4?vt.set(E.x,E.y,E.z,E.w):vt.set(E,O,Y,J),K.viewport(C.copy(vt).multiplyScalar(N).round())},this.getScissor=function(E){return E.copy(St)},this.setScissor=function(E,O,Y,J){E.isVector4?St.set(E.x,E.y,E.z,E.w):St.set(E,O,Y,J),K.scissor(L.copy(St).multiplyScalar(N).round())},this.getScissorTest=function(){return Rt},this.setScissorTest=function(E){K.setScissorTest(Rt=E)},this.setOpaqueSort=function(E){X=E},this.setTransparentSort=function(E){it=E},this.getClearColor=function(E){return E.copy(Dt.getClearColor())},this.setClearColor=function(){Dt.setClearColor(...arguments)},this.getClearAlpha=function(){return Dt.getClearAlpha()},this.setClearAlpha=function(){Dt.setClearAlpha(...arguments)},this.clear=function(E=!0,O=!0,Y=!0){let J=0;if(E){let H=!1;if(R!==null){let gt=R.texture.format;H=gt===fc||gt===uc||gt===hc}if(H){let gt=R.texture.type,Et=gt===In||gt===qi||gt===ur||gt===dr||gt===cc||gt===lc,Ft=Dt.getClearColor(),Pt=Dt.getClearAlpha(),Ht=Ft.r,Gt=Ft.g,Bt=Ft.b;Et?(g[0]=Ht,g[1]=Gt,g[2]=Bt,g[3]=Pt,I.clearBufferuiv(I.COLOR,0,g)):(x[0]=Ht,x[1]=Gt,x[2]=Bt,x[3]=Pt,I.clearBufferiv(I.COLOR,0,x))}else J|=I.COLOR_BUFFER_BIT}O&&(J|=I.DEPTH_BUFFER_BIT),Y&&(J|=I.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),I.clear(J)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){e.removeEventListener("webglcontextlost",yt,!1),e.removeEventListener("webglcontextrestored",zt,!1),e.removeEventListener("webglcontextcreationerror",mt,!1),Dt.dispose(),Z.dispose(),Tt.dispose(),ht.dispose(),Zt.dispose(),te.dispose(),G.dispose(),bt.dispose(),qt.dispose(),j.dispose(),pt.dispose(),pt.removeEventListener("sessionstart",Yn),pt.removeEventListener("sessionend",Yu),ji.stop()};function yt(E){E.preventDefault(),console.log("THREE.WebGLRenderer: Context Lost."),w=!0}function zt(){console.log("THREE.WebGLRenderer: Context Restored."),w=!1;let E=_t.autoReset,O=It.enabled,Y=It.autoUpdate,J=It.needsUpdate,H=It.type;k(),_t.autoReset=E,It.enabled=O,It.autoUpdate=Y,It.needsUpdate=J,It.type=H}function mt(E){console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ",E.statusMessage)}function ct(E){let O=E.target;O.removeEventListener("dispose",ct),kt(O)}function kt(E){Yt(E),ht.remove(E)}function Yt(E){let O=ht.get(E).programs;O!==void 0&&(O.forEach(function(Y){j.releaseProgram(Y)}),E.isShaderMaterial&&j.releaseShaderCache(E))}this.renderBufferDirect=function(E,O,Y,J,H,gt){O===null&&(O=st);let Et=H.isMesh&&H.matrixWorld.determinant()<0,Ft=Q0(E,O,Y,J,H);K.setMaterial(J,Et);let Pt=Y.index,Ht=1;if(J.wireframe===!0){if(Pt=T.getWireframeAttribute(Y),Pt===void 0)return;Ht=2}let Gt=Y.drawRange,Bt=Y.attributes.position,ee=Gt.start*Ht,fe=(Gt.start+Gt.count)*Ht;gt!==null&&(ee=Math.max(ee,gt.start*Ht),fe=Math.min(fe,(gt.start+gt.count)*Ht)),Pt!==null?(ee=Math.max(ee,0),fe=Math.min(fe,Pt.count)):Bt!=null&&(ee=Math.max(ee,0),fe=Math.min(fe,Bt.count));let Ae=fe-ee;if(Ae<0||Ae===1/0)return;bt.setup(H,J,Ft,Y,Pt);let ye,pe=Mt;if(Pt!==null&&(ye=P.get(Pt),pe=Ot,pe.setIndex(ye)),H.isMesh)J.wireframe===!0?(K.setLineWidth(J.wireframeLinewidth*xt()),pe.setMode(I.LINES)):pe.setMode(I.TRIANGLES);else if(H.isLine){let Vt=J.linewidth;Vt===void 0&&(Vt=1),K.setLineWidth(Vt*xt()),H.isLineSegments?pe.setMode(I.LINES):H.isLineLoop?pe.setMode(I.LINE_LOOP):pe.setMode(I.LINE_STRIP)}else H.isPoints?pe.setMode(I.POINTS):H.isSprite&&pe.setMode(I.TRIANGLES);if(H.isBatchedMesh)if(H._multiDrawInstances!==null)ar("THREE.WebGLRenderer: renderMultiDrawInstances has been deprecated and will be removed in r184. Append to renderMultiDraw arguments and use indirection."),pe.renderMultiDrawInstances(H._multiDrawStarts,H._multiDrawCounts,H._multiDrawCount,H._multiDrawInstances);else if(tt.get("WEBGL_multi_draw"))pe.renderMultiDraw(H._multiDrawStarts,H._multiDrawCounts,H._multiDrawCount);else{let Vt=H._multiDrawStarts,we=H._multiDrawCounts,re=H._multiDrawCount,ln=Pt?P.get(Pt).bytesPerElement:1,Ls=ht.get(J).currentProgram.getUniforms();for(let hn=0;hn<re;hn++)Ls.setValue(I,"_gl_DrawID",hn),pe.render(Vt[hn]/ln,we[hn])}else if(H.isInstancedMesh)pe.renderInstances(ee,Ae,H.count);else if(Y.isInstancedBufferGeometry){let Vt=Y._maxInstanceCount!==void 0?Y._maxInstanceCount:1/0,we=Math.min(Y.instanceCount,Vt);pe.renderInstances(ee,Ae,we)}else pe.render(ee,Ae)};function ve(E,O,Y){E.transparent===!0&&E.side===an&&E.forceSinglePass===!1?(E.side=Ke,E.needsUpdate=!0,Fa(E,O,Y),E.side=gi,E.needsUpdate=!0,Fa(E,O,Y),E.side=an):Fa(E,O,Y)}this.compile=function(E,O,Y=null){Y===null&&(Y=E),p=Tt.get(Y),p.init(O),y.push(p),Y.traverseVisible(function(H){H.isLight&&H.layers.test(O.layers)&&(p.pushLight(H),H.castShadow&&p.pushShadow(H))}),E!==Y&&E.traverseVisible(function(H){H.isLight&&H.layers.test(O.layers)&&(p.pushLight(H),H.castShadow&&p.pushShadow(H))}),p.setupLights();let J=new Set;return E.traverse(function(H){if(!(H.isMesh||H.isPoints||H.isLine||H.isSprite))return;let gt=H.material;if(gt)if(Array.isArray(gt))for(let Et=0;Et<gt.length;Et++){let Ft=gt[Et];ve(Ft,Y,H),J.add(Ft)}else ve(gt,Y,H),J.add(gt)}),p=y.pop(),J},this.compileAsync=function(E,O,Y=null){let J=this.compile(E,O,Y);return new Promise(H=>{function gt(){if(J.forEach(function(Et){ht.get(Et).currentProgram.isReady()&&J.delete(Et)}),J.size===0){H(E);return}setTimeout(gt,10)}tt.get("KHR_parallel_shader_compile")!==null?gt():setTimeout(gt,10)})};let le=null;function oi(E){le&&le(E)}function Yn(){ji.stop()}function Yu(){ji.start()}let ji=new Lp;ji.setAnimationLoop(oi),typeof self<"u"&&ji.setContext(self),this.setAnimationLoop=function(E){le=E,pt.setAnimationLoop(E),E===null?ji.stop():ji.start()},pt.addEventListener("sessionstart",Yn),pt.addEventListener("sessionend",Yu),this.render=function(E,O){if(O!==void 0&&O.isCamera!==!0){console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(w===!0)return;if(E.matrixWorldAutoUpdate===!0&&E.updateMatrixWorld(),O.parent===null&&O.matrixWorldAutoUpdate===!0&&O.updateMatrixWorld(),pt.enabled===!0&&pt.isPresenting===!0&&(pt.cameraAutoUpdate===!0&&pt.updateCamera(O),O=pt.getCamera()),E.isScene===!0&&E.onBeforeRender(v,E,O,R),p=Tt.get(E,y.length),p.init(O),y.push(p),rt.multiplyMatrices(O.projectionMatrix,O.matrixWorldInverse),Xt.setFromProjectionMatrix(rt,Nn,O.reversedDepth),$=this.localClippingEnabled,Nt=ut.init(this.clippingPlanes,$),m=Z.get(E,_.length),m.init(),_.push(m),pt.enabled===!0&&pt.isPresenting===!0){let gt=v.xr.getDepthSensingMesh();gt!==null&&Rl(gt,O,-1/0,v.sortObjects)}Rl(E,O,0,v.sortObjects),m.finish(),v.sortObjects===!0&&m.sort(X,it),dt=pt.enabled===!1||pt.isPresenting===!1||pt.hasDepthSensing()===!1,dt&&Dt.addToRenderList(m,E),this.info.render.frame++,Nt===!0&&ut.beginShadows();let Y=p.state.shadowsArray;It.render(Y,E,O),Nt===!0&&ut.endShadows(),this.info.autoReset===!0&&this.info.reset();let J=m.opaque,H=m.transmissive;if(p.setupLights(),O.isArrayCamera){let gt=O.cameras;if(H.length>0)for(let Et=0,Ft=gt.length;Et<Ft;Et++){let Pt=gt[Et];Ju(J,H,E,Pt)}dt&&Dt.render(E);for(let Et=0,Ft=gt.length;Et<Ft;Et++){let Pt=gt[Et];Zu(m,E,Pt,Pt.viewport)}}else H.length>0&&Ju(J,H,E,O),dt&&Dt.render(E),Zu(m,E,O);R!==null&&A===0&&(At.updateMultisampleRenderTarget(R),At.updateRenderTargetMipmap(R)),E.isScene===!0&&E.onAfterRender(v,E,O),bt.resetDefaultState(),b=-1,M=null,y.pop(),y.length>0?(p=y[y.length-1],Nt===!0&&ut.setGlobalState(v.clippingPlanes,p.state.camera)):p=null,_.pop(),_.length>0?m=_[_.length-1]:m=null};function Rl(E,O,Y,J){if(E.visible===!1)return;if(E.layers.test(O.layers)){if(E.isGroup)Y=E.renderOrder;else if(E.isLOD)E.autoUpdate===!0&&E.update(O);else if(E.isLight)p.pushLight(E),E.castShadow&&p.pushShadow(E);else if(E.isSprite){if(!E.frustumCulled||Xt.intersectsSprite(E)){J&&Q.setFromMatrixPosition(E.matrixWorld).applyMatrix4(rt);let Et=G.update(E),Ft=E.material;Ft.visible&&m.push(E,Et,Ft,Y,Q.z,null)}}else if((E.isMesh||E.isLine||E.isPoints)&&(!E.frustumCulled||Xt.intersectsObject(E))){let Et=G.update(E),Ft=E.material;if(J&&(E.boundingSphere!==void 0?(E.boundingSphere===null&&E.computeBoundingSphere(),Q.copy(E.boundingSphere.center)):(Et.boundingSphere===null&&Et.computeBoundingSphere(),Q.copy(Et.boundingSphere.center)),Q.applyMatrix4(E.matrixWorld).applyMatrix4(rt)),Array.isArray(Ft)){let Pt=Et.groups;for(let Ht=0,Gt=Pt.length;Ht<Gt;Ht++){let Bt=Pt[Ht],ee=Ft[Bt.materialIndex];ee&&ee.visible&&m.push(E,Et,ee,Y,Q.z,Bt)}}else Ft.visible&&m.push(E,Et,Ft,Y,Q.z,null)}}let gt=E.children;for(let Et=0,Ft=gt.length;Et<Ft;Et++)Rl(gt[Et],O,Y,J)}function Zu(E,O,Y,J){let H=E.opaque,gt=E.transmissive,Et=E.transparent;p.setupLightsView(Y),Nt===!0&&ut.setGlobalState(v.clippingPlanes,Y),J&&K.viewport(C.copy(J)),H.length>0&&za(H,O,Y),gt.length>0&&za(gt,O,Y),Et.length>0&&za(Et,O,Y),K.buffers.depth.setTest(!0),K.buffers.depth.setMask(!0),K.buffers.color.setMask(!0),K.setPolygonOffset(!1)}function Ju(E,O,Y,J){if((Y.isScene===!0?Y.overrideMaterial:null)!==null)return;p.state.transmissionRenderTarget[J.id]===void 0&&(p.state.transmissionRenderTarget[J.id]=new Qn(1,1,{generateMipmaps:!0,type:tt.has("EXT_color_buffer_half_float")||tt.has("EXT_color_buffer_float")?fr:In,minFilter:ei,samples:4,stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:se.workingColorSpace}));let gt=p.state.transmissionRenderTarget[J.id],Et=J.viewport||C;gt.setSize(Et.z*v.transmissionResolutionScale,Et.w*v.transmissionResolutionScale);let Ft=v.getRenderTarget(),Pt=v.getActiveCubeFace(),Ht=v.getActiveMipmapLevel();v.setRenderTarget(gt),v.getClearColor(U),F=v.getClearAlpha(),F<1&&v.setClearColor(16777215,.5),v.clear(),dt&&Dt.render(Y);let Gt=v.toneMapping;v.toneMapping=bi;let Bt=J.viewport;if(J.viewport!==void 0&&(J.viewport=void 0),p.setupLightsView(J),Nt===!0&&ut.setGlobalState(v.clippingPlanes,J),za(E,Y,J),At.updateMultisampleRenderTarget(gt),At.updateRenderTargetMipmap(gt),tt.has("WEBGL_multisampled_render_to_texture")===!1){let ee=!1;for(let fe=0,Ae=O.length;fe<Ae;fe++){let ye=O[fe],pe=ye.object,Vt=ye.geometry,we=ye.material,re=ye.group;if(we.side===an&&pe.layers.test(J.layers)){let ln=we.side;we.side=Ke,we.needsUpdate=!0,$u(pe,Y,J,Vt,we,re),we.side=ln,we.needsUpdate=!0,ee=!0}}ee===!0&&(At.updateMultisampleRenderTarget(gt),At.updateRenderTargetMipmap(gt))}v.setRenderTarget(Ft,Pt,Ht),v.setClearColor(U,F),Bt!==void 0&&(J.viewport=Bt),v.toneMapping=Gt}function za(E,O,Y){let J=O.isScene===!0?O.overrideMaterial:null;for(let H=0,gt=E.length;H<gt;H++){let Et=E[H],Ft=Et.object,Pt=Et.geometry,Ht=Et.group,Gt=Et.material;Gt.allowOverride===!0&&J!==null&&(Gt=J),Ft.layers.test(Y.layers)&&$u(Ft,O,Y,Pt,Gt,Ht)}}function $u(E,O,Y,J,H,gt){E.onBeforeRender(v,O,Y,J,H,gt),E.modelViewMatrix.multiplyMatrices(Y.matrixWorldInverse,E.matrixWorld),E.normalMatrix.getNormalMatrix(E.modelViewMatrix),H.onBeforeRender(v,O,Y,J,E,gt),H.transparent===!0&&H.side===an&&H.forceSinglePass===!1?(H.side=Ke,H.needsUpdate=!0,v.renderBufferDirect(Y,O,J,H,E,gt),H.side=gi,H.needsUpdate=!0,v.renderBufferDirect(Y,O,J,H,E,gt),H.side=an):v.renderBufferDirect(Y,O,J,H,E,gt),E.onAfterRender(v,O,Y,J,H,gt)}function Fa(E,O,Y){O.isScene!==!0&&(O=st);let J=ht.get(E),H=p.state.lights,gt=p.state.shadowsArray,Et=H.state.version,Ft=j.getParameters(E,H.state,gt,O,Y),Pt=j.getProgramCacheKey(Ft),Ht=J.programs;J.environment=E.isMeshStandardMaterial?O.environment:null,J.fog=O.fog,J.envMap=(E.isMeshStandardMaterial?te:Zt).get(E.envMap||J.environment),J.envMapRotation=J.environment!==null&&E.envMap===null?O.environmentRotation:E.envMapRotation,Ht===void 0&&(E.addEventListener("dispose",ct),Ht=new Map,J.programs=Ht);let Gt=Ht.get(Pt);if(Gt!==void 0){if(J.currentProgram===Gt&&J.lightsStateVersion===Et)return ju(E,Ft),Gt}else Ft.uniforms=j.getUniforms(E),E.onBeforeCompile(Ft,v),Gt=j.acquireProgram(Ft,Pt),Ht.set(Pt,Gt),J.uniforms=Ft.uniforms;let Bt=J.uniforms;return(!E.isShaderMaterial&&!E.isRawShaderMaterial||E.clipping===!0)&&(Bt.clippingPlanes=ut.uniform),ju(E,Ft),J.needsLights=em(E),J.lightsStateVersion=Et,J.needsLights&&(Bt.ambientLightColor.value=H.state.ambient,Bt.lightProbe.value=H.state.probe,Bt.directionalLights.value=H.state.directional,Bt.directionalLightShadows.value=H.state.directionalShadow,Bt.spotLights.value=H.state.spot,Bt.spotLightShadows.value=H.state.spotShadow,Bt.rectAreaLights.value=H.state.rectArea,Bt.ltc_1.value=H.state.rectAreaLTC1,Bt.ltc_2.value=H.state.rectAreaLTC2,Bt.pointLights.value=H.state.point,Bt.pointLightShadows.value=H.state.pointShadow,Bt.hemisphereLights.value=H.state.hemi,Bt.directionalShadowMap.value=H.state.directionalShadowMap,Bt.directionalShadowMatrix.value=H.state.directionalShadowMatrix,Bt.spotShadowMap.value=H.state.spotShadowMap,Bt.spotLightMatrix.value=H.state.spotLightMatrix,Bt.spotLightMap.value=H.state.spotLightMap,Bt.pointShadowMap.value=H.state.pointShadowMap,Bt.pointShadowMatrix.value=H.state.pointShadowMatrix),J.currentProgram=Gt,J.uniformsList=null,Gt}function Ku(E){if(E.uniformsList===null){let O=E.currentProgram.getUniforms();E.uniformsList=xr.seqWithValue(O.seq,E.uniforms)}return E.uniformsList}function ju(E,O){let Y=ht.get(E);Y.outputColorSpace=O.outputColorSpace,Y.batching=O.batching,Y.batchingColor=O.batchingColor,Y.instancing=O.instancing,Y.instancingColor=O.instancingColor,Y.instancingMorph=O.instancingMorph,Y.skinning=O.skinning,Y.morphTargets=O.morphTargets,Y.morphNormals=O.morphNormals,Y.morphColors=O.morphColors,Y.morphTargetsCount=O.morphTargetsCount,Y.numClippingPlanes=O.numClippingPlanes,Y.numIntersection=O.numClipIntersection,Y.vertexAlphas=O.vertexAlphas,Y.vertexTangents=O.vertexTangents,Y.toneMapping=O.toneMapping}function Q0(E,O,Y,J,H){O.isScene!==!0&&(O=st),At.resetTextureUnits();let gt=O.fog,Et=J.isMeshStandardMaterial?O.environment:null,Ft=R===null?v.outputColorSpace:R.isXRRenderTarget===!0?R.texture.colorSpace:fs,Pt=(J.isMeshStandardMaterial?te:Zt).get(J.envMap||Et),Ht=J.vertexColors===!0&&!!Y.attributes.color&&Y.attributes.color.itemSize===4,Gt=!!Y.attributes.tangent&&(!!J.normalMap||J.anisotropy>0),Bt=!!Y.morphAttributes.position,ee=!!Y.morphAttributes.normal,fe=!!Y.morphAttributes.color,Ae=bi;J.toneMapped&&(R===null||R.isXRRenderTarget===!0)&&(Ae=v.toneMapping);let ye=Y.morphAttributes.position||Y.morphAttributes.normal||Y.morphAttributes.color,pe=ye!==void 0?ye.length:0,Vt=ht.get(J),we=p.state.lights;if(Nt===!0&&($===!0||E!==M)){let Ye=E===M&&J.id===b;ut.setState(J,E,Ye)}let re=!1;J.version===Vt.__version?(Vt.needsLights&&Vt.lightsStateVersion!==we.state.version||Vt.outputColorSpace!==Ft||H.isBatchedMesh&&Vt.batching===!1||!H.isBatchedMesh&&Vt.batching===!0||H.isBatchedMesh&&Vt.batchingColor===!0&&H.colorTexture===null||H.isBatchedMesh&&Vt.batchingColor===!1&&H.colorTexture!==null||H.isInstancedMesh&&Vt.instancing===!1||!H.isInstancedMesh&&Vt.instancing===!0||H.isSkinnedMesh&&Vt.skinning===!1||!H.isSkinnedMesh&&Vt.skinning===!0||H.isInstancedMesh&&Vt.instancingColor===!0&&H.instanceColor===null||H.isInstancedMesh&&Vt.instancingColor===!1&&H.instanceColor!==null||H.isInstancedMesh&&Vt.instancingMorph===!0&&H.morphTexture===null||H.isInstancedMesh&&Vt.instancingMorph===!1&&H.morphTexture!==null||Vt.envMap!==Pt||J.fog===!0&&Vt.fog!==gt||Vt.numClippingPlanes!==void 0&&(Vt.numClippingPlanes!==ut.numPlanes||Vt.numIntersection!==ut.numIntersection)||Vt.vertexAlphas!==Ht||Vt.vertexTangents!==Gt||Vt.morphTargets!==Bt||Vt.morphNormals!==ee||Vt.morphColors!==fe||Vt.toneMapping!==Ae||Vt.morphTargetsCount!==pe)&&(re=!0):(re=!0,Vt.__version=J.version);let ln=Vt.currentProgram;re===!0&&(ln=Fa(J,O,H));let Ls=!1,hn=!1,Lr=!1,Se=ln.getUniforms(),_n=Vt.uniforms;if(K.useProgram(ln.program)&&(Ls=!0,hn=!0,Lr=!0),J.id!==b&&(b=J.id,hn=!0),Ls||M!==E){K.buffers.depth.getReversed()&&E.reversedDepth!==!0&&(E._reversedDepth=!0,E.updateProjectionMatrix()),Se.setValue(I,"projectionMatrix",E.projectionMatrix),Se.setValue(I,"viewMatrix",E.matrixWorldInverse);let tn=Se.map.cameraPosition;tn!==void 0&&tn.setValue(I,q.setFromMatrixPosition(E.matrixWorld)),lt.logarithmicDepthBuffer&&Se.setValue(I,"logDepthBufFC",2/(Math.log(E.far+1)/Math.LN2)),(J.isMeshPhongMaterial||J.isMeshToonMaterial||J.isMeshLambertMaterial||J.isMeshBasicMaterial||J.isMeshStandardMaterial||J.isShaderMaterial)&&Se.setValue(I,"isOrthographic",E.isOrthographicCamera===!0),M!==E&&(M=E,hn=!0,Lr=!0)}if(H.isSkinnedMesh){Se.setOptional(I,H,"bindMatrix"),Se.setOptional(I,H,"bindMatrixInverse");let Ye=H.skeleton;Ye&&(Ye.boneTexture===null&&Ye.computeBoneTexture(),Se.setValue(I,"boneTexture",Ye.boneTexture,At))}H.isBatchedMesh&&(Se.setOptional(I,H,"batchingTexture"),Se.setValue(I,"batchingTexture",H._matricesTexture,At),Se.setOptional(I,H,"batchingIdTexture"),Se.setValue(I,"batchingIdTexture",H._indirectTexture,At),Se.setOptional(I,H,"batchingColorTexture"),H._colorsTexture!==null&&Se.setValue(I,"batchingColorTexture",H._colorsTexture,At));let Mn=Y.morphAttributes;if((Mn.position!==void 0||Mn.normal!==void 0||Mn.color!==void 0)&&ft.update(H,Y,ln),(hn||Vt.receiveShadow!==H.receiveShadow)&&(Vt.receiveShadow=H.receiveShadow,Se.setValue(I,"receiveShadow",H.receiveShadow)),J.isMeshGouraudMaterial&&J.envMap!==null&&(_n.envMap.value=Pt,_n.flipEnvMap.value=Pt.isCubeTexture&&Pt.isRenderTargetTexture===!1?-1:1),J.isMeshStandardMaterial&&J.envMap===null&&O.environment!==null&&(_n.envMapIntensity.value=O.environmentIntensity),hn&&(Se.setValue(I,"toneMappingExposure",v.toneMappingExposure),Vt.needsLights&&tm(_n,Lr),gt&&J.fog===!0&&ot.refreshFogUniforms(_n,gt),ot.refreshMaterialUniforms(_n,J,N,W,p.state.transmissionRenderTarget[E.id]),xr.upload(I,Ku(Vt),_n,At)),J.isShaderMaterial&&J.uniformsNeedUpdate===!0&&(xr.upload(I,Ku(Vt),_n,At),J.uniformsNeedUpdate=!1),J.isSpriteMaterial&&Se.setValue(I,"center",H.center),Se.setValue(I,"modelViewMatrix",H.modelViewMatrix),Se.setValue(I,"normalMatrix",H.normalMatrix),Se.setValue(I,"modelMatrix",H.matrixWorld),J.isShaderMaterial||J.isRawShaderMaterial){let Ye=J.uniformsGroups;for(let tn=0,Il=Ye.length;tn<Il;tn++){let Qi=Ye[tn];qt.update(Qi,ln),qt.bind(Qi,ln)}}return ln}function tm(E,O){E.ambientLightColor.needsUpdate=O,E.lightProbe.needsUpdate=O,E.directionalLights.needsUpdate=O,E.directionalLightShadows.needsUpdate=O,E.pointLights.needsUpdate=O,E.pointLightShadows.needsUpdate=O,E.spotLights.needsUpdate=O,E.spotLightShadows.needsUpdate=O,E.rectAreaLights.needsUpdate=O,E.hemisphereLights.needsUpdate=O}function em(E){return E.isMeshLambertMaterial||E.isMeshToonMaterial||E.isMeshPhongMaterial||E.isMeshStandardMaterial||E.isShadowMaterial||E.isShaderMaterial&&E.lights===!0}this.getActiveCubeFace=function(){return S},this.getActiveMipmapLevel=function(){return A},this.getRenderTarget=function(){return R},this.setRenderTargetTextures=function(E,O,Y){let J=ht.get(E);J.__autoAllocateDepthBuffer=E.resolveDepthBuffer===!1,J.__autoAllocateDepthBuffer===!1&&(J.__useRenderToTexture=!1),ht.get(E.texture).__webglTexture=O,ht.get(E.depthTexture).__webglTexture=J.__autoAllocateDepthBuffer?void 0:Y,J.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(E,O){let Y=ht.get(E);Y.__webglFramebuffer=O,Y.__useDefaultFramebuffer=O===void 0};let nm=I.createFramebuffer();this.setRenderTarget=function(E,O=0,Y=0){R=E,S=O,A=Y;let J=!0,H=null,gt=!1,Et=!1;if(E){let Pt=ht.get(E);if(Pt.__useDefaultFramebuffer!==void 0)K.bindFramebuffer(I.FRAMEBUFFER,null),J=!1;else if(Pt.__webglFramebuffer===void 0)At.setupRenderTarget(E);else if(Pt.__hasExternalTextures)At.rebindTextures(E,ht.get(E.texture).__webglTexture,ht.get(E.depthTexture).__webglTexture);else if(E.depthBuffer){let Bt=E.depthTexture;if(Pt.__boundDepthTexture!==Bt){if(Bt!==null&&ht.has(Bt)&&(E.width!==Bt.image.width||E.height!==Bt.image.height))throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");At.setupDepthRenderbuffer(E)}}let Ht=E.texture;(Ht.isData3DTexture||Ht.isDataArrayTexture||Ht.isCompressedArrayTexture)&&(Et=!0);let Gt=ht.get(E).__webglFramebuffer;E.isWebGLCubeRenderTarget?(Array.isArray(Gt[O])?H=Gt[O][Y]:H=Gt[O],gt=!0):E.samples>0&&At.useMultisampledRTT(E)===!1?H=ht.get(E).__webglMultisampledFramebuffer:Array.isArray(Gt)?H=Gt[Y]:H=Gt,C.copy(E.viewport),L.copy(E.scissor),D=E.scissorTest}else C.copy(vt).multiplyScalar(N).floor(),L.copy(St).multiplyScalar(N).floor(),D=Rt;if(Y!==0&&(H=nm),K.bindFramebuffer(I.FRAMEBUFFER,H)&&J&&K.drawBuffers(E,H),K.viewport(C),K.scissor(L),K.setScissorTest(D),gt){let Pt=ht.get(E.texture);I.framebufferTexture2D(I.FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_CUBE_MAP_POSITIVE_X+O,Pt.__webglTexture,Y)}else if(Et){let Pt=O;for(let Ht=0;Ht<E.textures.length;Ht++){let Gt=ht.get(E.textures[Ht]);I.framebufferTextureLayer(I.FRAMEBUFFER,I.COLOR_ATTACHMENT0+Ht,Gt.__webglTexture,Y,Pt)}}else if(E!==null&&Y!==0){let Pt=ht.get(E.texture);I.framebufferTexture2D(I.FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_2D,Pt.__webglTexture,Y)}b=-1},this.readRenderTargetPixels=function(E,O,Y,J,H,gt,Et,Ft=0){if(!(E&&E.isWebGLRenderTarget)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let Pt=ht.get(E).__webglFramebuffer;if(E.isWebGLCubeRenderTarget&&Et!==void 0&&(Pt=Pt[Et]),Pt){K.bindFramebuffer(I.FRAMEBUFFER,Pt);try{let Ht=E.textures[Ft],Gt=Ht.format,Bt=Ht.type;if(!lt.textureFormatReadable(Gt)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(!lt.textureTypeReadable(Bt)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}O>=0&&O<=E.width-J&&Y>=0&&Y<=E.height-H&&(E.textures.length>1&&I.readBuffer(I.COLOR_ATTACHMENT0+Ft),I.readPixels(O,Y,J,H,Ut.convert(Gt),Ut.convert(Bt),gt))}finally{let Ht=R!==null?ht.get(R).__webglFramebuffer:null;K.bindFramebuffer(I.FRAMEBUFFER,Ht)}}},this.readRenderTargetPixelsAsync=async function(E,O,Y,J,H,gt,Et,Ft=0){if(!(E&&E.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let Pt=ht.get(E).__webglFramebuffer;if(E.isWebGLCubeRenderTarget&&Et!==void 0&&(Pt=Pt[Et]),Pt)if(O>=0&&O<=E.width-J&&Y>=0&&Y<=E.height-H){K.bindFramebuffer(I.FRAMEBUFFER,Pt);let Ht=E.textures[Ft],Gt=Ht.format,Bt=Ht.type;if(!lt.textureFormatReadable(Gt))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!lt.textureTypeReadable(Bt))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let ee=I.createBuffer();I.bindBuffer(I.PIXEL_PACK_BUFFER,ee),I.bufferData(I.PIXEL_PACK_BUFFER,gt.byteLength,I.STREAM_READ),E.textures.length>1&&I.readBuffer(I.COLOR_ATTACHMENT0+Ft),I.readPixels(O,Y,J,H,Ut.convert(Gt),Ut.convert(Bt),0);let fe=R!==null?ht.get(R).__webglFramebuffer:null;K.bindFramebuffer(I.FRAMEBUFFER,fe);let Ae=I.fenceSync(I.SYNC_GPU_COMMANDS_COMPLETE,0);return I.flush(),await rp(I,Ae,4),I.bindBuffer(I.PIXEL_PACK_BUFFER,ee),I.getBufferSubData(I.PIXEL_PACK_BUFFER,0,gt),I.deleteBuffer(ee),I.deleteSync(Ae),gt}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(E,O=null,Y=0){let J=Math.pow(2,-Y),H=Math.floor(E.image.width*J),gt=Math.floor(E.image.height*J),Et=O!==null?O.x:0,Ft=O!==null?O.y:0;At.setTexture2D(E,0),I.copyTexSubImage2D(I.TEXTURE_2D,Y,0,0,Et,Ft,H,gt),K.unbindTexture()};let im=I.createFramebuffer(),sm=I.createFramebuffer();this.copyTextureToTexture=function(E,O,Y=null,J=null,H=0,gt=null){gt===null&&(H!==0?(ar("WebGLRenderer: copyTextureToTexture function signature has changed to support src and dst mipmap levels."),gt=H,H=0):gt=0);let Et,Ft,Pt,Ht,Gt,Bt,ee,fe,Ae,ye=E.isCompressedTexture?E.mipmaps[gt]:E.image;if(Y!==null)Et=Y.max.x-Y.min.x,Ft=Y.max.y-Y.min.y,Pt=Y.isBox3?Y.max.z-Y.min.z:1,Ht=Y.min.x,Gt=Y.min.y,Bt=Y.isBox3?Y.min.z:0;else{let Mn=Math.pow(2,-H);Et=Math.floor(ye.width*Mn),Ft=Math.floor(ye.height*Mn),E.isDataArrayTexture?Pt=ye.depth:E.isData3DTexture?Pt=Math.floor(ye.depth*Mn):Pt=1,Ht=0,Gt=0,Bt=0}J!==null?(ee=J.x,fe=J.y,Ae=J.z):(ee=0,fe=0,Ae=0);let pe=Ut.convert(O.format),Vt=Ut.convert(O.type),we;O.isData3DTexture?(At.setTexture3D(O,0),we=I.TEXTURE_3D):O.isDataArrayTexture||O.isCompressedArrayTexture?(At.setTexture2DArray(O,0),we=I.TEXTURE_2D_ARRAY):(At.setTexture2D(O,0),we=I.TEXTURE_2D),I.pixelStorei(I.UNPACK_FLIP_Y_WEBGL,O.flipY),I.pixelStorei(I.UNPACK_PREMULTIPLY_ALPHA_WEBGL,O.premultiplyAlpha),I.pixelStorei(I.UNPACK_ALIGNMENT,O.unpackAlignment);let re=I.getParameter(I.UNPACK_ROW_LENGTH),ln=I.getParameter(I.UNPACK_IMAGE_HEIGHT),Ls=I.getParameter(I.UNPACK_SKIP_PIXELS),hn=I.getParameter(I.UNPACK_SKIP_ROWS),Lr=I.getParameter(I.UNPACK_SKIP_IMAGES);I.pixelStorei(I.UNPACK_ROW_LENGTH,ye.width),I.pixelStorei(I.UNPACK_IMAGE_HEIGHT,ye.height),I.pixelStorei(I.UNPACK_SKIP_PIXELS,Ht),I.pixelStorei(I.UNPACK_SKIP_ROWS,Gt),I.pixelStorei(I.UNPACK_SKIP_IMAGES,Bt);let Se=E.isDataArrayTexture||E.isData3DTexture,_n=O.isDataArrayTexture||O.isData3DTexture;if(E.isDepthTexture){let Mn=ht.get(E),Ye=ht.get(O),tn=ht.get(Mn.__renderTarget),Il=ht.get(Ye.__renderTarget);K.bindFramebuffer(I.READ_FRAMEBUFFER,tn.__webglFramebuffer),K.bindFramebuffer(I.DRAW_FRAMEBUFFER,Il.__webglFramebuffer);for(let Qi=0;Qi<Pt;Qi++)Se&&(I.framebufferTextureLayer(I.READ_FRAMEBUFFER,I.COLOR_ATTACHMENT0,ht.get(E).__webglTexture,H,Bt+Qi),I.framebufferTextureLayer(I.DRAW_FRAMEBUFFER,I.COLOR_ATTACHMENT0,ht.get(O).__webglTexture,gt,Ae+Qi)),I.blitFramebuffer(Ht,Gt,Et,Ft,ee,fe,Et,Ft,I.DEPTH_BUFFER_BIT,I.NEAREST);K.bindFramebuffer(I.READ_FRAMEBUFFER,null),K.bindFramebuffer(I.DRAW_FRAMEBUFFER,null)}else if(H!==0||E.isRenderTargetTexture||ht.has(E)){let Mn=ht.get(E),Ye=ht.get(O);K.bindFramebuffer(I.READ_FRAMEBUFFER,im),K.bindFramebuffer(I.DRAW_FRAMEBUFFER,sm);for(let tn=0;tn<Pt;tn++)Se?I.framebufferTextureLayer(I.READ_FRAMEBUFFER,I.COLOR_ATTACHMENT0,Mn.__webglTexture,H,Bt+tn):I.framebufferTexture2D(I.READ_FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_2D,Mn.__webglTexture,H),_n?I.framebufferTextureLayer(I.DRAW_FRAMEBUFFER,I.COLOR_ATTACHMENT0,Ye.__webglTexture,gt,Ae+tn):I.framebufferTexture2D(I.DRAW_FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_2D,Ye.__webglTexture,gt),H!==0?I.blitFramebuffer(Ht,Gt,Et,Ft,ee,fe,Et,Ft,I.COLOR_BUFFER_BIT,I.NEAREST):_n?I.copyTexSubImage3D(we,gt,ee,fe,Ae+tn,Ht,Gt,Et,Ft):I.copyTexSubImage2D(we,gt,ee,fe,Ht,Gt,Et,Ft);K.bindFramebuffer(I.READ_FRAMEBUFFER,null),K.bindFramebuffer(I.DRAW_FRAMEBUFFER,null)}else _n?E.isDataTexture||E.isData3DTexture?I.texSubImage3D(we,gt,ee,fe,Ae,Et,Ft,Pt,pe,Vt,ye.data):O.isCompressedArrayTexture?I.compressedTexSubImage3D(we,gt,ee,fe,Ae,Et,Ft,Pt,pe,ye.data):I.texSubImage3D(we,gt,ee,fe,Ae,Et,Ft,Pt,pe,Vt,ye):E.isDataTexture?I.texSubImage2D(I.TEXTURE_2D,gt,ee,fe,Et,Ft,pe,Vt,ye.data):E.isCompressedTexture?I.compressedTexSubImage2D(I.TEXTURE_2D,gt,ee,fe,ye.width,ye.height,pe,ye.data):I.texSubImage2D(I.TEXTURE_2D,gt,ee,fe,Et,Ft,pe,Vt,ye);I.pixelStorei(I.UNPACK_ROW_LENGTH,re),I.pixelStorei(I.UNPACK_IMAGE_HEIGHT,ln),I.pixelStorei(I.UNPACK_SKIP_PIXELS,Ls),I.pixelStorei(I.UNPACK_SKIP_ROWS,hn),I.pixelStorei(I.UNPACK_SKIP_IMAGES,Lr),gt===0&&O.generateMipmaps&&I.generateMipmap(we),K.unbindTexture()},this.initRenderTarget=function(E){ht.get(E).__webglFramebuffer===void 0&&At.setupRenderTarget(E)},this.initTexture=function(E){E.isCubeTexture?At.setTextureCube(E,0):E.isData3DTexture?At.setTexture3D(E,0):E.isDataArrayTexture||E.isCompressedArrayTexture?At.setTexture2DArray(E,0):At.setTexture2D(E,0),K.unbindTexture()},this.resetState=function(){S=0,A=0,R=null,K.reset(),bt.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Nn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(t){this._outputColorSpace=t;let e=this.getContext();e.drawingBufferColorSpace=se._getDrawingBufferColorSpace(t),e.unpackColorSpace=se._getUnpackColorSpace()}};var Qy=[.65,.69,.59,.33,1,.57,.86,1],Yc=[16773852,16764049,15006463,16768429,15333375,16773578,16757573,12446463],va=36;function cu(i){return i-va*Math.floor(i/va+.5)}var yr=class{constructor(t){let e=un(727+t*31);this.id=t,this.snow=t===4||t===7,this.leaf=t===6;let n=Math.round(560*Qy[t]);this.seeds=new Float32Array(n*5);for(let s=0;s<5*n;s++)this.seeds[s]=e();this.points=new Float32Array(n*7)}sample(t,e,n,s,r){if(t.phase!=="flight"||n===0||t.v<16)return 0;let a=B((30-t.terrainDistance)/26),c=B((t.v-16)/30)*(this.snow?.78:.16+.64*a+.3*t.tuck);if(c<.035)return 0;let l=s*e.focal,h=this.seeds,u=this.points,f=t.vx*e.fx+t.vy*e.fy+t.vz*e.fz,d=t.vx*e.rx+t.vy*e.ry+t.vz*e.rz,g=t.vx*e.ux+t.vy*e.uy+t.vz*e.uz,x=this.leaf?.7:1,m=0;for(let p=0;p<h.length;p+=5){let _=h[p+3],y=h[p+4],v=cu(h[p]*va+n*(1.25+.8*y)-e.x),w=cu(h[p+1]*va-n*(.24+.78*_)-e.y),S=cu(h[p+2]*va-n*.52-e.z),A=v*v+w*w+S*S;if(A>310)continue;let R=v*e.fx+w*e.fy+S*e.fz;if(R<1.25)continue;let b=(v*e.rx+w*e.ry+S*e.rz)/R,M=(v*e.ux+w*e.uy+S*e.uz)/R,C=r*.5+l*b,L=s*.5-l*M;if(C<0||L<0||C>r||L>s)continue;let D=c*(.38+.56*_)*B((310-A)/160)*B((R-1.25)/1.9)*(.14+.86*B((b*b+M*M)/.11));if(D<.035)continue;let U=(.004+y*.004)*l/R;u[m++]=C,u[m++]=L,u[m++]=R,u[m++]=(d-b*f)*U,u[m++]=(M*f-g)*U,u[m++]=Math.min(5,Math.max(s*9e-4,(this.leaf?.047:.018)*(.35+_)*l/R)),u[m++]=D*x}return m}};var Zc=class extends yr{constructor(t,e){super(e);let n=new yi;n.setAttribute("position",new ae([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3)),n.setIndex([0,1,2,2,1,3]);let s=this.buffer=new _i(this.points,7).setUsage(Si);n.setAttribute("centre",new Xe(s,3,0)),n.setAttribute("trace",new Xe(s,4,3));let r=new ge({name:"Spindrift",depthWrite:!1,transparent:!0,toneMapped:!1,uniforms:{screenSize:{value:new jt},tint:{value:new Qt(Yc[e]).convertLinearToSRGB()}},vertexShader:`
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
        }`});this.obj=new de(n,r),this.obj.frustumCulled=!1,this.obj.renderOrder=124,t.add(this.obj)}draw(t,e,n,s,r){let a=this.obj,o=this.sample(t,e,n,r,s);a.visible=o>0,o&&(a.geometry.instanceCount=o/7,a.material.uniforms.screenSize.value.set(s,r),this.buffer.clearUpdateRanges(),this.buffer.addUpdateRange(0,o),this.buffer.needsUpdate=!0)}};var Ti=Math.PI*2,{abs:_r,sin:je,cos:Ai,pow:Mr,min:Hp,max:si,PI:Ma,sqrt:t2}=Math,Gp=i=>Hp(1,si(0,i)),kp=(i,t,e)=>i+e*(t-i),Np=(i,t)=>Math.sign(i)*Mr(_r(i),t),lu=([i,t,e])=>{let n=Math.hypot(i,t,e)||1;return[i/n,t/n,e/n]},Op=([i,t,e],[n,s,r])=>[t*r-e*s,e*n-i*r,i*s-t*n,t*s-i*n],e2=(i,t)=>[i[0]-t[0],i[1]-t[1],i[2]-t[2]],Oe=0,Ne=1,gn=2,xn=3,bs=4,br=5,_a=6,ya=7,Jc=8,hu=9,n2=10,Bp=11,i2=12,s2=13,fu=14,r2=15,Wp=16,uu=17,a2=18,Vp=19,o2=20,c2=21,Xp=0,l2=1,h2=2,u2=3;function f2(i){let t=[],e=[],n=[],s=[],r=[],a=Xp;function o(f,d,g,x,m=!1){let p=t.length/3;for(let _=0;_<=d;_++){for(let y=0;y<=f;y++){let v=y/f,w=_/d,S=x(v,w,_);if(t.push(S[0],S[1],S[2]),e.push(S[3]??v,S[4]??w),n.push(g,a,S[5]??1),y<f&&_<d){let A=p+_*(f+1)+y,R=A+1,b=A+f+1,M=b+1;s.push(A,R,b,b,R,M)}}m&&r.push(p+_*(f+1),p+_*(f+1)+f)}}function c(f,d,g,x=16,m=1){i&&(x=si(6,2*Math.round(.3*x))),o(x,g.length-1,f,(p,_,y)=>{let[v,w,S,A,R,b=1]=g[y],M=p*Ti,C=w+A*Np(je(M),m),L=S+R*Np(Ai(M),m);return[...d==="x"?[v,L,C]:d==="y"?[C,v,L]:[C,L,v],p,_,b]},!0)}function l(f,d,g,x,m,p,_,y=10,v=5){i&&(y=si(6,y-4),v=si(3,v-2)),o(y,v,f,(w,S)=>{let A=Ti*w,R=(S-.5)*Ma,b=si(.001,Ai(R));return[d+m*je(A)*b,g+p*Ai(A)*b,x+_*je(R)]},!0)}function h(f,d,g,x=5){i&&(x=si(4,x-2),d.length>7&&(d=d.filter((p,_)=>_%2===0||_===d.length-1)));let m=[];for(let p=0;p<d.length;p++){let _=lu(e2(d[Hp(d.length-1,p+1)],d[si(p-1,0)])),y=p===0?_r(_[1])>.93?[1,0,0]:[0,1,0]:m[p-1][0],v=lu(Op(_,y)),w=lu(Op(v,_));m.push([w,v])}o(x,d.length-1,f,(p,_,y)=>{let[v,w]=m[y],S=d[y],A=Ai(Ti*p)*g,R=je(Ti*p)*g;return[S[0]+v[0]*A+w[0]*R,S[1]+v[1]*A+w[1]*R,S[2]+v[2]*A+w[2]*R]},!0)}function u(){let f=new Ee;f.setAttribute("position",new ae(t,3)),f.setAttribute("uv",new ae(e,2)),f.setAttribute("cut",new ae(n,3)),f.setIndex(s),f.computeVertexNormals();let d=f.attributes.normal.array;for(let g=0;g<r.length;g+=2){let x=r[g]*3,m=r[g+1]*3;for(let p=0;p<3;p++)d[x+p]=d[m+p]=(d[x+p]+d[m+p])*.5}return f.normalizeNormals(),f}return{lean:i,grid:o,loft:c,globe:l,tube:h,bake:u,region(f){a=f}}}function d2({lean:i,loft:t,globe:e,tube:n,grid:s,region:r}){r(Xp),t(fu,"z",[[-.598,0,.093,.078,.062,.63],[-.561,0,.068,.169,.093],[-.523,0,.047,.226,.111],[-.45,0,.026,.25,.129],[-.378,0,.014,.221,.141],[-.295,0,.01,.193,.142],[-.15,0,-.002,.151,.121],[-.069,0,-.008,.152,.128],[.045,0,-.02,.18,.132],[.137,0,-.03,.192,.107],[.212,0,-.035,.128,.09,.65],[.234,0,-.03,.031,.018,.55]],20,.8),t(Oe,"z",[[-.695,0,.152,.073,.093],[-.615,0,.124,.093,.116],[-.54,0,.092,.119,.11],[-.501,0,.066,.082,.081]]);for(let a of[-1,1]){let o=[[-.557,.138,.125],[-.576,.143,.074],[-.549,.148,-.023],[-.486,.151,-.093],[-.411,.152,-.117],[-.315,.145,-.107],[-.221,.129,-.09],[-.12,.114,-.102],[-.04,.113,-.116],[.079,.14,-.102]];s(i?1:5,o.length-1,uu,(c,l,h)=>{let[u,f,d]=o[h],g=(c-.5)*.058,x=h<3?1-h/3:0;return[a*(f+g),d+(h<3?.003:-.015)+g*.58,u-x*.01]}),i||n(bs,o.map(([c,l,h])=>[a*(l+.029),h+(c<-.54?.017:.001),c-(c<-.54?.009:0)]),.005);for(let c of[-.38,-.029]){let l=c<-.1?.15:.113,h=c<-.1?-.137:-.135;t(gn,"z",[[c-.029,a*l,h,.035,.004],[c-.022,a*l,h,.038,.012],[c+.022,a*l,h,.038,.012],[c+.029,a*l,h,.035,.005]],10,.4),i||t(Oe,"z",[[c-.018,a*l,h-.013,.026,.002],[c+.018,a*l,h-.013,.026,.002]],8,.4),i||n(ya,[[a*(l-.038),h-.015,c],[a*(l+.038),h-.015,c]],.005,6)}n(Ne,[[a*.14,.122,-.31],[a*.192,.061,-.265],[a*.182,-.042,-.235],[a*.14,-.099,-.205]],.02,6),n(a2,[[a*.163,.096,-.051],[a*.185,.042,.012],[a*.188,-.045,.048],[a*.136,-.097,.07]],.023,6),n(ya,[[a*.202,.013,.032],[a*.19,.041,.001]],.007),n(a===1?hu:_a,[[a*.117,-.124,-.275],[a*.1,-.138,-.243],[a*.065,-.153,-.239],[a*.065,-.161,-.277],[a*.102,-.147,-.291]],.011,7)}t(uu,"x",[[-.154,-.428,-.108,.026,.011],[-.097,-.428,-.123,.026,.011],[0,-.428,-.123,.026,.011],[.152,-.428,-.113,.026,.011]],8,.42),t(ya,"x",[[-.038,-.428,-.125,.029,.014],[.023,-.428,-.125,.029,.014]],10,.45),t(Oe,"x",[[-.027,-.428,-.132,.021,.012],[.014,-.428,-.132,.021,.012]],10,.45),n(Vp,[[0,-.07,-.58],[0,-.107,-.48],[0,-.135,-.344],[0,-.138,-.237],[0,-.122,-.165],[0,-.151,.009],[0,-.132,.176]],.007),t(Oe,"z",[[-.503,0,.12,.1,.034],[-.46,0,.128,.157,.058],[-.35,0,.115,.171,.064],[-.16,0,.099,.155,.061],[.047,0,.101,.163,.064],[.13,0,.094,.132,.05],[.153,0,.082,.026,.016]],18,.58),t(r2,"z",[[-.481,0,.15,.083,.024],[-.458,0,.173,.132,.034],[-.406,0,.178,.146,.044],[-.323,0,.171,.146,.045],[-.244,0,.166,.142,.04],[-.187,0,.159,.139,.037],[-.176,0,.155,.134,.033],[-.163,0,.157,.138,.037],[-.125,0,.165,.144,.043],[-.043,0,.166,.15,.046],[.056,0,.158,.148,.047],[.112,0,.149,.138,.04],[.135,0,.133,.104,.021],[.14,0,.12,.04,.009]],24,.49);for(let a of[-1,1]){let o=[[.092,.181,-.474],[.125,.204,-.43],[.132,.203,-.372],[.124,.195,-.265],[.111,.189,-.181],[.128,.197,-.115],[.137,.197,-.023],[.135,.188,.06],[.119,.176,.104],[.086,.154,.13]];n(bs,o.map(([c,l,h])=>[a*c,l,h]),.008),i||n(Vp,o.map(([c,l,h])=>[a*(c-.011),l+.008,h]),.003,4),t(Ne,"z",[[-.468,a*.136,.15,.02,.019],[-.408,a*.156,.164,.023,.029],[-.323,a*.158,.15,.023,.03],[-.18,a*.141,.131,.021,.029],[-.09,a*.16,.144,.021,.027],[.014,a*.161,.14,.02,.031],[.105,a*.144,.128,.02,.027],[.13,a*.125,.119,.007,.012]],10,.7),i||n(ya,[[a*.149,.19,-.437],[a*.16,.197,-.377]],.006),n(Oe,[[a*.143,.171,-.178],[a*.117,.189,-.167],[0,.198,-.16]],.007,5),n(bs,[[a*.135,.184,.036],[a*.081,.204,.065],[0,.2,.097]],.008)}e(gn,0,.206,.039,.027,.008,.024,12,5),e(Jc,0,.213,.039,.013,.006,.012,8,4),n(hu,[[.137,.124,.093],[.168,.135,.124],[.168,.14,.171],[.14,.144,.174],[.124,.14,.122]],.012,6)}function p2({lean:i,grid:t,loft:e,globe:n,tube:s,region:r}){r(u2);let a=0,o=.207,c=-.736;e(n2,"y",[[-.16,.015,.003,.002],[-.154,.015,.066,.065],[-.143,.012,.101,.093],[-.122,.021,.122,.127],[-.087,.015,.14,.143],[-.024,.006,.148,.157],[.058,.008,.147,.157],[.099,.01,.131,.144],[.13,.014,.101,.125],[.151,.014,.064,.083],[.161,.016,.032,.044],[.163,.016,.002,.003]].map(([u,f,d,g])=>[o+u,a,c+f,d,g]),28,.88);let l=(u,f,d=0)=>{let g=(u-.5)*2.95,x=Ai(g),m=je(g),p=.64+.36*x,_=(f-.5)*.18*p+.009+.006*x,y=1-.12*Mr(_r(f-.45)*2,2);return[m*(.154+d)*y,o+_,c+.004-x*(.201+d)*y]};t(i?18:32,i?7:12,Bp,(u,f)=>l(u,f));for(let u of[0,1]){let f=Array.from({length:29},(d,g)=>l(g/28,u,-.002));s(Oe,f,.011,5),s(u===0?gn:xn,Array.from({length:29},(d,g)=>l(g/28,u,.009)),.004),s(Ne,Array.from({length:9},(d,g)=>l(u,g/8,0)),.015,6)}e(bs,"y",[[-.159,-.072,.002,.004],[-.156,-.091,.058,.074],[-.142,-.097,.093,.083],[-.112,-.099,.107,.088],[-.089,-.084,.12,.099],[-.057,-.051,.121,.107]].map(([u,f,d,g])=>[o+u,a,c+f,d,g]),20,.72);for(let u of[-1,1]){if(s(Ne,[[u*.123,o-.049,c-.086],[u*.082,o-.071,c-.164],[u*.037,o-.089,c-.187],[0,o-.093,c-.186]],.005),s(Oe,[[u*.021,o-.119,c-.186],[u*.059,o-.101,c-.174],[u*.099,o-.085,c-.141]],.008),s(xn,[[u*.023,o-.131,c-.178],[u*.051,o-.121,c-.176]],.004,4),n(Ne,u*.139,o+.015,c-.004,.023,.052,.044,12),n(gn,u*.157,o+.022,c-.011,.013,.034,.034,10),n(Oe,u*.167,o+.022,c-.011,.007,.021,.021,10),i||n(ya,u*.172,o+.022,c-.011,.004,.012,.012,8),s(Oe,[[u*.071,o+.142,c-.04],[u*.083,o+.142,c+.015],[u*.088,o+.115,c+.086]],.007),i||s(gn,[[u*.076,o+.144,c-.041],[u*.088,o+.144,c+.015],[u*.094,o+.117,c+.086]],.003),!i)for(let f=0;f<3;f++){let d=.126-f*.008,g=.07+f*.015;s(gn,[[u*.052,o+d,c+g],[u*.033,o+d+.013,c+g],[u*.02,o+d+.014,c+g]],.004,5)}s(xn,[[u*.109,o+.097,c-.059],[u*.137,o+.07,c+.001],[u*.108,o+.046,c+.132],[u*.076,o+.022,c+.15]],.006),s(Oe,[[u*.1,o-.048,c+.132],[u*.06,o-.069,c+.144],[0,o-.074,c+.145]],.016),i||s(gn,[[u*.066,o+.025,c+.15],[u*.057,o-.004,c+.154]],.007)}e(Oe,"x",[[-.054,c+.152,o+.012,.011,.025],[0,c+.168,o+.01,.01,.02],[.054,c+.152,o+.012,.011,.025]],10,.48),s(Jc,[[-.04,o+.01,c+.164],[0,o+.011,c+.177],[.04,o+.01,c+.164]],.006),e(Ne,"y",[[o-.152,0,c-.175,.012,.004],[o-.144,0,c-.179,.017,.004],[o-.115,0,c-.186,.025,.006],[o-.112,0,c-.184,.001,.004]],10,.47),e(Oe,"y",[[o+.153,0,c-.012,.044,.039],[o+.168,0,c-.012,.046,.041],[o+.174,0,c-.012,.039,.036],[o+.177,0,c-.012,.011,.01]],10,.5),e(gn,"y",[[o+.167,0,c-.008,.023,.019],[o+.19,0,c-.008,.022,.017]],8,.38);let h=o+.218;e(Ne,"z",[[c-.041,0,h,.002,.002],[c-.04,0,h,.034,.025],[c-.037,0,h,.043,.031],[c-.006,0,h,.043,.031],[c-.001,0,h,.039,.027],[c+.001,0,h,.001,.001]],12,.39),n(Oe,.013,h,c-.041,.022,.022,.013,8,4),n(Bp,.013,h,c-.051,.015,.015,.006,8,4),i||n(hu,-.026,h+.014,c-.04,.005,.005,.003,6,3),e(Oe,"z",[[c-.001,0,h,.034,.02],[c+.003,0,h,.031,.016],[c+.005,0,h,.002,.003]],8,.39),s(Jc,[[-.022,h+.005,c+.005],[.011,h+.005,c+.005]],.003,4)}function m2(i,t){let{lean:e,grid:n,loft:s,tube:r,region:a}=i;a(l2);let o=[[.124,-.439,.038,.104,.091],[.213,-.463,.04,.119,.108],[.29,-.46,.053,.108,.101],[.369,-.449,.055,.095,.093],[.406,-.445,.054,.089,.084],[.459,-.432,.051,.088,.078],[.508,-.419,.042,.076,.07],[.555,-.401,.035,.072,.066],[.592,-.385,.035,.078,.074],[.682,-.349,.04,.08,.067],[.748,-.319,.045,.069,.059],[.81,-.299,.056,.054,.048],[.889,-.284,.058,.038,.038]],c=m=>m.map(([p,..._])=>[t*p,..._]);s(fu,"x",c(o),16,.84);function l(m,p,_=12){s(m,"x",c(p),_,.83)}n(e?10:16,e?1:3,o2,(m,p)=>{let _=Ti*m,y=p*.057,v=y*Ai(_),w=y*je(_);return[t*(.351+v),.064+w,-.556+v*.18+.42*w*w/.085,.5+.5*p*Ai(_),.5+.5*p*je(_)]},!0);let h=Array.from({length:23},(m,p)=>{let _=Ti*p/22,y=.057*Ai(_),v=.057*je(_);return[t*(.351+y),.064+v,-.556+y*.18+.42*v*v/.085]});e||r(xn,h,.0035,5),l(Ne,[[.488,-.425,.044,.084,.08],[.533,-.407,.041,.081,.074],[.562,-.398,.043,.08,.073],[.6,-.38,.039,.082,.079]]);let u=[[.413,-.445,.058,.094,.088],[.46,-.432,.055,.093,.085],[.483,-.425,.051,.089,.083],[.486,-.425,.049,.088,.078],[.647,-.363,.047,.086,.073],[.702,-.34,.048,.085,.068]];l(xn,u.slice(0,2),16),l(_a,u.slice(2,4),16),l(br,u.slice(4,6),16);let f=o.slice(4,11).map(([m,p,_,y])=>[t*m,_+.032,p-y*.992]);if(e||r(Ne,f,.005),r(xn,f.map(([m,p,_])=>[m,p+.006,_+.001]),.003),!e)for(let m of[0,3,5]){let[p,_,y]=f[m];r(gn,[[p-t*.003,_+.013,y-.002],[p+t*.007,_-.009,y-.009]],.007)}l(Oe,[[.771,-.315,.049,.069,.055],[.805,-.305,.054,.063,.058],[.865,-.285,.056,.056,.053]],12),l(_a,[[.842,-.296,.053,.06,.057],[.861,-.287,.053,.058,.056]],14),t<0&&(s(gn,"y",[[.077,-.798,-.32,.039,.044],[.121,-.798,-.32,.039,.044],[.128,-.798,-.32,.034,.04]],14),s(Oe,"y",[[.128,-.798,-.32,.034,.04],[.132,-.798,-.32,.033,.035],[.133,-.798,-.32,.001,.001]],14),n(e?10:14,e?1:2,c2,(m,p)=>{let _=Ti*m,y=p*Ai(_),v=p*je(_);return[-.798+y*.032,.135,-.32+v*.032,.5+.5*y,.5+.5*v]},!0)),l(Wp,[[.823,-.291,.058,.042,.04],[.875,-.283,.054,.056,.047],[.922,-.284,.055,.062,.044],[.964,-.281,.046,.058,.038],[.992,-.283,.042,.036,.022],[1.005,-.283,.041,.007,.005]]),r(Ne,[[t*.912,.059,-.326],[t*.944,.054,-.357],[t*.981,.043,-.346],[t*.98,.029,-.315]],.023,7);for(let m=0;m<4;m+=e?2:1){let p=-.32+.026*m,_=m===3?-.017:m===2?.003:.013;r(m===0?bs:gn,[[t*.902,.093,p],[t*.934,.091,p+.002],[t*(.971+_),.081,p+.002]],.012,6),r(Ne,[[t*(.965+_),.073,p],[t*(1.008+_),.062,p],[t*(1.009+_),.035,p],[t*(.981+_),.021,p]],.015,6)}let d=(m,p,_)=>{let y=.126+.82*m,v=-.49+.24*m*m,w=.598-.78*Mr(m,1.23),S=kp(v,w,p),A=je(Ma*8*m),R=t2(si(.002,A*A)),b=Mr(si(1e-4,je(Ma*Mr(p,.84))),.5),M=.065-.067*m+.054*m*m,C=-.139+.064*m+.084*m*m,L=(.073-.038*m)*b*(.72+.28*R),D=kp(M,C,p)+.036*b+_*(L+.009)+.002*je(Ti*(m*6+p*.31))*p*p,U=(.69+.27*Gp((y-.185-.17*p)*6))*(.85+.15*R);return[t*y,D,S,m,p,U]},g=e?32:48,x=e?8:12;for(let m of[1,-1])n(m===1?g:e?16:32,x,i2,(p,_)=>d(p,_,m));for(let m of[0,1]){n(g,1,Ne,(_,y)=>d(_,m,y*2-1));let p=Array.from({length:g/2+1},(_,y)=>d(y*2/g,m,.88));r(m?br:Ne,p,m?.012:.011,5)}for(let m of[0,1])n(1,x,br,(p,_)=>d(m,_,p*2-1));r(xn,Array.from({length:x+1},(m,p)=>d(1,p/x,1)),.009,5);for(let m=1;m<=(e?2:4);m++){let p=1-m*.041;r(m===1?_a:m===2?xn:Ne,[d(p,.89,1),d(p,.97,1),d(p,1,1)],.007,4)}}function g2({lean:i,grid:t,loft:e,globe:n,tube:s,region:r}){r(h2);let a=c=>.135+.213*c;for(let c of[-1,1]){let l=[[.009,.088,-.024,.099,.122],[.09,.105,-.027,.103,.125],[.151,.116,-.032,.109,.124],[.25,.142,-.053,.096,.112],[.31,.158,-.07,.091,.097],[.434,.196,-.096,.076,.077],[.501,.22,-.104,.079,.074],[.553,.24,-.106,.078,.071],[.641,.269,-.101,.081,.078],[.74,.298,-.101,.072,.07],[.829,.321,-.108,.052,.053],[.892,.335,-.115,.042,.041]],h=f=>f.map(([d,g,...x])=>[d,c*g,...x]);e(fu,"z",h(l),16,.85),e(Ne,"z",h([[.416,.19,-.096,.083,.082],[.502,.22,-.101,.085,.082],[.555,.24,-.102,.083,.077]]),16,.84),e(xn,"z",h([[.563,.244,-.101,.084,.078],[.603,.257,-.1,.085,.081]]),16,.84),e(_a,"z",h([[.608,.258,-.1,.086,.081],[.622,.262,-.1,.085,.082]]),16,.84),e(uu,"z",h([[.27,.146,-.055,.102,.108],[.323,.162,-.072,.097,.101]]),16,.84);let u=l.slice(2).map(([f,d,g,x,m])=>[c*(d+x*.5),g+m*.901,f]);i||s(br,u,.008),s(xn,u.map(([f,d,g])=>[f+c*.009,d-.004,g]),.004),e(Oe,"z",h([[.738,.299,-.101,.075,.073],[.776,.311,-.104,.074,.07],[.819,.325,-.102,.066,.067],[.848,.337,-.094,.067,.079],[.875,.343,-.086,.067,.084],[.904,.35,-.089,.063,.08],[.956,.362,-.113,.058,.066],[1.019,.37,-.132,.057,.049],[1.057,.376,-.138,.047,.035],[1.074,.378,-.135,.007,.009]]),16,.76),e(Wp,"z",h([[.777,.311,-.09,.067,.068],[.842,.337,-.04,.066,.046],[.893,.347,-.047,.068,.046],[.937,.36,-.073,.068,.039],[.977,.369,-.084,.065,.035],[1.042,.372,-.109,.06,.033],[1.062,.376,-.122,.049,.028],[1.073,.378,-.133,.011,.01]]),14,.72);for(let f=i?1:0;f<6;f+=i?3:1){let d=.855+f*.034,g=.003-f*.014,x=.34+f*.008;s(f===1||f===4?bs:gn,[[c*(x-.04),g-.008,d],[c*x,g,d+.017],[c*(x+.04),g-.008,d]],.009)}s(xn,[[c*.374,-.089,.805],[c*.4,-.051,.86],[c*.416,-.073,.918],[c*.423,-.113,1.028],[c*.403,-.127,1.062]],.009),s(bs,[[c*.377,-.093,.815],[c*.401,-.076,.866],[c*.414,-.099,.918],[c*.414,-.134,1.022]],.014),i||s(Ne,[[c*.274,-.081,.817],[c*.287,-.059,.857],[c*.301,-.089,.948],[c*.32,-.101,1.056]],.011),n(Ne,c*.389,-.099,.862,.025,.034,.038,8,5),n(Jc,c*.411,-.101,.865,.006,.014,.018,8,5),i||s(gn,[[c*.285,-.033,.807],[c*.33,-.025,.797],[c*.388,-.042,.811]],.007),s(xn,[[c*.272,-.029,.797],[c*.339,-.015,.789],[c*.386,-.041,.803]],.005)}let o=(c,l,h)=>{let u=.118+.858*l-.027*l*_r(2*c-1),f=(c*2-1)*a(l),d=je(Ma*6*c),g=Mr(si(1e-4,je(Ma*l)),.55),x=-.033-.108*l+.028*je(Ti*l)+h*(.012+.064*g*(.79+.21*_r(d)));return[f,x,u,c,l,(.9+.1*_r(d))*(.55+.45*Gp(l*3))]};for(let c of[1,-1])t(i?12:24,i?8:10,s2,(l,h)=>o(l,h,c));t(24,1,Ne,(c,l)=>o(c,1,l*2-1)),s(br,Array.from({length:25},(c,l)=>o(l/24,1,.77)),.013,5),s(xn,Array.from({length:25},(c,l)=>o(l/24,.975,1)),.005,5);for(let c of[0,1])t(1,11,br,(l,h)=>o(c,h,l*2-1))}function qp(i=!1){let t=f2(i);d2(t),p2(t);for(let e of[-1,1])m2(t,e);return g2(t),t.bake()}var $c=`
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
`,Yp=`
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
`;var x2=[16135181,2210161,1537751,15481038,10815314,8494275],Kc=i=>new Qt(i).convertLinearToSRGB(),v2=[{users:0},{users:0}],jc=class{constructor(t=0,e=!1){en[t]||(t=0),this.group=new On;let n=en[t];this.uniforms={dye:{value:Kc(n.color)},band:{value:Kc(n.accent)},shadow:{value:Kc(x2[t])},sky:{value:Kc(9554687)},sun:{value:new V(-.58,.68,-.38).normalize()},livery:{value:t},pose:{value:new ie},flutter:{value:new ie}},this.material=new ge({name:"Pilot \xB7 Ripstop",side:an,defines:e?{PILOT_LEAN:1}:{},uniforms:this.uniforms,vertexShader:$c,fragmentShader:Yp,toneMapped:!1});let s=this.detail=v2[e?1:0];s.users||(s.geometry=qp(e)),s.users++,this.mesh=new de(s.geometry,this.material),this.mesh.name="Wing \xB7 "+n.name,this.group.add(this.mesh)}light(t,e){this.uniforms.sun.value.fromArray(t).normalize(),this.uniforms.sky.value.setHex(e).convertLinearToSRGB()}update(t,e,n=!0){let s=n?e:0,r=Math.min(1,Math.max(-1,(t.bank||0)*1.3)),a=t.tuck||0,o=t.flare||0,c=Math.min(1,(t.v||0)/88),l=n?(1+c)*.006:0;this.uniforms.pose.value.set(r,a,o,0),this.uniforms.flutter.value.set(Ds(l,-1,s),Ds(l,1,s),l*Math.sin(s*10.3),.016*Math.sin(s*3.83))}dispose(){this.mesh&&(this.group.remove(this.mesh),this.material.dispose(),this.mesh=null,--this.detail.users===0&&(this.detail.geometry.dispose(),this.detail.geometry=null))}};function Zp(i){let t=i.clone(),{position:e,cut:n}=t.attributes,s=new Uint8Array(n.count),r=0,a=0;for(let g=0;g<s.length;g++){let x=n.getY(g),m=x===1?Math.sign(e.getX(g)):x===2?2:0;m!==r&&(a=0),x===1&&n.getX(g)===12&&(a=1),x===2&&n.getX(g)===13&&(a=2),s[g]=a,r=m}t.setAttribute("panel",new Te(s,1));let o=t.index.array,c=[1,2,0,3],l=[0,0,0,0];for(let g of o)l[n.getY(g)]++;let h=l[1],u=o.length-l[3],f=0;for(let g of c){let x=f;f+=l[g],l[g]=x}let d=new o.constructor(o.length);for(let g of o)d[l[n.getY(g)]++]=g;return o.set(d),t.boundingSphere=new En(new V,1.38),{geometry:t,arms:h,suit:u,full:o.length}}var y2=`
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
`,_2=`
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
`,Jp=$c.replace("void main(){",y2+"void main(){").replace("vec4 world=modelMatrix*vec4(p,1.);",_2);function M2(i){let t=[],e=[],n=[],s=(h,u,f,d,g=0,x=0,m=0)=>{t.push(h,u,f),e.push(d,g,x,m)},r=(h,u,f)=>{let d=t.length/3;for(let g=0;g<=u;g++)for(let x=0;x<=h;x++)if(f(x/h,g/u,x,g),x<h&&g<u){let m=d+g*(h+1)+x,p=m+h+1;n.push(m,p,m+1,m+1,p,p+1)}},a=i?28:42,o=i?8:13;for(let h of[1,-1])r(a,o,(u,f)=>s(u*2-1,f*f,h,1));for(let h=0;h<=7;h++){let u=2*h/7-1;r(o,1,(f,d)=>s(u,f*f,d*2-1,2))}r(a,1,(h,u)=>s(h*2-1,.047,u*2-1,3)),r(a,1,(h,u)=>s(h*2-1,1,u*2-1,1));for(let h of[-1,1]){for(let u of[-1,1])r(1,3,(f,d)=>s(h,0,0,4,d,f*2-1,u));for(let u of[-1,1])for(let f=0;f<4;f++){let d=(1+2*f)*h/7;for(let g of u<0?[.11,.29]:[.55,.75])r(1,i?2:3,(x,m)=>s(d,g,-1,5,m,x*2-1,u))}for(let u=0;u<4;u++)r(1,3,(f,d)=>s((1+2*u)*h/7,.99,-1,6,d,f*2-1,h));r(1,3,(u,f)=>s(h,0,0,7,f,u*2-1,h))}let c=n.length;r(i?16:24,i?4:6,(h,u)=>s(h,u,0,8));for(let h=0;h<4;h++)r(1,2,(u,f)=>s(.25*h,1,0,9,f,u*2-1));r(1,5,(h,u)=>s(0,0,1,10,u,h*2-1));let l=new Ee;return l.setAttribute("position",new ae(t,3)),l.setAttribute("sail",new ae(e,4)),l.setIndex(n),l.userData.loadedCount=c,l.boundingSphere=new En(new V(0,3,2.5),7.2),l}var b2=`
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
`,w2=`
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
`;function $p(){return[new V,new V]}var Qc=class{constructor(t,e){let{dye:n,band:s,shadow:r,sun:a,sky:o}=t;this.frame={},this.q=new Bn,this.angles=new Cn,this.u={dye:n,band:s,shadow:r,sun:a,sky:o,size:{value:new ie},state:{value:new ie},roll:{value:new ie},centre:{value:new V},mount:{value:$p()},hand:{value:$p()}};let c=new ge({uniforms:this.u,vertexShader:b2,fragmentShader:w2,side:an,toneMapped:!1});this.group=new de(M2(e),c),this.group.name="Ram-air \xB7 7-cell",this.group.visible=!1}update(t,e,n){let s=this.frame,r=this.u;if(this.group.visible=e.open>0||t.phase==="opening"&&e.age>.087,!this.group.visible)return;kr(t,s),r.centre.value.set(s.x,s.y,s.z),r.size.value.set(s.half,s.chord,s.arc,s.air),r.state.value.set(s.line,s.fold,t.flare||0,t.bank||0);let a=Math.min(1,s.line*3)*Math.max(0,1-s.air*1.6)*(1-s.fold);r.roll.value.set(s.sin,s.cos,a,n);let o=this.group.geometry;o.setDrawRange(0,a>.005?o.index.count:o.userData.loadedCount),this.q.setFromEuler(this.angles.set(e.pitch,0,-e.bank,"YXZ"));for(let c=0;c<2;c++){let l=c*2-1,h=r.mount.value[c],u=r.hand.value[c];h.set(l*.16,.081,-.526).applyQuaternion(this.q),h.y+=e.y-t.y;let f=.5*(t.flare||0)+Math.min(1,Math.max(0,l*e.turn*1.3))*.6,d=.22+f*.96,g=-1.91+f*.23,x=.11+.42*f,m=.33*Math.cos(.5),p=.397*Math.cos(x),_=.225+m*Math.cos(d)+p*Math.cos(g),y=.044-.33*Math.sin(.5)-.397*Math.sin(x),v=-.455+m*Math.sin(d)+p*Math.sin(g);u.set(l*_,y,v).applyQuaternion(this.q),u.y+=e.y-t.y,u.lerp(h,1-e.grip);let w=s.fold*s.fold;h.y+=w*(-.957-h.y),h.z+=w*(.73-h.z),u.lerp(h,w)}}dispose(){this.group.geometry.dispose(),this.group.material.dispose()}};var du=Math.PI/2;function Yi(i,t,e){let n=i.phase,s=n==="exit",r=n==="landed",a=n==="crashed",o=i.phaseTime??i.time??0,c=n==="ready"?0:s?B(o/.85):1,l=r||n==="canopy"?1:nt(i.opening||0),h=B((l-.035)/.82),u=r?B((o-.14)/.94):0,f=r?Math.sin(Math.PI*nt(o/.55)):0,d=1-c,g=i.bank||0,x=h*B(((i.clearance??100)-1.2)*.51)*(1-u),m=g*(1-h*.58)*(1-u),p=a?B(o/.36):0,_=.12+.085*(i.flare||0),y=Ct(du,i.pitch||0,c)*(1-h)+du*h+_*x;e.up=Ct(Math.max(d,h),1,u)*(1-p),e.pitch=Ct(Ct(y,du,u),-.055,p),e.bank=Ct(m,Math.sign(g||1)*.23,p),e.yaw=i.yaw||0,e.grip=h*(1-u),e.turn=g,e.age=o,e.open=l,e.seat=x,e.lift=s?Math.sin(Math.PI*nt(o/.7)):0,e.sink=f*.115,e.lean=(.17+.024*Math.sin(2.2*t))*d+.19*e.lift+.05*u+f*.22,e.shake=.009*Math.sin(t*2.57)*d,e.y=i.y-e.sink,a&&i.impact?.kind==="ground"&&(e.y-=p*nt((i.clearance||0)-.28)),e.crash=p,e.pressure=nt(((i.v||0)-45)/22),e.extract=n==="opening"?B(o/.126)*(1-B((o-.126)/.264)):0;let v=i.flare||0,w=nt(Math.max((i.tuck||0)+v,.74*Math.abs(g))),S=Ct(e.pressure*.48,1,w*(2-w))*(1-h);return e.sweep=Math.max(v,S,.73*e.lift)*(1-e.extract),e}function ws(i,t,e){Pi(t.yaw,t.pitch,t.bank,t);let n=t.up,s=.023*t.turn*(1-n),r=Ct(.204,-.17-t.lean*.65,n),a=Ct(.793,.722,n);return e.x=i.x+t.rx*s+t.ux*r+t.fx*a,e.y=t.y+t.ry*s+t.uy*r+t.fy*a,e.z=i.z+t.rz*s+t.uz*r+t.fz*a,e}var wr=class{constructor(t=0,e=!1){this.group=new On,this.group.name="BASE pilot",this.pilot=new jc(t,e),this.group.add(this.pilot.group),this.eye=new V,this.pose={},this.ranges=Zp(this.pilot.mesh.geometry),this.pilot.mesh.geometry=this.ranges.geometry,this.pilot.material.vertexShader=Jp;let n=this.pilot.uniforms;n.stance={value:new ie},n.stepCycle={value:new ie},n.helmet={value:new ie},n.reach={value:new jt},this.canopy=new Qc(n,e),this.group.add(this.canopy.group)}light(t,e){this.pilot.light(t,e)}eyeAt(t,e=t.time||0,n=new V){let s=Yi(t,e,this.pose);return ws(t,s,n)}update(t,e=!1,n=t.time||0,s=!0,r=1.6){let a=s?n:0,o=Yi(t,a,this.pose),c=this.pilot,l=c.group;this.group.position.set(t.x,t.y,t.z),this.group.rotation.y=-o.yaw,l.position.set(0,o.y-t.y,0),l.rotation.set(o.pitch,0,-o.bank,"YXZ"),ws(t,o,this.eye),c.update(t,a,s);let h=c.uniforms;h.stance.value.set(o.up,o.grip,o.seat,o.lean),h.stepCycle.value.set(o.lift,o.sink,o.crash,o.shake);let{geometry:u,arms:f,suit:d,full:g}=this.ranges;return u.setDrawRange(0,e?o.up===0?f:d:g),h.helmet.value.set(e?1:0,o.pressure,r,a),h.reach.value.set(e?o.sweep:0,o.extract),this.canopy.update(t,o,a),this.eye}dispose(){this.pilot&&(this.ranges.geometry.dispose(),this.ranges=null,this.pilot.dispose(),this.canopy.dispose(),this.group.clear(),this.pilot=null)}};function S2(){let i=new yi,t=new _i(new Float32Array(5*Ii),5).setUsage(Si);i.setAttribute("position",new ae([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3)),i.setIndex([0,1,2,2,1,3]),i.setAttribute("puff",new Xe(t,4,0)),i.setAttribute("strength",new Xe(t,1,4)),i.instanceCount=Ii;let e=new ge({name:"Smoke marker",vertexShader:`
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
      }`,transparent:!0,depthWrite:!1,toneMapped:!1}),n=new de(i,e);return n.frustumCulled=!1,n.renderOrder=120,n}function Kp(i,t){i.uniforms.followAmount=t,i.fragmentShader=`uniform float followAmount;
`+i.fragmentShader.replace(/void\s+main\s*\(\s*\)\s*\{/,"void main(){ if(followAmount<.999 && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))>followAmount) discard;")}var tl=class{constructor(t,e){this.p={},this.course=e.world.guide;let n=this.model=new wr(1,!0);n.light(e.info.sun,e.info.haze),this.opacity={value:1},Kp(n.pilot.material,this.opacity),Kp(n.canopy.group.material,this.opacity),this.smoke=S2(),this.points=Oa(),t.add(n.group,this.smoke)}draw(t,e,n){let{model:s,smoke:r}=this,a=this.track||this.course,o=ka(a,t,e.guide,this.p);if(s.group.visible=!!o,r.visible=!1,!o||(this.opacity.value=o.opacity,s.update(o,!1,n,e.motion),!Na(a,o,this.points)))return;let c=r.geometry.attributes.puff.data;for(let l=0;l<Ii;l++){let h=this.points[l],u=l*5;c.array[u]=h.x,c.array[u+1]=h.y,c.array[u+2]=h.z,c.array[u+3]=h.size,c.array[u+4]=h.alpha}r.visible=!0,c.needsUpdate=!0}dispose(){this.model.dispose(),this.smoke.material.dispose(),this.points=null}};function jp(i){let t=i.sun.value,e=new V(t.z,0,-t.x).normalize(),n=new V().crossVectors(e,t),s=new V,r={},a={},o=Array.from({length:9},()=>new jt);i.sunX={value:e},i.sunY={value:n},i.outline={value:o};function c(l,h,u,f){s.set(h,u,f),o[l].set(s.dot(e),s.dot(n))}return(l,h,u)=>{Us(l,r);let f=h.y-l.y;function d(x,m,p,_){c(x,h.rx*m+h.ux*p+h.fx*_,f+h.ry*m+h.uy*p+h.fy*_,h.rz*m+h.uz*p+h.fz*_)}d(0,0,.071-.21*h.up,.757),d(1,0,.02-.13*h.seat,-.83);for(let x=-1;x<=1;x+=2){let m=r.cx+x*r.hx,p=r.cy+x*r.hy,_=-(r.cz+x*r.hz),y=h.up;d(x<0?2:3,m*(1-.668*y),p*(1-y)-.22*y,_*(1-y)+y*(h.grip*1.01-.21))}if(i.pilot.value.set(l.x,l.y,l.z,h.open),h.open<=0)return;for(let x=0;x<3;x++)io(l,x-1,a),c(4+x,a.x-l.x,a.y-l.y,a.z-l.z);let g=u.chord*.5;c(7,-Math.sin(l.yaw)*g,g*.109,Math.cos(l.yaw)*g),o[8].set(u.air,u.fold)}}var el=`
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
`;var T2=[[-55,1978,24,26,1291,11,1],[24,2056,18,27,1345,9,2],[-56,2146,20,24,1329,8,2],[-41,2234,22,23,1181,10,1],[14,2250,10,23,1336,11,2],[-55,2330,16,26,1232,9,1],[42,2440,17,24,1192,10,1],[-57,2472,15,23,1213,9,2],[36,2538,23,24,1138,11,1],[-13,2638,31,25,1012,8,1]];function Qp(i,t,e,n,s){let r=un(92912),a=[],o=t.length;function c(h,u,f,d,g,x,m=0){let p=-u,_=i.ground(h,p);for(let v=-1;v<2;v+=2)for(let w=-1;w<2;w+=2)_=Math.min(_,i.ground(h+v*f,p+w*d));_-=3;let y=g-_;if(!(y<10||_<i.water-2)){if(a.push({x:h,n:u,w:f,d}),n(s,h,_,p,f,y,d,x),m){let v=2.8+5*r();n(s,h,g-.15,p,f*.48,v,d*.56,1),m>1&&(n(s,h,g+v-.16,p,f*.32,2.8,d*.33,x),n(s,h+(h>0?f:-f),_,p,f*.23,y*.68,d*.86,x===11?8:11))}e.push([h-f-5,p-d-6,h+f+5,p-d-6,9],[h-f-5,p+d+6,h-f-5,p-d-6,9])}}for(let h of T2)c(...h);for(let h=-5;h<=5;h++){let u=61*h-14;for(let f=0;f<12;f++){let d=1982+f*68;if(Math.abs(h)<=1||r()<.19)continue;let g=i.ground(u,-d)+30+r()**1.5*(281-12*f);c(u,d,17+r()*7,18+r()*7,g,8+Math.floor(r()*4),r()<.47?1:0)}}for(let h=0;h<12;h++){let u=1951+h*68;e.push([-366,-u,352,-u,11.6])}for(let h=-5;h<5;h++){let u=61*h+16.5;e.push([u,-1951,u,-2699,10])}let l=0;for(let h=0;h<t.length;h++){let u=t[h];h<o&&u.y<i.lz.y+80&&u.z<-1925&&u.z>-2770&&Math.abs(u.x)<365&&a.some(f=>Math.abs(f.x-u.x)<f.w+u.w+2&&Math.abs(f.n+u.z)<f.d+u.d+2)||(t[l++]=u)}t.length=l}var A2=[["peak",12048626,1461900,[-.86,.75,-.31],12103590,16773594,2150,2630],["wing-canyon",15510915,4274539,[-.83,.36,-.52],13528651,16763529,1300,4900],["wing-fjord",11918054,2253728,[.74,.63,-.58],9013650,16773844,1e3,1390],["newyork",16169902,7821223,[.63,.34,-.69],11506309,16759941,1830,2690],["himalaya",12049395,1071006,[-.86,.79,.18],11838617,16773339,2150,2090],["sydney",12969194,2258356,[-.73,.86,-.24],13473645,16773069,1310,2600],["wing-maple",15382943,3230329,[.78,.42,-.31],9602419,16761221,2030,2590],["night",3431310,597058,[.49,.54,-.84],8166081,8043263,1040,1390]],Pn=A2.map(([i,t,e,n,s,r,a,o],c)=>({id:c,sky:i+".webp",preview:"wing-site-"+c+".webp",haze:t,zenith:e,sun:n.map(l=>l/Math.hypot(...n)),stone:s,sunlight:r,trees:a,snow:o})),t0=["wing-slipstream.mp3","wing-redshift.mp3","wing-polarlight.mp3"],nl=["strata.webp","debris.webp","pasture.webp","wing-terrain-granite.webp","wing-terrain-forest.webp","wing-terrain-town.webp"],e0=i=>"relief-"+i+".bin",E2=typeof Lt>"u"?{}:Lt,Hn=i=>globalThis.packed?.[i]||"assets/"+(E2[i]||i);var Re=0,Ie=1,Zi=2,C2=["tree","building","rock"],R2=48;function il(i,t){return i+t*4096}var Ln=i=>Math.floor(i/R2),mu=class{constructor(t){this.sites=t,this.grid=new Map;let e=this.grid;for(let n=0;n<t.length;n++){let s=t[n],r=Ln(s.x-s.w),a=Ln(s.x+s.w),o=Ln(s.z-s.d),c=Ln(s.z+s.d);for(let l=o;l<=c;l++)for(let h=r;h<=a;h++){let u=il(h,l),f=e.get(u);f||(f=[],f.top=-1e6,f.bottom=1e6,e.set(u,f)),f.push(s),f.top=Math.max(f.top,s.y+s.h),f.bottom=Math.min(f.bottom,s.y)}}}nearTower(t){let e=Math.sqrt(t.best),n=Ln(t.x+e),s=Ln(-t.n+e);for(let r=Ln(-t.n-e);r<=s;r++)for(let a=Ln(t.x-e);a<=n;a++){let o=this.grid.get(il(a,r));if(!(!o||t.y-e>o.top||t.y+e<o.bottom))for(let c of o){if(c.type!==Ie||c.roof)continue;let l=t.x-c.x,h=t.n+c.z,u=Math.max(Math.abs(l)-c.w,0),f=Math.max(t.y-c.y-c.h,c.y-t.y,0),d=Math.max(Math.abs(h)-c.d,0),g=u*u+f*f+d*d;g<t.best&&(t.best=g,t.east=l>0?-u:u,t.north=h>0?-d:d)}}}sweep(t,e,n,s,r,a,o,c){let l=Ln(Math.min(t,s)-o),h=Ln(Math.max(t,s)+o),u=Ln(Math.min(n,a)-o),f=Ln(Math.max(n,a)+o),d=Math.min(e,r)-o,g=Math.max(e,r)+o;c.t=2;for(let x=u;x<=f;x++)for(let m=l;m<=h;m++){let p=this.grid.get(il(m,x));if(!(!p||d>p.top||g<p.bottom))for(let _=0;_<p.length;_++){let y=p[_];if(!(d>y.y+y.h||g<y.y||Math.min(t,s)-o>y.x+y.w||Math.max(t,s)+o<y.x-y.w||Math.min(n,a)-o>y.z+y.d||Math.max(n,a)+o<y.z-y.d))if(y.type===Ie)I2(y,t,e,n,s-t,r-e,a-n,o,c);else if(y.type===Re){pu(y,t,e,n,s-t,r-e,a-n,y.w*.095+o,y.h*.47+o,y.d*.095+o,.355,c);let v=y.tile<4;pu(y,t,e,n,s-t,r-e,a-n,y.w*(v?.72:.85)+o,y.h*(v?.44:.378)+o,y.d*(v?.72:.85)+o,v?.528:.58,c)}else pu(y,t,e,n,s-t,r-e,a-n,y.w+o,y.h*.5+o,y.d+o,.5,c)}}return c.t<=1}};function pu(i,t,e,n,s,r,a,o,c,l,h,u){let f=(t-i.x)/o,d=(e-i.y-h*i.h)/c,g=(n-i.z)/l,x=s/o,m=r/c,p=a/l,_=f*f+d*d+g*g-1,y=x*f+m*d+p*g,v=x*x+m*m+p*p,w=y*y-v*_;if(_>0&&(y>=0||v<1e-14||w<0))return;let S=_<=0?0:(-y-Math.sqrt(w))/v;if(S>1||S<0||S>=u.t)return;let A=(f+S*x)/o,R=(d+S*m)/c,b=(g+S*p)/l,M=Math.sqrt(A*A+R*R+b*b)||1;u.t=S,u.kind=C2[i.type],u.nx=A/M,u.ny=R/M,u.nz=b/M}function I2(i,t,e,n,s,r,a,o,c){let l=0,h=1,u=0,f=1,d=0,g=i.roof/i.w;for(let m=0;m<(g?8:6);m++){let p=m<2?m===0?1:-1:m>=6?m===6?g:-g:0,_=m>=6||m===2?1:m===3?-1:0,y=m===4?1:m===5?-1:0,v=(m<2?i.w:m===2?i.h:m===3?0:m<6?i.d:i.h)+o*Math.sqrt(p*p+_*_+y*y),w=(t-i.x)*p+(e-i.y)*_+(n-i.z)*y-v,S=s*p+r*_+a*y;if(Math.abs(S)<1e-10){if(w>0)return;continue}let A=-w/S;if(S>0?h=Math.min(h,A):A>l&&(l=A,u=p,f=_,d=y),l>h)return}if(l>=c.t)return;let x=Math.sqrt(u*u+f*f+d*d);c.t=l,c.kind="building",c.nx=u/x,c.ny=f/x,c.nz=d/x}function gu(i,t){let e=new mu(t),n=i.spanHulls=Nf(i);i.spans=Un(i),i.sweep=(s,r,a,o,c,l,h,u)=>(e.sweep(s,r,a,o,c,l,h,u),Ka(n,s,r,a,o,c,l,h,u),u.t<=1),i.contacts=e}function xu(i,t){let e=i.theme,n=Pn[e],s=un(779+e*34057),r=[],a=[],o=i.lz,c=i.relief,l=(b,M)=>{let C=c.tile(b,-M);return .535+.465*(t[C.offset+Math.round((b-C.x)/C.step)+Wt*Math.round((-M-C.z)/C.step)]>>3)/31},h=(b,M,C,L,D,U,F,z,W=0)=>r.push({type:b,x:M,y:C,z:L,w:D,h:U,d:F,tile:z,roof:W,light:l(M,L)*(.84+.25*s())}),u=e===1,f=e===7,d=e===4,g=e===3,x=e===5,m=f||d,p=new Set,_=(b,M)=>il(Math.floor(b/8),Math.floor(M/8)),y=(b,M)=>{let C=Math.abs(b-o.x);return Math.abs(M-o.z)<195&&C<175||M>-2150&&M<0&&Math.abs(b)<34};function v(b,M,C=!1){if(y(b,M))return!1;let L=i.ground(b,M);if(L<i.water+1.7||L>o.y+(C?121:245))return!1;let D=C?8.8+s()*6:3+s()*3.25,U=C?8.7+s()*5.6:3+s()*4.65,F=L,z=L;for(let X=-1;X<=1;X+=2)for(let it=-1;it<=1;it+=2){let vt=i.ground(b+X*D,M+it*U);F=Math.min(vt,F),z=Math.max(vt,z)}if(z-F>(C?10.5:4.95)||F<i.water+1)return!1;for(let X=-D-2;X<D+9;X+=6)for(let it=-U-2;it<U+9;it+=6)if(p.has(_(b+X,M+it)))return!1;let W=C?0:1.8+s()*2.85,N=C?14+Math.pow(s(),2.8)*Math.max(28,259-Math.abs(M-o.z+500)*.118):(s()<.72?4:7.35)+W+s()*1.55;for(let X=-D;X<D+5;X+=7.5)for(let it=-U;it<U+5;it+=7.5)p.add(_(b+X,M+it));return h(Ie,b,F-.6,M,D,z-F+N+.6,U,C?Math.floor(s()*4)+8:[0,3,4,5,7,12][Math.floor(s()*6)],W),!0}let w=f?3:u?9:g?17:m?9:32;for(let b=0;b<w;b++){let M=o.x+(b%2?-1:1)*(232+s()*1020),C=o.z+621-s()*1640;b<2&&(M=o.x+(b%2?-247:272),C=o.z-110);let L=s()*Math.PI,D=Math.cos(L),U=Math.sin(L),F=7+Math.floor(s()*11),z=null;for(let W=-F;W<=F;W++){let N=M+D*W*16+U*9*Math.cos(W*.41),X=C+U*W*16-D*9*Math.cos(W*.41),it=i.ground(N,X);if(it<i.water+1||it>o.y+165){z=null;continue}if(!y(N,X)){z&&!y(z.x,z.z)&&a.push([z.x,z.z,N,X,5.3]),z={x:N,z:X};for(let vt=-1;vt<=1;vt+=2){if(s()<.38)continue;let St=vt*(11+18*s());v(N-U*St,X+D*St)}}}}if(g)for(let b=-33;b<34;b++)for(let M=-31;M<=18;M++){if(s()<.36)continue;let C=b*44-18,L=o.z+M*46;L>o.z-181&&Math.abs(C)<355||v(C,L,!0)&&a.push([C-21,L+21,C+22,L+21,8],[C-21,L+21,C-21,L-26,8])}for(let b=0;b<1290;b++){let M=b<440,C=(s()-.5)*(M?135:660),L=M?10-s()*247:-100-s()*1800;if(Math.abs(C)<3.9&&L>-37)continue;let D=i.ground(C,L);if(D<i.water+7)continue;let U=(M?.32:.87)+s()**2*(M?2.8:6.2);Math.max(Math.abs(i.ground(C+U,L)-D),Math.abs(i.ground(C,L-U)-D))>U*1.8||Math.abs(C)<3.2||h(Zi,C,D-.65*U,L,U,1.4*U+U*s(),U*(.65+s()*.57),Math.floor(s()*32))}let S=f?0:u?160:m?440:g?575:1520;for(let b=0;b<S;b++){let M=(s()-.5)*2430,C=60-s()*6070,L=b%3===0;L&&(M=(s()-.5)*756,C=-345-s()*1875);let D=18+s()*100;for(let U=0;U<(L?35:45);U++){let F=M+D*(s()+s()-1),z=C+D*(s()+s()-1);if(y(F,z)||p.has(_(F,z)))continue;let W=i.ground(F,z);if(W<i.water+1.2||W>n.trees+72*s())continue;let N=i.ground(F+4,z),X=i.ground(F,z+4);if(Math.abs(W-N)+Math.abs(W-X)>5.15)continue;let it=d?2:e===6?s()<.12?0:3+Math.floor(s()*4):x?6+(s()>.81?1:0):u?6:s()<.56?0:s()<.79?1:7,vt=(u?2:5)+(u?4:16)*(.07+s()**1.38)*(.62+.48*nt((n.trees-W)/140)),St=vt*(it>=4?.43:.268);h(Re,F,W-vt*.11,z,St,vt,St,it)}}let A=r.length;for(let b=0;b<A;b++){let M=r[b];if(M.type!==Re||Math.abs(M.x)<34||Math.abs(M.x)>=68||M.z>-1360||M.z<=-2147)continue;let C=M.x-Math.sign(M.x)*34,L=M.z+2.7;if(p.has(_(C,L))||L<o.z+600)continue;let D=i.ground(C,L);if(D<i.water+1.2||D>Math.min(o.y+145,n.trees)||Math.abs(i.ground(C+4,L)-D)+Math.abs(i.ground(C,L+4)-D)>5.15)continue;let U=.63+s()*.49;h(Re,C,D-M.h*U*.11,L,M.w*U,M.h*U,M.d*U,M.tile)}g&&Qp(i,r,a,h,Ie);let R=Un(i);return{features:r.filter(b=>{for(let M of R)if(Math.abs(b.z-M.z)<M.depth*.5+b.d+4&&Math.abs(b.x-M.x)<M.half+b.w+5)return!1;return!0}),paths:a}}var vn=2048,Ei=3072,Sr=-2048,Ss=256;function vu(i,t,e,n){let s=new Uint8Array(vn*Ei*4),r=un(1997+i.theme),a=i.lz;if(![1,4,7].includes(i.theme)){let d=Math.round((Ss-a.z)/2),g=(r()-.5)*1.12;for(let x=0;x<21;x++){let m=d-265+x*53,p=360;for(;p<1720;){let _=22+(80*r()|0),y=55+(200*r()|0);if(r()>.23)for(let v=m;v<m+51;v++){let w=p+Math.round(g*(v-d));for(let S=w;S<w+_-2;S++)S>0&&S<vn&&v>0&&v<Ei&&(s[(v*vn+S)*4+2]=y-((S&3)===1?19:0))}p+=_}}}function c(d,g,x,m,p){let _=(d-Sr)*.5,y=(Ss-g)*.5,v=Math.max(0,Math.ceil(_-x)),w=Math.min(vn-1,_+x|0),S=Math.max(0,Math.ceil(y-x)),A=Math.min(Ei-1,y+x|0),R=1/(x*x);for(let b=S;b<=A;b++){let M=(b-y)*(b-y);for(let C=v;C<=w;C++){let L=(b*vn+C)*4+m,D=1-((C-_)*(C-_)+M)*R;D>0&&(s[L]=Math.max(s[L],Math.min(1,2.5*D)*p))}}}function l(d,g,x,m,p){let _=Math.ceil(Math.hypot(x-d,m-g)/1.42);for(let y=0;y<_;y++){let v=y/_;c(d+v*(x-d),g+v*(m-g),p*.34,1,236)}}for(let d of e)l(...d);for(let d=-1;d<=1;d+=2){let g,x;for(let m=a.z+990;m>a.z-2560;m-=10){let p=a.x+d*(283+97*Math.cos(.0048*m+d)+43*Math.sin(m*.007)+18*Math.sin(m*.012+d)),_=i.ground(p,m);if(_<i.water+2||_>a.y+115){g=null;continue}g!=null&&l(g,x,p,m,d===1?7.1:5.6),g=p,x=m}}let[h,u,f]=n.sun;for(let d of t){let g=d.type===Re,x=d.type===Ie,m=d.h/u,p=Math.max(1,g?d.w*.58:x?Math.max(d.w,d.d)*.65:d.w*.51),_=g?5:x?Math.max(4,Math.ceil(m/p*.7)):3;for(let y=0;y<_;y++){let v=y/_,w=p*(g&&d.tile<4?1.17-.63*v:1);c(d.x-h*v*m,d.z-f*v*m,w,0,x?219:183)}g&&c(d.x,d.z,1.3+p*2.19,3,137),x&&c(d.x,d.z,p+.6,1,156)}return s}var As=0,ba=1,xe=2,Ji=3,wa=4,Ts=5,yu=6,n0=7,_u=8,sl=9,Mu=10,P2={1:[11297355,9387308],4:[14280940,7901616],5:[14195050,9853250],7:[10932709,5273765]};function L2(i,t){let{world:e,info:n}=i,{half:s,radius:r,pier:a,rise:o,top:c,count:l}=t,h=t.depth/2,u=r*2+a,f=un(521+e.theme*97+t.id*3),d=t.style==="rock",g=t.style==="steel",[x,m]=P2[e.theme]||[n.stone,n.stone],p=g?2569802:13078631,_=g?16732964:16770747,y=g?1.78:2.2,v=c-(g?1.56:1.3),[w,S,A]=n.sun,R=n.sunlight,b=e.theme===7,M=[],C=[],L=-o;function D(q,Q,st,dt,xt,I,at=1,tt=at){let lt=Q[0]-q[0],K=Q[1]-q[1],_t=Q[2]-q[2],ht=dt[0]-q[0],At=dt[1]-q[1],Zt=dt[2]-q[2],te=K*Zt-_t*At,P=_t*ht-lt*Zt,T=lt*At-K*ht,G=Math.hypot(te,P,T);if(G<1e-6)return;let j=M.length/9,ot=(b?.51:.75)+.14*P/G,Z=Math.max(0,(te*w+P*S+T*A)/G)*(b?.48:.6),Tt=Math.abs(P)>Math.abs(T)&&Math.abs(P)>Math.abs(te)?1:Math.abs(te)>Math.abs(T)?0:2,ut=(xt>>16)*(I===Ts?1:ot*(b?.65:.95)+Z*(R>>16)/255),It=(xt>>8&255)*(I===Ts?1:ot*(b?.88:1)+Z*(R>>8&255)/255),Dt=(xt&255)*(I===Ts?1:ot*1.12+Z*(R&255)/255),ft=I===yu||I===_u||I===n0;function Mt(Ot,Ut,bt,qt){let k=Ot[0],pt=Ot[1],yt=Ot[2];M.push(t.x+k,t.y+pt,t.z+yt,ft?bt:Tt===0?yt:k,ft?qt:Tt===1?yt:pt,Math.min(255,ut*Ut),Math.min(255,It*Ut),Math.min(255,Dt*Ut),I)}Mt(q,at,0,0),Mt(Q,at,1,0),Mt(st,tt,1,1),Mt(dt,tt,0,1),C.push(j,j+1,j+2,j,j+2,j+3)}function U(q,Q,st,dt,xt,I,at,tt,lt){D([q,st,xt],[Q,st,xt],[Q,st,dt],[q,st,dt],I,at,tt,lt)}function F(q,Q,st,dt,xt,I,at,tt,lt=-h,K=h){D([q,Q,dt>0?K:lt],[q,Q,dt>0?lt:K],[q,st,dt>0?lt:K],[q,st,dt>0?K:lt],xt,I,at,tt)}function z(q,Q,st,dt){let xt=Math.floor((q+s)*.5)+1,I=K=>{let _t=Math.floor((K+s)*.5)*2-s,ht=Jn(t,_t)-t.y;return ht+(Jn(t,_t+2)-t.y-ht)*(K-_t)*.5},at=q,tt=st,lt=I(q);for(;at<Q;){let K=Math.min(Q,xt++*2-s),_t=st+(dt-st)*(K-q)/(Q-q),ht=I(K);if(K-at>1e-6){D([at,lt,h],[K,ht,h],[K,ht,-h],[at,lt,-h],x,As);let At=.65+nt((tt+o)/o)*.29;N([at,tt],[K,_t],[K,ht],[at,lt],x,As,At,1.08)}at=K,tt=_t,lt=ht}}function W(q,Q,st,dt){let xt=-o-5;for(let lt=0,K=Math.ceil((Q-q)/3);lt<=K;lt++)for(let _t=0;_t<=4;_t++)xt=Math.min(xt,e.ground(t.x+q+(Q-q)*lt/K,t.z-h+h*_t/2)-t.y-12);L=Math.min(L,xt);let I=-o,at=d?m:g?10003882:p,tt=d?As:ba;F(q,xt,st?Jn(t,q)-t.y:I,-1,at,tt,.61,.95),F(Q,xt,dt?Jn(t,Q)-t.y:I,1,at,tt,.61,.95),d?z(q,Q,xt,xt):vt(q,Q,st,dt,xt)}function N(q,Q,st,dt,xt,I,at=1,tt=at,lt=0){let K=h+lt,_t=At=>[At[0],At[1],K],ht=At=>[At[0],At[1],-K];D(_t(q),_t(Q),_t(st),_t(dt),xt,I,at,tt),D(ht(Q),ht(q),ht(dt),ht(st),xt,I,at,tt)}function X(q,Q,st,dt,xt,I,at=1,tt=at,lt=0){N([q,Q],[st,Q],[st,dt],[q,dt],xt,I,at,tt,lt)}function it(q,Q,st,dt,xt,I,at){let tt=xt*.5/Math.hypot(st-q,dt-Q),lt=(dt-Q)*tt,K=(q-st)*tt;N([q+lt,Q+K],[st+lt,dt+K],[st-lt,dt-K],[q-lt,Q-K],I,xe,.74,1.26,at)}function vt(q,Q,st,dt,xt){let I=q+(st?0:y),at=Q-(dt?0:y),tt=-o-2.5,lt=g?10003882:p,K=(I+at)/2,_t=Math.min(g?2.1:2.54,(Q-q)*.36);if(X(q,xt,Q,tt,lt,ba,.48,1.14),X(q,tt,Q,tt+.46,g?3753557:7096115,xe),X(q,tt+.46,Q,-o-.34,g?15915201:_,Ji),X(q,-o-.34,Q,-o,g?7679009:9004370,xe),X(I,-o,at,v,p,g?sl:ba,1,.76),st||dt)return;let ht=_t*.66;if(g){for(let At of[-1,1]){let Zt=K+At*_t;X(Zt-.56,xt,Zt+.56,tt,5465717,xe,.64,1.12,.034),X(Zt-.34,xt,Zt-.13,tt,10993084,xe,.67,1.14,.086)}X(q,tt-3.72,Q,tt-2.7,_,xe,.85,1.11,.11),X(q,tt-2.7,Q,tt-2.26,16775131,xe,1,1,.11),X(K-ht,-o,K+ht,v,_,xe,.79,1.1,.055),X(K-ht*.32,-o,K+ht*.32,v,7743002,xe,1,.79,.11);for(let At=-o+2.8;At<v-.45;At+=6)X(K-ht,At,K+ht,At+.36,15114092,xe,1,1,.128)}else{N([K-_t,tt],[K+_t,tt],[K+ht,v],[K-ht,v],16175018,Ji,.76,1.04,.041);let At=-o+1,Zt=v-4;X(K-ht*.71,At,K+ht*.71,Zt,6502441,Ji,.73,.86,.071),X(K-ht*.48,At+.34,K+ht*.48,Zt-.34,11363139,Ji,1,.78,.106),X(K-_t,Zt,K+_t,Zt+.58,7029814,xe,1,1,.118),X(K-_t,Zt+.58,K+_t,Zt+1.04,_,xe,1.11,1.13,.118),X(K-1,v-2.55,K+1,v-.63,4271144,xe,.91,1.15,.086),X(K-.67,v-2.21,K+.67,v-.92,16755508,Ts,1,1,.124),X(K-.48,v-2.04,K+.48,v-1.09,16773078,Ts,1,1,.14)}}function St(q){let Q=r+y,st=r>32?6:4,dt=xt=>-o+(o+y)*Math.sqrt(1-(xt/Q)**2);for(let xt of[-1,1])for(let I=0;I<st;I++){let at=Q*I/st,tt=Q*(I+1)/st,lt=dt(at),K=dt(tt),_t=q+xt*at,ht=q+xt*tt,At=e.theme===6?15486501:16738869;it(_t,lt+.09,ht,v-.25,.74,At,.075),it(ht,K-.24,ht,v,.87,_,.095),X(ht-.66,v-1.22,ht+.66,v,16757867,yu,1,.86,.115),I>0&&X(_t-.65,lt-.41,_t+.65,lt+1.03,At,yu,.84,1.1,.121)}it(q,y,q,v,.63,_,.126)}function Rt(q,Q){let[st,dt]=q(Q,0),[xt,I]=q(Q+1,0),[at,tt]=q(Q,y),[lt,K]=q(Q+1,y),_t=g?11947571:11767667,ht=g?n0:_u,At=g?.64:.54;D([st,dt,-h],[xt,I,-h],[xt,I,0],[st,dt,0],_t,g?sl:Ji,.98,At),D([st,dt,0],[xt,I,0],[xt,I,h],[st,dt,h],_t,g?sl:Ji,At,.98);let Zt=Q===Zn/2||Q===Zn/2-1,te=g?1:.79+f()*.27,P=Zt?g?16772546:13586473:_,T=[st,dt],G=[xt,I],j=[at,tt],ot=[lt,K];if(N(T,G,ot,j,P,ht,te,te*1.04),N(j,ot,[lt,v],[at,v],p,g?sl:ba,g?1.16:1,.64),Zt){let Z=Q===Zn/2?0:1,[Tt,ut]=q(Q+Z*.61,.64),[It,Dt]=q(Q+1-(1-Z)*.61,.64);N([Tt,ut],[It,Dt],[It,Dt+.72],[Tt,ut+.72],16760152,Ts,1,1,.092)}}function Xt(){let q=-s,Q=s,st=h-zs,dt=g?3356998:7824471;function xt(at,tt,lt=dt,K=wa,_t=1,ht=_t){U(q,Q,c,at,tt,lt,K,ht,_t)}for(let at of[-1,1]){let tt=g?st-1.41:1.47,lt=st-.53,K=A*at>0?.54:.75;if(xt(at<0?-st:lt,at<0?-lt:st,dt,wa,at<0?K:.97,at<0?.97:K),xt(at<0?-lt:tt,at<0?-tt:lt,g?7564390:11773071,wa,.78),g)xt(at<0?-tt:tt-.154,at<0?-tt+.154:tt,15853006,xe),xt(at<0?-tt+.154:.105,at<0?-.105:tt-.154);else{let _t=at*.74;xt(at<0?-tt:_t+.104,at<0?_t-.104:tt,dt,Mu),xt(_t-.104,_t-.051,3681061,xe),xt(_t-.051,_t+.051,14145233,xe),xt(_t+.051,_t+.104,4403241,xe)}}if(g)for(let at=q;at<Q;at+=10){let tt=Math.min(Q,at+5.4);U(at,tt,c,-.105,.105,16770209,xe),tt<Q&&U(tt,Math.min(at+10,Q),c,-.105,.105,dt,wa)}else xt(-.636,.636,dt,Mu);X(q,v,Q,v+.25,g?7867657:5714724,xe),X(q,v+.25,Q,c-.24,g?_:13735786,g?xe:Ji,.93,1.12),X(q,c-.24,Q,c,4666670,xe),X(q,c,Q,c+Sn,g?16308926:16175012,xe,.83,1.29);for(let at of[-1,1]){let tt=at*s,lt=-tt,K=at*st,_t=c+Sn;D([tt,c,K],[lt,c,K],[lt,_t,K],[tt,_t,K],11182999,xe,.6,1),U(q,Q,c+Sn,at===1?st:-h,at===1?h:-st,15194044,xe),F(s*at,c,c+Sn,at,_,xe,1,1,-h,-st),F(s*at,c,c+Sn,at,_,xe,1,1,st,h)}let I=Math.floor((s-.5)/7);for(let at=-I;at<=I;at++){let tt=7*at;X(tt-.4,c-.24,tt+.4,c+Sn,g?3684415:6374971,xe,.88,1.06,.033),X(tt-.29,c+.07,tt+.29,c+.61,16764021,Ts,1,1,.121)}}function Nt(q,Q){let st=Zn;function dt(xt,I){if(I===0){let tt=Fs(t,Q,xt);return[tt.u,tt.y-t.y]}let at=Math.PI*(xt/st-.5);return[q+(r+I)*Math.sin(at),-o+(o+I)*Math.cos(at)]}g&&St(q);for(let xt=0;xt<st;xt++){if(!d){Rt(dt,xt);continue}let[I,at]=dt(xt,0),[tt,lt]=dt(xt+1,0);D([I,at,-h],[tt,lt,-h],[tt,lt,0],[I,at,0],m,As,.93,.56),D([I,at,0],[tt,lt,0],[tt,lt,h],[I,at,h],m,As,.56,.93),z(I,tt,at,lt)}}let $=-s;for(let q=0;q<l;q++){let Q=(q-(l-1)*.5)*u;W($,Q-r,q===0,!1),Nt(Q,q-(l-1)*.5),$=Q+r}W($,s,!1,!0),d||Xt();let rt=c+(d?6.1:Sn);return{vertices:Float32Array.from(M),indices:Uint16Array.from(C),bounds:{x:t.x,y:t.y+(L+rt)/2,z:t.z,rx:s,ry:(rt-L)/2,rz:h+.2}}}function D2(i){let t=Math.ceil(4*i.half),e=(i.count-1)/2,n=new Float32Array(2*t+1),s=new Float32Array(n.length);n.fill(-1/0);for(let r=-e;r<=e;r++){let a=Fs(i,r,0);for(let o=1;o<=Zn;o++){let c=Fs(i,r,o),l=(c.y-a.y)/(c.u-a.u);for(let h=Math.ceil(a.u*4);h<c.u*4;h++)n[t+h]=a.y+(h*.25-a.u)*l;a=c}}for(let r=-t;r<=t;r++)s[r+t]=Jn(i,r*.25);return{half:t,base:n,top:s}}function U2({world:i,photo:t,info:e},n){let[s,r,a]=e.sun,{half:o,base:c,top:l}=D2(n),h=n.style==="rock",u=n.y+n.top+(h?6:Sn),f=n.x-Sr,d=Ss-n.z,g=n.depth*.5,x=335,m=1/a,p=g*Math.abs(m),_=Math.max(0,Math.ceil((d-g+Math.min(0,a*x))*.5)),y=Math.min(Ei-1,Math.floor((d+g+Math.max(0,a*x))*.5));for(let v=_;v<=y;v++){let w=d-2*v,S=Math.max(0,-w*m-p),A=Math.min(x,-w*m+p),R=Math.max(0,Math.ceil((f-n.half-Math.max(s*S,s*A))*.5)),b=Math.min(vn-1,Math.floor((f+n.half-Math.min(s*S,s*A))*.5));for(let M=R;M<=b;M++){let C=i.ground(Sr+M*2,Ss-v*2),L=Math.min(A,(u-C)/r);if(S>L)continue;let D=M*2-f,U=Math.max(1,Math.ceil((L-S)*.33));for(let F=0;F<=U;F++){let z=S+(L-S)*F/U,W=D+s*z;if(Math.abs(W)>n.half)continue;let N=C+z*r,X=o+Math.round(W*4);if(N<c[X]||N>l[X]&&(h||Math.abs(w+z*a)<g-zs))continue;let it=4*(v*vn+M);t[it]=Math.max(t[it],204*nt((x-z)/104));break}}}}function rl(i){return Un(i.world).map(t=>(U2(i,t),L2(i,t)))}function i0(i,t,e){if(!e.length)return[];let n=t(Math.max(...e.map(s=>s.vertices.length/9))*i.point_size());return e.map(({vertices:s,indices:r,bounds:a})=>{let o=t(s.byteLength),c=t(r.length*4),l=new Float32Array(i.memory.buffer,o,s.length);l.set(s);for(let h=0;h<l.length;h+=9){l[h+3]*=.0625,l[h+4]*=.0625;let u=l[h+8];u===As&&(l[h+3]*=.41,l[h+4]*=.56),l[h+8]=u===As?0:u===ba||u===Ji||u===wa||u===_u||u===Mu?1:2}return new Uint32Array(i.memory.buffer,c,r.length).set(r),{...a,v:o,ii:c,scratch:n,elements:r.length,material:0,limit:5700}})}var z2=`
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
`,F2=`
uniform sampler2D rockMap,earthMap,veinMap;
uniform vec3 sun,skyTop,haze;
uniform float climate;
uniform vec4 pilot;
varying vec3 loc;
varying vec4 mat;
varying vec2 st;
`+el+`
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
`;function s0(i,t,e){let n=new ge({name:"Viaduct",uniforms:e.uniforms,vertexShader:z2,fragmentShader:F2,toneMapped:!1});for(let s of rl(t)){let r=new Ee,a=new hr(s.vertices,9);r.setAttribute("position",new Xe(a,3,0)),r.setAttribute("uv",new Xe(a,2,3)),r.setAttribute("tint",new Xe(a,4,5)),r.setIndex(new Te(s.indices,1)),r.computeBoundingSphere();let o=new de(r,n);o.renderOrder=-1,i.add(o)}return n}function r0(i,t){let e=new Int16Array(13312),n=0;for(let s of i){if(s.step!==4||-s.z<384)continue;let r=(s.x-s.rx- -512)/16,a=(-s.z-s.rx-384)/16;if(r<0||a<0||r+8>64||a+8>104)return null;for(let o=0;o<8;o++)for(let c=0;c<8;c++){let l=(a+o)*64+r+c,h=1/0,u=-1/0,f=3*(s.offset+4*(33*o+c))+1;for(let d=0;d<=4;d++,f+=99)for(let g=0;g<=4;g++){let x=t[f+3*g];h=Math.min(h,x),u=Math.max(u,x)}e[l]=Math.floor(h),e[l+6656]=Math.ceil(u),n++}}return n===6656?e:null}function bu(i,t,e,n,s,r){let a=Math.floor((t-s)/16),o=Math.floor((t+s)/16),c=Math.floor((e-s)/16),l=Math.floor((e+s)/16);if(a<0||o>=64||c<0||l>=104)return!1;if(r){for(let h=c;h<=l;h++)for(let u=h*64+a;u<=h*64+o;u++)if(i[u]<n)return!1}else for(let h=c;h<=l;h++)for(let u=6656+h*64+a;u<=6656+h*64+o;u++)if(i[u]>n)return!1;return!0}function wu(i,t,e,n,s,r,a,o,c=.5){let l=t.x- -512,h=-t.z-384,u=t.y;for(let f=c;f>=.0625;f*=.5){if(!bu(i,l+e*f,h+n*f,u+s*f+o,r*f+o,!0))continue;if(bu(i,l+e/32,h+n/32,u+a/32-o,r/32+o,!1))return!0;let d=f*.5;if(bu(i,l+e*d,h+n*d,u+a*d-o,r*d+o,!1))return!0}return!1}function a0(i,t,e,n,s,r,a){if(!i||n.d<64||n.d>2080)return i;let o=Math.abs(s)+n.rx,c=Math.abs(r)+n.ry,l=Math.abs(a)+n.rx;if(o*o+c*c+l*l>2730*2730)return i;if(wu(t,e,s,-a,r+n.ry,n.rx,r-n.ry,10))return 0;if(n.key===4)return i;let h=n.rx*.25;for(let u=i;u;u&=u-1){let f=31-Math.clz32(u&-u),d=s+((f&3)*2-3)*h,g=-a+((f>>2)*2-3)*h;wu(t,e,d,g,r+n.boxes[f*2+1],h,r+n.boxes[f*2],n.mask&1<<f?10:6)&&(i^=1<<f)}return i}function o0(i,t,e,n,s,r){let a=e.extra||0,o=Math.max(e.rx,e.rz)+a,c=e.ry+a,l=Math.abs(n)+o,h=Math.abs(s)+c,u=Math.abs(r)+o,f=l*l+h*h+u*u;return f>5460*5460?!1:wu(i,t,n,-r,s+c,o,s-c,6,f>2730*2730?.25:.5)}var Su=[];for(let i=1;i<=16;i*=2){let n=function(s,r){let a=e(s,r),o=a+i,c=a+i*Wt,l=c+i;if(i===1||s&&r&&s+i!==me&&r+i!==me){t.push(a,o,c,c,o,l);return}let h=e(s+(i>>1),r+(i>>1));function u(f,d,g,x){if(!x){t.push(f,d,h);return}for(let m=0;m<i;m++,f+=g)t.push(f,f+g,h)}u(a,o,1,r===0),u(o,l,Wt,s+i===me),u(l,c,-1,r+i===me),u(c,a,-Wt,s===0)},t=[],e=(s,r)=>r*Wt+s;for(let s=0;s<me;s+=i)for(let r=0;r<me;r+=i)n(r,s);Su.push(Uint16Array.from(t))}function k2(i,t){let e=[...i.leaves].sort((n,s)=>s.step-n.step);for(let n of e){let s=n.step,r=n.size*.5;for(let a=0;a<4;a++){let o=a===0?-1:a===1?1:0,c=a===2?-1:a===3?1:0,l=i.tile(n.x+r+o*(r+.001),n.z+r+c*(r+.001));if(l.step<=s)continue;let h=a===1?me:0,u=a===3?me:0,f=o?Wt:1,d=(n.offset+h+u*Wt)*4,g=(n.x+h*s-l.x)/l.step,x=(n.z+u*s-l.z)/l.step,m=o?x:g,p=l.offset+(o?g:x*Wt);for(let _=0;_<=me;_++,m+=s/l.step,d+=4*f){let y=Math.floor(m),v=m-y,w=4*(p+y*f),S=4*(p+Math.ceil(m)*f);for(let A=0;A<4;A++)t[d+A]=Math.round((1-v)*t[w+A]+v*t[S+A])}}}}function Ar(i,t){let{leaves:e,dem:n}=i,s=new Float32Array(Kn*3),r=new Int8Array(Kn*4),a=[];for(let o of e){let c=-1e9,l=1e9,h=o.step;for(let f=0;f<=me;f++)for(let d=0;d<=me;d++){let g=o.offset+f*Wt+d,x=o.x+h*d,m=o.z+h*f,p=n[g];s[g*3]=x,s[g*3+1]=p,s[g*3+2]=-m,c=Math.max(c,p),l=Math.min(l,p);let _=d?n[g-1]:i.ground(x-h,-m),y=d<me?n[g+1]:i.ground(x+h,-m),v=f?n[g-Wt]:i.ground(x,h-m),w=f<me?n[g+Wt]:i.ground(x,-m-h),S=_-y,A=w-v,R=127/Math.sqrt(S*S+A*A+4*h*h);r[g*4]=Math.round(S*R),r[g*4+1]=Math.round(h*2*R),r[g*4+2]=Math.round(A*R),r[g*4+3]=Math.round(((t[g]>>3)/31*.75+.25)*(1-(t[g]&7)*.062)*127)}let u=o.size*.5;a.push({offset:o.offset,x:o.x+u,y:(c+l)*.5,z:-o.z-u,rx:u,ry:(c-l)*.5,rz:u,step:h})}return k2(i,r),{xyz:s,attrs:r,patches:a}}function al(i,t,e,n,s,r=12){let a=e*t.fx+n*t.fy+s*t.fz,o=e*t.rx+n*t.ry+s*t.rz,c=e*t.ux+n*t.uy+s*t.uz,l=Math.abs,h=t.hw,u=t.hh,f=i.rx,d=i.ry,g=i.rz;return a+l(t.fx)*f+l(t.fy)*d+l(t.fz)*g>=-r&&o+a*h+l(t.rx+h*t.fx)*f+l(t.ry+h*t.fy)*d+l(t.rz+h*t.fz)*g>=-r&&-o+a*h+l(t.rx-h*t.fx)*f+l(t.ry-h*t.fy)*d+l(t.rz-h*t.fz)*g>=-r&&c+a*u+l(t.ux+u*t.fx)*f+l(t.uy+u*t.fy)*d+l(t.uz+u*t.fz)*g>=-r&&-c+a*u+l(t.ux-u*t.fx)*f+l(t.uy-u*t.fy)*d+l(t.uz-u*t.fz)*g>=-r}function Er(i,t,e,n){let s=Math.max(0,Math.abs(t)-i.rx),r=Math.max(0,Math.abs(e)-i.ry),a=Math.max(0,Math.abs(n)-i.rz);return Math.sqrt(s*s+r*r+a*a)}var Tu=Su.map((i,t)=>{let e=t===4?1:4,n=Array.from({length:e*e},()=>[]),s=me/e;for(let o=0;o<i.length;o+=3){let c=i[o],l=i[o+1],h=i[o+2],u=Math.min(c%Wt,l%Wt,h%Wt),f=Math.floor(Math.min(c,l,h)/Wt),d=Math.floor(f/s)*e+Math.floor(u/s);n[d].push(c,l,h)}let r=new Uint16Array(i.length),a=[0];for(let o of n)r.set(o,a[a.length-1]),a.push(a[a.length-1]+o.length);return{layout:r,offsets:a}});function N2(i,t){let e=new Float32Array(32);for(let n=0;n<4;n++)for(let s=0;s<4;s++){let r=1/0,a=-1/0,o=i.offset+8*(s+n*Wt);for(let l=0;l<=8;l++,o+=Wt)for(let h=0;h<=8;h++){let u=t[3*(o+h)+1];r=Math.min(r,u),a=Math.max(a,u)}let c=(s+n*4)*2;e[c]=r-i.y,e[c+1]=a-i.y}return e}function O2(i,t){let{fx:e,fy:n,fz:s,rx:r,ry:a,rz:o,ux:c,uy:l,uz:h}=t,u=t.hw+.034*(1+t.hw*t.hw)+.036*t.hh+.018,f=t.hh+.034*(1+t.hh*t.hh)+.036*t.hw+.018;Sa(i,0,e,n,s),Sa(i,5,u*e+r,u*n+a,u*s+o),Sa(i,10,u*e-r,u*n-a,u*s-o),Sa(i,15,f*e+c,f*n+l,f*s+h),Sa(i,20,f*e-c,f*n-l,f*s-h)}function Sa(i,t,e,n,s){i[t]=e,i[t+1]=n,i[t+2]=s,i[t+3]=Math.abs(e)+Math.abs(s),i[t+4]=Math.abs(n),i[25+t/5]=5.5*Math.sqrt(e*e+n*n+s*s)+.25}function B2(i,t,e,n,s,r,a){let o=0;for(let c=0;c<25;c+=5){let l=t*i[c]+e*i[c+1]+n*i[c+2]+a,h=s*i[c+3]+r*i[c+4];if(l<-h)return-1;l<h&&(o|=1<<c/5)}return o}function V2(i,t,e,n,s,r){let a=65535,o=e.rx*.25,c=e.boxes;for(let l=0;i;l++,i>>=1)if(i&1){let h=l*5,u=n*t[h]+s*t[h+1]+r*t[h+2]+o*t[h+3]+t[l+25],f=o*t[h],d=-o*t[h+2],g=t[h+1],x=u-3*(f+d);for(let m=0;m<16;m+=4,x+=2*d){let p=m*2+(g>0?1:0),_=0;x+c[p]*g<0&&(_=1),x+2*f+c[p+2]*g<0&&(_|=2),x+4*f+c[p+4]*g<0&&(_|=4),x+6*f+c[p+6]*g<0&&(_|=8),a&=~(_<<m)}}return a}function H2(i){if(i.cache===i.key)return;let{layout:t,offsets:e}=Tu[i.key],n=i.ids=new Uint32Array(t.length);for(let s=0;s<t.length;s++)n[s]=t[s]+i.offset;if(i.cache=i.key,i.parts=e.length>2?new Array(16):null,i.parts)for(let s=0;s<16;s++)i.parts[s]=n.subarray(e[s],e[s+1])}function G2(i,t){for(let e=0;e<25;e+=5){let n=i[e],s=i[e+1],r=i[e+2],a=n*t.fx+s*t.fy+r*t.fz,o=n*t.rx+s*t.ry+r*t.rz,c=n*t.ux+s*t.uy+r*t.uz;if(a<=t.hw*Math.abs(o)+t.hh*Math.abs(c))return!1}return!0}var c0=[0,89,195,392,737],W2=(i,t)=>i.d-t.d,Tr=class{constructor(t,e=null,{orderOnly:n=!1,occlusion:s=!1}={}){this.patches=t,this.order=[],this.used=0,this.keys=new Int8Array(t.length).fill(-1),this.indices=n?null:new Uint32Array(3*352*1024),this.planes=new Float64Array(30),this.crop=!!e,e&&(this.patches=t.map(r=>({offset:r.offset,x:r.x,y:r.y,z:r.z,rx:r.rx,ry:r.ry,rz:r.rz,step:r.step,v:r.v,boxes:N2(r,e),cache:-1,ids:null,parts:null,d:0,key:-1,mask:0,next:0}))),this.ridge=e&&s&&!n?r0(this.patches,e):null}refresh(t){let e=!1,{keys:n,patches:s,order:r,indices:a,planes:o}=this;if(this.cx!==void 0){let u=(t.x-this.cx)**2+(t.y-this.cy)**2+(t.z-this.cz)**2,f=t.fx*this.fx+t.fy*this.fy+t.fz*this.fz,d=t.ux*this.ux+t.uy*this.uy+t.uz*this.uz;if(u<28&&f>.9997&&d>.9997&&t.hw<=this.hw+.01&&t.hh<=this.hh+.01&&t.hw>=this.hw-.06&&t.hh>=this.hh-.06&&G2(o,t))return!1}this.cx=t.x,this.cy=t.y,this.cz=t.z,this.fx=t.fx,this.fy=t.fy,this.fz=t.fz,this.ux=t.ux,this.uy=t.uy,this.uz=t.uz,this.hw=t.hw,this.hh=t.hh,O2(o,t);let c=t.z<=-240&&t.z>=-1700?this.ridge:null,l=0;for(let u=0;u<s.length;u++){let f=s[u],d=f.x-t.x,g=f.y-t.y,x=f.z-t.z,m=Er(f,d,g,x),p=-1,_=m<6665?B2(o,d,g,x,f.rx,f.ry,17):-1;if(_>=0){let y=m/f.step;if(p=y<82?0:y<177?1:y<356?2:y<670?3:4,m>1200&&(p=Math.max(p,m>3700?3:m>2150?2:1)),n[u]>=0&&p===n[u]+1&&y<c0[p]&&m<1340&&(p=n[u]),f.key=p,f.d=m,r[l++]=f,this.crop){let v=_&&p!==4?V2(_,o,f,d,g,x):65535;c&&(v=a0(v,c,t,f,d,g,x)),v&~f.mask&&(e=!0),f.next=v}}p<0&&f.cache>=0&&f.cache<4&&m>f.step*c0[f.cache+1]+32&&(f.ids=null,f.parts=null,f.cache=-1),n[u]!==p&&(n[u]=p,e=!0)}if(r.length=l,!e)return!1;if(r.sort(W2),!a){if(this.crop)for(let u of r)u.mask=u.next;return!0}let h=0;for(let u of r)if(this.crop){if(!u.next){u.mask=0;continue}if(u.mask=u.next,H2(u),u.mask===65535)a.set(u.ids,h),h+=u.ids.length;else for(let f=u.mask;f;f&=f-1){let d=u.parts[31-Math.clz32(f&-f)];a.set(d,h),h+=d.length}}else{let f=Su[u.key];if(h+f.length>a.length)throw Error("Terrain index capacity exceeded");for(let d=0;d<f.length;d++)a[h++]=u.offset+f[d]}return this.used=h,!0}};var l0=Math.PI/180,Cr=class{constructor(){this.frame={},this.block={},this.reset()}reset(){this.angle=0,this.tilt=0,this.roll=0,this.alive=!1,this.arm=0,this.first=null,this.close=0,this.dive=0,this.overhead=0,this.speed=0}follow(t,e,n,s,r,a,o,c,l=!0){let h=this.frame,u=e.opening,f=e.phase==="ready",d=e.phase==="crashed",g=e.phase==="landed",x=d||g,m=e.phaseTime,p=nt((e.g-1)*.15,-.3,.32),_=this.first!==a||!this.alive||!s||s>.48||f,y=Math.min(e.terrainDistance??32,e.clearance??32),v=l&&!x?B((e.v-17)/26)*(1-u):0,w=B((24-y)/22)*v,S=nt(e.tuck||0)*v,A=B((e.v-9)/61);this.close=_||!l?w:bn(this.close,w,w>this.close?7:3.5,s),this.dive=_||!l?S:bn(this.dive,S,5,s),this.speed=_?A:bn(this.speed,A,x?4:9,s);let R=this.speed,b=this.close,M=this.dive,C=B((e.time-.05)/1.45),L=e.bank,D=o?.x||0,U=o?.y||0,F=1-B((r-.52)/.92),z=Math.sin(Math.PI*nt(e.time/.77)),W=l?(R*8e-4+b*.0014)*(.6+.5*M+Math.abs(p)+.34*Math.abs(L)):0,N=l?Math.sin(c*1.55)*.004*(1-C):0,X=W*(Math.sin(c*21.3)+.5*Math.sin(c*38.6))+N,it=nt(Ct(-.695,Ct(e.airPath+.057,e.pitch-.087,.39),C),-1.38,.59),vt=-.385+.12*B((23-e.clearance)/22),St=l?Math.sin(u*Math.PI)*.082:0,Rt=Ct(it,vt,u)+z*.102+St;a&&(Rt-=Ct(.425,.344,F)*(1-B((e.time-.09)/.75)));let Xt=nt((e.rollRate||0)*.36,-1,1)*v,Nt=L*(a?.68:.37)*(1-u*.43)+Xt*(.016+.019*b);l||(Nt=L*(a?.48:.2)*(1-u*.43));let $=e.yaw+v*L*(a?.067:.092);if(Rt-=v*p*.061+M*.023,a||($-=Ct(.5,.22-.087*v-.078*b,C)*(1-u*.63),Rt=Ct(-.351,nt(Rt-.126+.04*b,-1.27,-.12),C),Rt=Ct(Rt,-.232,u)),x&&(Nt*=1-B(m/.47),Rt=Ct(Rt,a?-.225:-.395,B(m/.67))),_)this.tilt=Rt,this.angle=$,this.roll=Nt,this.alive=!0;else{let I=$-this.angle;this.angle=bn(this.angle,this.angle+Math.atan2(Math.sin(I),Math.cos(I)),a?19:8.7,s),this.tilt=bn(this.tilt,Rt,a?13:8.1,s),this.roll=bn(this.roll,Nt,a?14:9.8,s)}this.first=a;let rt=this.angle+D,q=g?B(m/1.8):0,Q=nt(this.tilt+U+X,-1.5,1.33),st=this.roll+W*Math.sin(23.1*c),dt=(6.4*b+3.8*M*(1-.58*b))*(1-.16*F),xt;if(a)xt=Ct(72.5,88,F)+(l?12.5:4)*R+dt+2*u,h.x=n.x,h.y=n.y,h.z=n.z,x&&(h.y=Math.max(h.y,t.height(h.x,h.z)+.35));else{rt-=.72*q,xt=Ct(62.5,78,F)+(l?12:5)*R+dt+3*u;let I=o?.zoom||1,at=.54*v+.92*b+.38*M,tt=Ct(Ct(3.86,4.95,C)+.74*F+.28*R-at,10.72+2.09*F,u)*I,lt=Ct(.05+.045*F,.128+.043*v+.043*b,C)*(1-u*.72);if(t.spanHulls&&e.phase==="flight"&&e.v>12){let Z=e.y+1.7;this.block.t=2,Ka(t.spanHulls,e.x,Z,e.z,e.x+e.vx*.36,Z+e.vy*.36,e.z+e.vz*.36,.12,this.block);let Tt=B((1-this.block.t)/.48);this.overhead=_?Tt:bn(this.overhead,Tt,Tt>this.overhead?13:4,s);let ut=this.overhead*(1-B((Math.abs(D)+Math.abs(U))/.45));Q=Ct(Q,e.path+.064+U,ut),lt=Ct(lt,.064,ut)}else this.overhead=0;let K=(1-C)*.265+u*2.54-1.38*q,_t=e.y+K,ht=nt(Q-lt,-1.549,1.13),At=Math.cos(ht),Zt=-Math.sin(ht),te=-Math.sin(rt)*At,P=Math.cos(rt)*At,T=tt,G=e.time<2||e.clearance<20?Math.max(8,Math.ceil(tt*2)):8,j=tt/G;for(let Z=1;Z<=G;Z++){let Tt=Z*j;if(t.height(e.x+te*Tt,e.z+P*Tt)+.24>_t+Zt*Tt){T=Math.max(.24,Tt-.18-j);break}}t.sweep?.(e.x,_t,e.z,e.x+te*tt,_t+Zt*tt,e.z+P*tt,.22,this.block)&&(T=Math.min(T,Math.max(.24,tt*this.block.t-.16))),_||!this.arm||T<this.arm?this.arm=T:this.arm=bn(this.arm,T,6,s),h.x=e.x+te*this.arm,h.y=_t+Zt*this.arm,h.z=e.z+P*this.arm;let ot=t.height(h.x,h.z)+.25;h.y<ot&&(h.y=ot,Q=-Math.atan2(h.y-_t,this.arm*At)+lt)}return Pi(rt,Q,st,h),h.fov=Math.min(xt,2*Math.atan(2.45/r)/l0),h.hh=Math.tan(h.fov*.5*l0),h.hw=h.hh*r,h.focal=.5/h.hh,h.aspect=r,h}};function Au(i){let t=Math.fround(i.x)*.119+Math.fround(i.z)*.913,e=t-Math.floor(t);return e>.997?0:e}function X2(i){i.sort((n,s)=>Au(n)-Au(s));let t=new Uint32Array(49),e=i.length;for(let n=0;n<=48;n++){let s=n/48,r=1-s*s*(3-2*s)+.003;for(;e&&Au(i[e-1])>r;)e--;t[n]=e}return t}function ol(i,t,e=!1){let n=new Map,s=t===Re?168:200;for(let o of i){let c=Math.floor(o.x/s)+65536*Math.floor(-o.z/s),l=n.get(c);l||(l={members:[],x0:1e6,x1:-1e6,y0:1e6,y1:-1e6,z0:1e6,z1:-1e6},n.set(c,l)),l.members.push(o),e&&t===Re&&(l.extra=Math.max(l.extra||0,.24*o.h,o.w)),l.x0=Math.min(l.x0,o.x-o.w),l.x1=Math.max(l.x1,o.x+o.w),l.y0=Math.min(l.y0,o.y),l.y1=Math.max(l.y1,o.y+o.h),l.z0=Math.min(l.z0,o.z-o.d),l.z1=Math.max(l.z1,o.z+o.d)}let r=[...n.values()];r.sort((o,c)=>c.z0-o.z0);let a=0;for(let o of r){o.x=.5*(o.x0+o.x1),o.y=.5*(o.y0+o.y1),o.z=.5*(o.z0+o.z1),o.rx=o.x1-o.x,o.ry=o.y1-o.y,o.rz=o.z1-o.z,o.base=a,t===Re&&(e?o.cuts=X2(o.members):o.members.sort((c,l)=>l.h-c.h));for(let c of o.members)i[a++]=c;o.count=o.members.length,o.members=null,o.seen=!1,o.hidden=!1}return r}var Eu=11;function q2(i,t){for(let e=0;e<16;e+=4){let n=e<8,s=e%8?1:-1,r=n?i.hw:i.hh,a=i.fx*r+s*(n?i.rx:i.ux),o=i.fy*r+s*(n?i.ry:i.uy),c=i.fz*r+s*(n?i.rz:i.uz),l=1/Math.sqrt(a*a+o*o+c*c);t[e]=a*l,t[e+1]=o*l,t[e+2]=c*l,t[e+3]=Eu+.1-(i.x*a+i.y*o+i.z*c)*l}}function Y2(i,t,e,n,s,r){let a=1/0,o=0,c=0;for(let l of t)if(l.seen){let h=(l.base+l.count)*8;for(let u=l.base*8;u<h;u+=8){let f=i[u],d=i[u+1]+i[u+3]*.5,g=i[u+2],x=Math.max(i[u+3]*.5,i[u+4],i[u+5])+.225*i[u+4];if(!(f*e[0]+d*e[1]+g*e[2]+e[3]<-x||f*e[4]+d*e[5]+g*e[6]+e[7]<-x||f*e[8]+d*e[9]+g*e[10]+e[11]<-x||f*e[12]+d*e[13]+g*e[14]+e[15]<-x)){if(s[c]!==u){s[c]=u,a=Math.min(a,c),o=c+1;for(let m=0;m<8;m++)n.array[c*8+m]=i[u+m]}c++}}}r.instanceCount=c,o&&h0(n,8*a,8*o)}function h0(i,t,e){i.clearUpdateRanges(),i.addUpdateRange(t,e-t),i.needsUpdate=!0}function u0(i,t,e,n,s,r){let a=t===Re?3240:t===Ie?5200:2620,o=t===Zi?new Int32Array(e.length/8).fill(-1):null,c=null,l={},h=o?new Float64Array(16):null;if(!o)for(let d of i)d.block=e.subarray(d.base*8,(d.base+d.count)*8),d.drawn=0,d.offset=-1;let u={x:1/0,y:0,z:0},f=!!r&&t!==Zi;return d=>{let g=!1,x=f&&d.z>=-1900&&d.z<=-240,m=x&&(d.x-u.x)**2+(d.y-u.y)**2+(d.z-u.z)**2>=28;m&&(u.x=d.x,u.y=d.y,u.z=d.z);for(let v of i){let w=v.x-d.x,S=v.y-d.y,A=v.z-d.z,R=Er(v,w,S,A),b=R<a&&al(v,d,w,S,A,28);m&&(v.hidden=b&&R>=64&&o0(r,d,v,w,S,A)),x&&v.hidden&&(b=!1),b!==v.seen&&(v.seen=b,g=!0)}if(!g&&c){if(t===Ie)return;let v=(d.x-c.x)**2+(d.y-c.y)**2+(d.z-c.z)**2;if(t===Re?v<2401:v<Eu*Eu&&Z2(l,d))return}if(c??(c={}),c.x=d.x,c.y=d.y,c.z=d.z,o){Object.assign(l,d),l.hw+=.036*(1+d.hw*d.hw)+d.hh*.015,l.hh+=.036*(1+d.hh*d.hh)+d.hw*.015,q2(l,h),Y2(e,i,h,n,o,s);return}let p=0,_=1/0,y=0;for(let v of i)if(v.seen){let w=v.count;if(v.cuts){let S=Er(v,v.x-d.x,v.y-d.y,v.z-d.z);w=v.cuts[Math.max(0,Math.min(48,Math.floor((S-1740)/31.25)))]}if(!w){v.drawn=0;continue}if(v.offset!==p||w>v.drawn){let S=v.offset===p?v.drawn:0;if(_=Math.min(_,p+S*8),y=p+w*8,!S&&w===v.count)n.array.set(v.block,p);else if(w-S>40)n.array.set(v.block.subarray(S*8,w*8),p+S*8);else for(let A=8*S;A<8*w;A++)n.array[p+A]=v.block[A]}v.offset=p,v.drawn=w,p+=w*8}else v.drawn=0;s.instanceCount=p>>3,y&&h0(n,_,y)}}function Z2(i,t){for(let e=0;e<4;e++){let n=t.fx+(e&1?1:-1)*t.hw*t.rx+(e&2?1:-1)*t.hh*t.ux,s=t.fy+(e&1?1:-1)*t.hw*t.ry+(e&2?1:-1)*t.hh*t.uy,r=t.fz+(e&1?1:-1)*t.hw*t.rz+(e&2?1:-1)*t.hh*t.uz,a=n*i.fx+s*i.fy+r*i.fz;if(Math.abs(n*i.rx+s*i.ry+r*i.rz)>i.hw*a||Math.abs(n*i.ux+s*i.uy+r*i.uz)>i.hh*a)return!1}return!0}var J2=`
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
`,$2=`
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
`;function K2(){let i=[],t=[],e=[],n=[];function s(m,p,_,y,v,w=!1){let S=i.length/3;n.push(S,S+1,S+2),y&&n.push(S,S+2,S+3);for(let A=0;A<(y?4:3);A++)i.push(...[m,p,_,y][A]),e.push(...v),t.push(w?-1:A===1||A===2?1:0,A>1?1:0)}let r=[-1,0,1],a=[1,0,1],o=[1,0,-1],c=[-1,0,-1],l=[-1,1,1],h=[1,1,1],u=[1,1,-1],f=[-1,1,-1],d=[0,2,1],g=[0,2,-1];s(r,a,h,l,[0,0,1]),s(a,o,u,h,[1,0,0]),s(o,c,f,u,[0,0,-1]),s(c,r,l,f,[-1,0,0]),s(l,h,d,null,[0,0,1]),s(u,f,g,null,[0,0,-1]),s(l,d,g,f,[-.497,.867,0],!0),s(d,h,u,g,[.497,.867,0],!0);let x=new Ee;return x.setIndex(n),x.setAttribute("position",new ae(i,3)),x.setAttribute("normal",new ae(e,3)),x.setAttribute("uv",new ae(t,2)),x}function j2(){let{position:i,normal:t}=new la(1,0).attributes,e=[],n=[],s=[],r=new Map,a=new Uint32Array(i.array.buffer),o=new Uint32Array(t.array.buffer);for(let l=0;l<i.count;l++){let h=i.array.subarray(l*3,l*3+3),u=t.array.subarray(l*3,l*3+3),f=a.subarray(3*l,3*l+3).join(",")+","+o.subarray(3*l,3*l+3).join(",");r.has(f)||(r.set(f,r.size),e.push(...h),n.push(...u)),s.push(r.get(f))}let c=new Ee;return c.setIndex(s),c.setAttribute("position",new ae(e,3)),c.setAttribute("normal",new ae(n,3)),c}function Q2(){let i=new vi(2,1);return i.translate(0,.5,0),i}var f0=["TREES","HOMES","BOULDERS"];function d0(i,t,e){let n=[],s=[],r=new ra(i.photo,vn,Ei,on,In);r.generateMipmaps=!0,r.minFilter=Ph,r.magFilter=$e,r.onUpdate=()=>{r.image.data=null,r.onUpdate=null},r.needsUpdate=!0,t.uniforms.orthophoto={value:r};for(let a of[Re,Ie,Zi]){let o=i.features.filter(x=>x.type===a);if(!o.length)continue;let c=a===Re?Q2():a===Ie?K2():j2(),l=new yi;for(let x in c.attributes)l.setAttribute(x,c.attributes[x]);l.setIndex(c.index);let h=new Float32Array(o.length*8),u=new _i(new Float32Array(h.length),8);l.setAttribute("anchor",new Xe(u,4,0)),l.setAttribute("shape",new Xe(u,4,4));let f=ol(o,a,!0);u.setUsage(Si);for(let x=0;x<o.length;x++){let m=o[x];h[x*8]=m.x,h[x*8+1]=m.y,h[x*8+2]=m.z,h[x*8+3]=m.h,h[x*8+4]=m.w,h[x*8+5]=m.d,h[x*8+6]=m.tile+m.roof/8,h[x*8+7]=m.light}l.instanceCount=o.length;let d=new ge({name:f0[a],defines:{...t.land.defines,[f0[a]]:1,GLASS:a===Ie&&i.info.id===3},uniforms:t.uniforms,vertexShader:J2,fragmentShader:$2,toneMapped:!1}),g=new de(l,d);g.frustumCulled=!1,g.renderOrder=2,n.push(g),s.push(u0(f,a,h,u,l,e))}return{batches:n,refresh(a){for(let o of s)o(a)},dispose(){for(let a of n)a.material.dispose();r.dispose()}}}var t_=`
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
`,g0=`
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
`,p0=`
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
`,e_=g0+el+`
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
`,n_=g0+`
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
`,Ta=i=>new Qt(i).convertLinearToSRGB();function m0(i,t){let e=new We(i);return t&&(e.wrapS=e.wrapT=sr),e.minFilter=ei,e.magFilter=$e,e.anisotropy=t?2:1,e.needsUpdate=!0,e}function x0(i){let{sky:t,maps:e,info:n,world:s}=i,r=n.id,a=e.map(x=>m0(x,!0)),o=m0(t,!1),c={haze:Ta(n.haze),skyTop:Ta(n.zenith),sun:new V(...n.sun),lit:Ta(n.sunlight),stone:Ta(n.stone),snow:n.snow,treeline:n.trees,level:s.water,altitude:s.lz.y,climate:r,turf:Ta([7835971,12026710,5145658,8358738,9673589,8561739,9926449,6783356][r]),target:new V(s.lz.x,s.lz.r,s.lz.z),pilot:new ie(0,0,0,1),rockMap:a[0],earthMap:a[1],meadowMap:a[2],veinMap:a[3],treeMap:a[4],townMap:a[5],panorama:o,clock:0,horizon:.495},l={};for(let x in c)l[x]={value:c[x]};let h={HORIZONTAL:r===3||r===5?"1.84":"1.",VERTICAL:r===3||r===5?"1.60":r===2?"1.19":"1.045"},u=r===1?{SANDSTONE:1,EVENING:1}:r===3||r===6?{EVENING:1}:r===7?{POLAR:1}:{},f=new ge({name:"Baked escarpment",uniforms:l,defines:{...h,...u,SURVEY:1},vertexShader:p0,fragmentShader:e_,toneMapped:!1}),d=new ge({name:"Water table",uniforms:l,vertexShader:p0,fragmentShader:n_,transparent:!0,depthWrite:!1,toneMapped:!1}),g=new ge({name:"Atmosphere",uniforms:l,defines:h,vertexShader:`
  varying vec3 sight;
  void main(){
    gl_Position=vec4(position.xy,1.,1.);
    vec3 view=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.);
    sight=view*mat3(viewMatrix);
  }`,fragmentShader:t_+`
  void main(){gl_FragColor=vec4(distant(normalize(sight)),1.);}
 `,toneMapped:!1,depthWrite:!1});return{land:f,river:d,skyMaterial:g,uniforms:l,project:jp(l),dispose(){f.dispose(),d.dispose(),g.dispose(),o.dispose();for(let x of a)x.dispose()}}}function i_(i){let t=new Uint16Array(i.length/3*4);if(typeof Float16Array<"u"){let e=new Float16Array(t.buffer);for(let n=0,s=0;n<i.length;n+=3,s+=4){let r=i[n+1],a=Math.trunc(r/8)*8;e[s]=i[n],e[s+1]=a,e[s+2]=i[n+2],e[s+3]=r-a}}else{let e=jr.toHalfFloat;for(let n=0,s=0;n<i.length;n+=3,s+=4){let r=i[n+1],a=Math.trunc(r/8)*8;t[s]=e(i[n]),t[s+1]=e(a),t[s+2]=e(i[n+2]),t[s+3]=e(r-a)}}return t}function v0(){this.array=null}function y0(i,t,e){let n=new ea(i_(t).buffer,4);i.setAttribute("survey",n.onUpload(v0)),i.setAttribute("geom",new Te(e,4,!0).onUpload(v0)),i.boundingSphere=new En(new V,2e4)}function s_(i,t,e){let n=Math.min(3,e,Math.sqrt(3133440/(i*t)));return[Math.max(1,Math.round(i*n)),Math.max(1,Math.round(t*n))]}function r_(i,t){let e=[],n=[];for(let r of i){if(r.y-r.ry>=t)continue;let a=r.x-r.rx,o=r.x+r.rx,c=r.z+r.rz,l=r.z-r.rz,h=e.length/3;e.push(a,t,c,o,t,c,a,t,l,o,t,l),n.push(h,h+1,h+2,h+2,h+1,h+3)}if(!n.length)return null;let s=new Ee;return s.setAttribute("position",new ae(e,3)),s.setIndex(n),s.computeBoundingSphere(),s}var cl=class{constructor(t,e=()=>{}){this.canvas=t;let n={alpha:!1,antialias:!0,depth:!0,stencil:!1,powerPreference:"high-performance",preserveDrawingBuffer:!1},s=t.getContext("webgl2",n);if(!s)throw Error("WebGL 2 unavailable");let r=s.getExtension("WEBGL_debug_renderer_info");this.device=r?s.getParameter(r.UNMASKED_RENDERER_WEBGL):"WebGL 2";let a=this.renderer=new Xc({canvas:t,context:s,...n});this.gl=s,this.transient=[s.DEPTH],a.autoClear=!0,a.setClearColor(10205917,1),this.lens=new Ge(75,1,.062,13200),this.follow=new Cr,this.resize(innerWidth,innerHeight),t.addEventListener("webglcontextlost",o=>{o.preventDefault(),e(!1)}),t.addEventListener("webglcontextrestored",()=>e(!0))}resize(t,e){this.aspect=t/e;let[n,s]=s_(t,e,devicePixelRatio||1);(this.canvas.width!==n||this.canvas.height!==s)&&this.renderer.setSize(n,s,!1)}pilotAt(t){this.pilot&&(this.scene.remove(this.pilot.group),this.pilot.dispose());let e=this.pilot=new wr(t,!1);e.light(this.data.info.sun,this.data.info.haze),this.scene.add(e.group)}load(t,e=0){this.clear(),this.data={world:t.world,info:t.info};let n=this.scene=new sa,s=this.fx=x0(t),{xyz:r,attrs:a,patches:o}=t.mesh||Ar(t.world.relief,t.shade),c=this.tiles=new Tr(o,r,{occlusion:!0}),l=new Ee;y0(l,r,a);let h=new Te(c.indices,1);h.setUsage(Si),l.setIndex(h),l.setDrawRange(0,0);let u=this.ground=new de(l,s.land);u.frustumCulled=!1,n.add(u);let f=new de(new vi(2,2),s.skyMaterial);f.frustumCulled=!1,f.renderOrder=110,n.add(f);let d=r_(o,t.world.water);d&&n.add(new de(d,s.river)),this.bridges=s0(n,t,s),this.detail=d0(t,s,c.ridge),n.add(...this.detail.batches),this.pilotAt(e),this.leader=new tl(n,t),this.drift=new Zc(n,t.info.id),this.follow.reset(),this.horizon=[.492,.418,.441,.585,.545,.57,.401,.503][t.info.id]}clear(){if(this.data){this.scene.remove(this.pilot.group),this.pilot.dispose(),this.pilot=null,this.leader.dispose(),this.leader=null,this.drift.obj.material.dispose(),this.drift=null;for(let t of this.scene.children)t.geometry?.dispose();this.bridges.dispose(),this.bridges=null,this.detail.dispose(),this.detail=null,this.fx.dispose(),this.data=null,this.scene=null,this.ground=null,this.tiles=null}}draw(t,e,n,s){let r=n.first,a=n.motion,o=this.data.world;this.pilot.pilot.mesh.renderOrder=!r&&t.phase==="flight"&&t.time>2.6&&t.terrainDistance>8?-.5:0;let c=this.pilot.update(t,r,s,a,this.aspect),l=this.follow.follow(o,t,c,e,this.aspect,r,n.look,s,a),h=this.lens;if(h.position.set(l.x,l.y,l.z),h.rotation.set(l.pitch,-l.yaw,-l.bank,"YXZ"),h.fov=l.fov,h.aspect=l.aspect,h.near=r?.062:.16,h.updateProjectionMatrix(),this.tiles.refresh(l)){let f=this.ground.geometry;f.index.clearUpdateRanges(),f.index.addUpdateRange(0,this.tiles.used),f.index.needsUpdate=!0,f.setDrawRange(0,this.tiles.used)}this.detail.refresh(l);let u=this.fx.uniforms;return u.clock.value=s,u.horizon.value=this.horizon+.055*(t.y-o.lz.y)/o.site.drop,this.fx.project(t,this.pilot.pose,this.pilot.canopy.frame),this.leader.draw(t,n,s),this.drift.draw(t,l,s,this.canvas.width,this.canvas.height),this.renderer.render(this.scene,h),this.gl.invalidateFramebuffer(this.gl.FRAMEBUFFER,this.transient),l}dispose(){this.clear(),this.renderer.dispose()}};var ll=28,Cu=(i,t=1)=>"rgb("+[16,8,0].map(e=>Math.round((i>>e&255)*t)).join(",")+")",Es="#182431",hl="#fff8ec";function Ru(i,t,e){t.d>.08&&e.d>.08&&(i.moveTo(t.x,t.y),i.lineTo(e.x,e.y))}function Qe(i,t,e,n,s,r,a){i.beginPath();for(let o=s;o<=r;o++){let c=t[o][e];if(c.d<.08)return;o===s?i.moveTo(c.x,c.y):i.lineTo(c.x,c.y)}for(let o=r;o>=s;o--){let c=t[o][n];if(c.d<.08)return;i.lineTo(c.x,c.y)}i.closePath(),i.fillStyle=a,i.fill()}var Iu=[0,.05,.09,.26,.5,.78,.87,.97,1,.27,.36,.46,.53,.46,.09],ul=class{constructor(t){this.frame={},this.mesh=Array.from({length:ll+1},()=>Iu.map(()=>({}))),this.pins=Array.from({length:7},()=>({})),this.tint=Cu(t.color),this.shade=Cu(t.color,.76),this.edge=Cu(t.accent)}at(t,e,n,s){let r=this.frame,a=r.cos*t+r.sin*e;return wn(this.cam,this.f.x+a*this.cy-n*this.sy,this.f.y+r.cos*e-r.sin*t,this.f.z+a*this.sy+n*this.cy,this.w,this.h,s)}draw(t,e,n,s,r,a,o,c){this.cam=s,this.f=e,this.w=r,this.h=a;let l=kr(e,this.frame);this.sy=Math.sin(e.yaw||0),this.cy=Math.cos(e.yaw||0);let h=this.at(l.x,l.y,l.z,this.pins[6]);if(c&&s.pitch<.08&&h.d<.12||c&&s.pitch<-.15&&l.air>.92&&l.fold===0&&Math.abs(e.bank)<.31)return;let u=this.mesh,f=1-l.air,d=1.08*(1-B((l.air-.03)/.6)),g=Math.cos(d),x=Math.sin(d);for(let y=0;y<=ll;y++){let v=2*y/ll-1,w=v*v,S=Math.abs(v),A=Math.abs(Math.cos(Math.PI*3.5*v)),R=nt((e.flare||0)+.94*Math.sign(v)*(e.bank||0)),b=l.arc*w*(.69+.31*w),M=l.chord*(1-.115*w),C=.025*Math.sin(3.71*o+v*Math.PI),L=v*l.half+l.x,D=l.fold*(.56*Math.sin(5.8*v)+.3*Math.sin(17*v));for(let U=0;U<Iu.length;U++){let F=Iu[U];U>=9&&U<=12&&(F+=(U===9?.74:U===10?.56:U===11?.7:.56)*S);let z=R*B((F-.5)/.49)*(.32+.69*S)*l.air,W=(.106*Math.sin(Math.PI*Math.sqrt(F))+.025*(1-F)+.0025)*M*(.73+.29*A),N=-(U>=13?-1:1)*W+(.053+.03*A)*M*Math.sin(Math.PI*F),X=(1-l.fold)*(N-b+.115*M*(F-.37)-.54*z+C)+l.fold*.084*A,it=M*(F-.48)+.178*w*l.air-.109*z+D;this.at(L+f*.094*Math.sin(v*38+o*14+F*18),l.y+g*X+x*it,l.z-x*X+g*it,u[y][U])}}t.save();let m=nt(a/620,.52,2.4),_=l.sin*((s.x-e.x)*this.cy+(s.z-e.z)*this.sy)+(s.y-e.y)*l.cos>l.y;Qe(t,u,0,8,0,ll,this.tint);for(let y=0;y<7;y++){let v=y*4,w=v+4,S=u[v][4],A=u[w][4],R=t.createLinearGradient(S.x,S.y,A.x,A.y);R.addColorStop(0,this.shade),R.addColorStop(.52,this.tint),R.addColorStop(.92,this.tint),R.addColorStop(1,this.shade),Qe(t,u,0,8,v,w,R)}for(let y=0;y<2;y++)Qe(t,u,0,8,y?21:0,y?28:7,Es),Qe(t,u,0,8,y?23:1,y?27:5,this.tint),Qe(t,u,0,8,y?22:5,y?23:6,this.edge);Qe(t,u,0,1,0,28,Es),Qe(t,u,1,2,0,28,hl),Qe(t,u,6,7,0,28,Es),Qe(t,u,9,10,7,21,hl),Qe(t,u,11,12,9,19,this.edge),_&&(Qe(t,u,8,13,0,28,this.shade),Qe(t,u,13,14,0,28,this.tint),Qe(t,u,14,0,0,28,Es),Qe(t,u,9,10,7,21,hl),Qe(t,u,11,12,9,19,this.edge)),t.strokeStyle="rgba(45,38,52,.53)",t.lineWidth=.98*m,t.beginPath();for(let y=0;y<=28;y+=4){let v=u[y];Ru(t,v[0],v[4]),Ru(t,v[4],v[8])}t.stroke();for(let y=-1;y<=1;y+=2){let v=y<0?0:3,w=y<0?0:16,S=l.fold*l.fold,A=this.at(.16*y,.49-1.44*S,.042+.7*S,this.pins[v]),R=this.at(.28*y+.122*l.x,.44-1.27*S+.13*l.y,.024+.13*l.z+.58*S,this.pins[v+1]),b=this.at(y*.33,.81-.29*nt((e.flare||0)+y*(e.bank||0))-1.77*S,-.19+.97*S,this.pins[v+2]);c||(t.strokeStyle=Es,t.lineWidth=m*2.2,t.beginPath(),Ru(t,A,R),t.stroke());for(let M=0;M<3;M++){t.beginPath();for(let C=w;C<=w+12;C+=4){let L=M===2?b:R,D=u[C][2<<M];Math.min(L.d,D.d)<.1||(t.moveTo(L.x,L.y),t.quadraticCurveTo((L.x+D.x)*.5,(L.y+D.y)*.5+l.fold*a*.083,D.x,D.y))}t.strokeStyle=M===0?"rgba(29,42,58,.77)":M===1?"rgba(253,246,228,.67)":this.shade,t.lineWidth=m*.78,t.stroke()}}if(l.air<.625&&h.d>.13){let y=this.at(l.x+.16*Math.sin(3.9*o),l.y+.36,l.z+.41,this.pins[0]),v=.316*a*s.focal*nt(3*l.line)*(1-l.air*1.6)*(1-l.fold)/Math.max(.1,y.d);if(y.d>.25&&v>1){let w=t.createRadialGradient(-.31*v,-.45*v,.04*v,0,0,v);w.addColorStop(0,"rgba(255,249,234,.24)"),w.addColorStop(.46,"rgba(255,255,255,.06)"),w.addColorStop(1,"rgba(1,8,17,.48)"),t.translate(y.x,y.y),t.rotate(-.45+.13*Math.sin(o*3.9)),t.scale(.66,1);for(let S=0;S<8;S++)t.beginPath(),t.moveTo(0,0),t.arc(0,0,v,S*Math.PI*.25,(S+1)*Math.PI*.25),t.fillStyle=S%2?hl:Es,t.fill();t.beginPath(),t.arc(0,0,v,0,Math.PI*2),t.fillStyle=w,t.fill(),t.lineWidth=Math.max(.5,v*.052),t.strokeStyle=this.tint,t.stroke(),t.beginPath(),t.arc(0,0,v*.117,0,Math.PI*2),t.fillStyle=Es,t.fill(),t.stroke()}}t.restore()}};var b0=en.map((i,t)=>"wing-pilot-base-"+t+".webp"),Pu=i=>[Va[i],b0[i]],_0=8,fl=224,w0=2.38,a_=[.13,.36,.64,.84,1.02,1.14,1.25,1.37,1.48,1.63,1.89],o_=[0,.16,.33,.48,.73,1.25],M0=[0,.71,1.325],c_=[-.79,-.235,.345,.84,1.36];function dl(i,t){for(let e=1;e<i.length;e++)if(t<.5*(i[e-1]+i[e]))return e-1;return i.length-1}function Aa(i,t,e,n,s,r){i.drawImage(t,e%_0*fl+1,Math.floor(e/_0)*fl+1,fl-2,fl-2,n,s,r,r)}function l_(i,t,e,n,s,r){let a=Math.atan2(Math.sin(n.yaw-e.yaw),Math.cos(n.yaw-e.yaw));if(e.up>.5){if(e.grip<.54)return;let c=Math.min(s*1.16,r*1.03),l=B((-n.pitch-.18)/.92)*e.seat;if(l>.008){let u=.5*s-.5*c-nt(a*r*n.focal,-s*.4,s*.4),f=Math.min(1,l*(2.1-1.15*Math.abs(a)));Aa(i,t,46,u,r-c*(.44+f*.36),c)}let h=Math.min(s*.79,r*.994);for(let u=0;u<2;u++){let f=u*2-1,d=B((f*a+f*e.turn*.69+.55*e.sweep-.29)/.58);if(d<.005)continue;let g=u?s-h*(.68+.32*d):-h*.32*(1-d),x=r-h+.24*r*(.74-e.sweep)+.23*r*n.pitch;Aa(i,t,47+u,g,Math.max(r-h,x),h)}return}let o=Math.min(.61*s,.69*r);for(let c=0;c<2;c++){let l=c*2-1,h=B((e.sweep+.064*l*e.turn-.53)/.49),u=B((a*l-.48)/.67),f=Math.max(h,u);if(f<.005)continue;let d=(.563+.326*u)*f,g=c?s-o*d:o*(d-1),x=r+o*(.025-.41*f-.436*u)+r*nt(.18*(n.pitch-e.pitch),-.17,.094);Aa(i,t,44+c,g,x,o)}}function h_(i,t,e){let n=e.yaw-t.yaw,s=Math.atan2(Math.sin(n),Math.cos(n));return i.phase==="ready"?nt(Math.round(3-(s+.5)/.42),0,6):i.phase==="exit"?nt(Math.round(6+12*t.age/.85),7,17):i.phase==="opening"?18+dl(a_,t.age):i.phase==="canopy"?t.seat<.47?36:Math.abs(i.bank)>.32&&Math.abs(s)<.33?i.bank<0?42:43:nt(Math.round(32-(s+.081)/.38),29,35):i.phase==="landed"?36+dl(o_,t.age):i.phase==="crashed"&&t.up>.47?38:-1}function u_(i,t,e,n,s,r){let a=r.x-s.x,o=r.y-s.y,c=r.z-s.z,l=a*s.rx+o*s.ry+c*s.rz,h=-(a*s.fx+o*s.fy+c*s.fz),u=a*s.ux+o*s.uy+c*s.uz,f=Math.atan2(u,Math.hypot(l,h)),d=Math.atan2(Math.abs(l),h),g=dl(c_,f),x=dl(M0,d),m=M0[x]*(l<0?-1:1),p=Math.cos(m),_=Math.sin(m),y=s.rx*p+s.fx*_,v=s.ry*p+s.fy*_,w=s.rz*p+s.fz*_,S=Math.atan2(-(y*r.ux+v*r.uy+w*r.uz),y*r.rx+v*r.ry+w*r.rz),A=w0*n;i.save(),i.translate(e.x,e.y),i.rotate(S),m<0&&i.scale(-1,1),Aa(i,t,49+3*g+x,-.5*A,-.5*A,A),i.restore()}var Ea=class{constructor(t=0,e={}){this.kit=en[t]?t:0,this.assets=e,this.pose={},this.spot={},this.tip={},this.hands={left:{},right:{}},this.frame={pilot:this.hands},this.chute=new ul(en[this.kit])}eyeAt(t,e=t.time||0,n={}){return ws(t,Yi(t,e,this.pose),n)}draw(t,e,n,s,r,a=e.time||0,o=!1){let c=Yi(e,a,this.pose),l=this.assets[b0[this.kit]];if((c.open>0||e.phase==="opening"&&c.age>.087)&&this.chute.draw(t,e,c,n,s,r,a,o),o){l&&l_(t,l,c,n,s,r);return}let h=wn(n,e.x,e.phase==="crashed"?c.y:e.y,e.z,s,r,this.spot);if(h.d<.16)return;let u=r*n.focal/h.d,f=h_(e,c,n);if(f>=0&&l){let x=w0*u;t.save(),t.translate(h.x,h.y),t.rotate((f===42||f===43?0:c.bank)-n.bank),Aa(t,l,f,-.5*x,-.5*x,x),t.restore();return}let d=this.hands;Pi(c.yaw,c.pitch,c.bank,d),d.x=e.x,d.y=c.y,d.z=e.z;let g=n.yaw-c.yaw+.22;if(l&&(Math.cos(g)<.91||n.pitch>c.pitch+.085||n.pitch<c.pitch-.511)){u_(t,l,h,u,d,n);return}for(let x=-1;x<=1;x+=2){let m=Ha(e,x,a,this.tip),p=x<0?d.left:d.right;p.x=e.x+d.rx*m.x+d.ux*m.y-d.fx*m.z,p.y=c.y+d.ry*m.x+d.uy*m.y-d.fy*m.z,p.z=e.z+d.rz*m.x+d.uz*m.y-d.fz*m.z}this.frame.cam=n,zl(t,this.assets,e,this.kit,h.x,h.y,2.05*u,c.bank-n.bank,a,this.frame)}dispose(){this.assets=null}};var f_=[7835971,12026710,5145658,8358738,9673589,8561739,9926449,6783356];function Lu(i){return[i>>>16&255,i>>8&255,i&255]}function d_(i,t,e,n,s){let{sun:r,trees:a,snow:o,id:c}=n,l=Lu(n.stone),h=Lu(n.sunlight),u=Lu(f_[c]),f=c===3||c===1||c===6?[.49,.44,.61]:c===7?[.15,.284,.47]:[.412,.512,.632],{xyz:d,attrs:g}=t,x=d.length/3;for(let m=0;m<x;m++){let p=m*9,_=d[m*3],y=d[m*3+1],v=d[m*3+2],w=g[4*m]/127,S=g[4*m+1]/127,A=g[4*m+2]/127,R=(_-Sr)*.5|0,b=(Ss-v)*.5|0,M=(R|b)<0||R>=vn||b>=Ei?-4:(R+b*vn)*4,C=M<0?0:e[M+3]*.0022,L=M<0?0:e[M+2]*.0021,D=M<0?0:e[M+1]/255,U=M<0?0:e[M]*.0016,F=y<s,z=g[4*m+3]/127,W=nt((z-.23)*1.3)*Math.max(0,w*r[0]+S*r[1]+A*r[2]),N=B((S-.37)*1.87),X=B((y-o+50-Math.max(0,.83-S)*316)/170)*B((S-.25)*1.76),it=c===1?0:B((a-y+174)/263)*B((S-.47)*2.44);i[p]=_,i[p+1]=F?s:y,i[p+2]=v,i[p+3]=_*.032+v*.017-y*.021,i[p+4]=v*.027-_*.013+y*(c===1?.058:.039);let vt=.84+.13*N+.105*Math.cos(_*.0235+y*.027+v*.0127);for(let St=0;St<3;St++){let Rt=l[St]*(1-.27*N)+N*39,Xt=u[St]*(1.12-(St===0?1:.91)*C+L*(St===0?.33:-.28));Rt+=it*(Xt-Rt),Rt+=(248-Rt)*X,Rt+=D*(156-Rt)*.68,F&&(Rt=St===0?12:St===1?110:149);let Nt=f[St]*(.77+S*.23)+h[St]*.00333*W;i[p+St+5]=Math.min(250,Rt*vt*(Nt*(1-U))+(F?22:8))}i[p+8]=F?2:c===1?0:N}}function S0(i,t,e,n,s,r,a){let o=e.patches,c=i.memory,l=t(e.xyz.length*12),h=t(1089*i.point_size()),u=Tu.map(({layout:f,offsets:d})=>{let g=t(f.length*4);new Uint32Array(c.buffer,g,f.length).set(f);let x=t(d.length*4);return new Uint32Array(c.buffer,x,d.length).set(d),{addr:g,n:f.length,spans:x}});d_(new Float32Array(c.buffer,l,e.xyz.length*3),e,n,s,r),i.survey(l,o.length);for(let f of o)f.v=l+36*f.offset;a.indices=u,a.scratch=h}function p_(i,t){let e=t===Re,n=t===Ie,s=e?4:n?10:6,r=e?2:n?14:8,a=new Float32Array(i.length*9*s),o=new Uint32Array(i.length*3*r),c=ol(i,t),l=0,h=0;for(let u of i){let f=u.x,d=u.y,g=u.z,x=u.h,m=u.w,p=u.d,_=u.tile,y=(v,w,S,A,R,b,M,C,L=_)=>{a[l++]=v,a[l++]=w,a[l++]=S,a[l++]=A,a[l++]=R,a[l++]=b*u.light,a[l++]=M*u.light,a[l++]=C*u.light,a[l++]=L};if(e){let v=.25*(_%4)+.005,w=.005+.5*(1-(_>>2));y(f-m,d,g,v,w,156,170,172),y(f+m,d,g,v+.24,w,156,170,172),y(f+m,d+x,g+x*.238,v+.24,w+.49,304,323,312),y(f-m,d+x,g+x*.238,v,w+.49,304,323,312);for(let S of[0,1,2,0,2,3])o[h++]=S}else if(n){let v=x-u.roof+d,w=Math.max(1,Math.round(x/9)),S=0;for(let[A,R]of[[-m,p],[m,p],[m,-p],[-m,-p]])y(f+A,d,g+R,S++,0,146,153,191);S=0;for(let[A,R]of[[-m,p],[m,p],[m,-p],[-m,-p]])y(f+A,v,g+R,S++,w,237,211,189);y(f,d+x,g+p,.5,.5,253,150,112),y(f,d+x,g-p,2.5,.5,236,143,124);for(let A of[0,1,5,0,5,4,1,2,6,1,6,5,2,3,7,2,7,6,3,0,4,3,4,7,4,5,8,6,7,9,4,8,9,4,9,7,8,5,6,8,6,9])o[h++]=A}else{y(f,d,g,.5,0,91,97,102,0),y(f,d+x,g,.5,1,185,163,142,0),y(f-m,d+.45*x,g,0,.5,166,158,161,0),y(f+m,d+.55*x,g,1,.5,105,121,138,0),y(f,d+.6*x,g-p,.15,.21,143,137,133,0),y(f,d+.49*x,g+p,.72,.66,149,155,154,0);for(let v of[2,5,1,5,3,1,3,4,1,4,2,1,5,2,0,3,5,0,4,3,0,2,4,0])o[h++]=v}}for(let u of c)for(let f=0;f<u.count;f++){let d=(u.base+f)*r*3;for(let g=0;g<r*3;g++)o[d+g]+=s*f}return{a,ids:o,groups:c,stride:s,triangles:r}}function T0(i,t,e){let n=[];for(let s of[Re,Ie,Zi]){let{a:r,ids:a,groups:o,stride:c,triangles:l}=p_(e.filter(d=>d.type===s),s),h=t(r.byteLength),u=t(a.byteLength),f=t(Math.max(1,...o.map(d=>d.count*c))*i.point_size());new Float32Array(i.memory.buffer,h,r.length).set(r),new Uint32Array(i.memory.buffer,u,a.length).set(a);for(let d of o)d.v=h+d.base*c*36,d.ii=u+d.base*l*12,d.material=s===Re?1:s===Ie?3:0,d.scratch=f,d.elements=l*3*d.count,d.limit=s===Re?2140:s===Ie?3610:1150,n.push(d)}return n}function Du(i){return"#"+i.toString(16).padStart(6,"0")}var Uu=(i,t)=>typeof OffscreenCanvas<"u"?new OffscreenCanvas(i,t):Object.assign(document.createElement("canvas"),{width:i,height:t});async function A0(){let i=Uint8Array.from(atob("AGFzbQEAAAABMQdgAn9/AGAFfX19fX0Bf2AAAX9gBH9/f38AYAV/f39/fwBgA39/fwBgBn9/f39/fwADDAsAAQICAwQEBAUEBgQFAXABAQEFAwEAFAYJAX8BQYCAwAALB1YJBm1lbW9yeQIABnN1cnZleQAACG9jY2x1ZGVkAAEEYmFzZQACCnBvaW50X3NpemUAAwd0ZXh0dXJlAAQFYmVnaW4ABQZyZW5kZXIABgZyZWxpZWYACgrZRguLBAYCfwJ9BX8CfQN/CX1BACECQQAgADYCgIDAgABBACABQQAgAUGPBEkbIgM2AoSAwIAAAkAgA0UNAANAIAJBlAFsIgFBnIDAgABqIAAqAoAJIAAqAgAiBJNDAAAAP5QiBTgCACABQZCAwIAAaiIGIAUgBJI4AgAgAUGYgMCAAGogACoCCCAFkzgCACABQaSAwIAAaiEHQQAhCEEAIQlBACEKIAAqAgQiCyEMA0AgACAJQQN2QaDKAGwgCEEDcUGgAmxqaiENQQAhDiAAIApBA3RBGHFBJGxqIApBAXQiD0EYcUGkCWxqKgIEIgUhBANAIAUgDSAOaiIBQQRqKgIAIhCXIAFBKGoqAgAiEZcgAUHMAGoqAgAiEpcgAUHwAGoqAgAiE5cgAUGUAWoqAgAiFJcgAUG4AWoqAgAiFZcgAUHcAWoqAgAiFpcgAUGAAmoqAgAiF5cgAUGkAmoqAgAiGJchBSAEIBCWIBGWIBKWIBOWIBSWIBWWIBaWIBeWIBiWIQQgDkGkCWoiDkHE0wBHDQALIAcgD0ECdGoiASAEOAIAIAFBBGogBTgCACAIQQFqIQggCUECaiEJIAsgBZchCyAMIASWIQwgCkEBaiIKQRBHDQALIAYgCyAMk0MAAAA/lDgCECAGIAsgDJJDAAAAP5Q4AgQgAEGksgJqIQAgAkEBaiICIANHDQALCwvfBwoDfwp9AX8BfQF/BH0BfwN9DX8Be0EAIQUCQEEAKAKo4MSAACIGRQ0AQQAhBSACQQAoAqzgxIAAIgcqAgiTIQggASAHKgIEkyEJIAAgByoCAJMhCkEAKgK84MSAACELQQAqArjgxIAAIQwgBIwhDSADjCEOIAcqAiwhDyAHKgIoIRAgByoCJCERQQAoArTgxIAAIhKyIRNBACgCsODEgAAiFLIhFUMAAAAAIRZDAAAAACEXQwAAAAAhGEEAIRkDQCAQIAQgDSAZQQJxGyAJkiIClCARIAMgDiAZQQFxGyAKkiIBlJIgDyAOIAMgGUEESRsgCJIiAJSSIhpDAABIQl0NASAXIAsgByoCMEMAAIA/IBqVIhqUIhsgByoCHCAClCAHKgIYIAGUkiAHKgIgIACUkpSTIhyXIRcgFiAbIAcqAhAgApQgByoCDCABlJIgByoCFCAAlJKUIAySIgKXIRYgEyAcliETIBUgApYhFSAYIBqXIRggGUEBaiIZQQhHDQALQQEhHQJAIBP8ACIHQQIgB0ECShtBfmpBA3YiHiAX/ABBAmoiByASQX9qIBIgB0obQQhtIh9KDQAgGEMzM5M/lCECIBb8AEECaiIHIBRBf2ogFCAHShtBCG0iICAV/AAiB0ECIAdBAkobQX5qQQN2IiEgICAhShsgIWtBAWohIiAhQQN0ISMgBkECdCEkIBJBeGohJSAUQXhqISYgISAGIB5sakECdEHA4MSAAGohJ0EAIR1BACgCwODMgAAhKANAAkAgISAgSg0AICggHkEDdCIHICUgByAlSBsgFGxBAnRqISkgIyEFICchByAiIRIDQAJAIAcqAgAiASACYA0AICkgBSAmIAUgJkgbQQJ0aiIGKgIAIAJdDQQgByAG/QAAACAG/QAAEP3qASAGIBRBAnQiGWoiBv0AAAAgBv0AABD96gH96gEgBiAZaiIG/QAAACAG/QAAEP3qAf3qASAGIBlqIgb9AAAAIAb9AAAQ/eoB/eoBIAYgGWoiBv0AAAAgBv0AABD96gH96gEgBiAZaiIG/QAAACAG/QAAEP3qAf3qASAGIBlqIgb9AAAAIAb9AAAQ/eoB/eoBIAYgGWoiGf0AAAAgGf0AABD96gH96gEiKiAqICr9DQgJCgsMDQ4PAAECAwQFBgf96gEiKiAqICr9DQQFBgcAAQIDDA0ODwgJCgv96gH9HwAiATgCAAsgASACYEUNAyAFQQhqIQUgB0EEaiEHIBJBf2oiEg0ACwsgJyAkaiEnIB4gH04hHSAeIB9HIQcgHkEBaiEeIAcNAAsLIB1BAXEhBQsgBQsIAEGA48yAAAsEAEEwC5UCAwJ9An8CeyAAQThsIAFBA3RqIgFB1ODMgABqIAM2AgAgAUHQ4MyAAGogAjYCAAJAIABBAUoNACADRQ0AQzSAtztDZRniOyAAGyEEQwAABkNDAAAXQyAAGyEFIAMgA2wiAUEBIAFBAUsbIQZBACEHAkAgAUEESQ0AIAT9EyEIIAX9EyEJIAZBfHEiByEDIAIhAANAIAAgAP0AAgBBCP2tAf0M/wAAAP8AAAD/AAAA/wAAAP1O/fsBIAn95QEgCP3mAf0LAgAgAEEQaiEAIANBfGoiAw0ACyABIAdGDQELIAYgB2shAyACIAdBAnRqIQADQCAAIAAtAAGzIAWTIASUOAIAIABBBGohACADQX9qIgMNAAsLC+MBAQJ/QQAgAkEHakEIbSIFNgKo4MSAAEEAQQA2AujizIAAIANBB2pBCG0hBgJAAkACQCACQQhIDQAgA0EISA0AIAYgBWwiBUGBgAJJDQELQQBBADYCqODEgAAMAQtBwODEgABBACAFQQJ0/AsAC0EAIAA2AuzizIAAQQAgBDYCrODEgABBACABNgLA4MyAAEEAIAI2ArDgxIAAQQAgAzYCtODEgABBACACskMAAAA/lDgCuODEgABBACADskMAAAA/lDgCvODEgAAgAUEAIAIgA2xBAnQiAvwLACAAQQAgAvwLAAsnAEEAQQAoAvDizIAAQQFqNgLw4syAACAAIAEgAiADIAQQh4CAgAALnA4IDH8DfQN/AXsGfQF7BX0BeyOAgICAAEHwAGsiBSSAgICAAAJAIANFDQAgBUHoAGpBBGohBiAFQeAAakEEaiEHQQAhCANAIAJBCGooAgAiCUEwbCEKIAEgAkEEaigCACILQTBsaiEMAkAgASACKAIAIg1BMGxqIg4oAixBACgC8OLMgAAiD0YNACAOIAAgDUEkbGogBBCIgICAAAsgASAKaiEKAkAgDCgCLCAPRg0AIAwgACALQSRsaiAEEIiAgIAACwJAIAooAiwgD0YNACAKIAAgCUEkbGogBBCIgICAAAsCQCAMKAIoIgkgDigCKCILcSAKKAIoIg1xDQACQAJAIAQNAAJAIAkgC3IgDXJBAXEiEA0AIAoqAgQgDioCBCIRkyAMKgIAIA4qAgAiEpOUIAwqAgQgEZMgCioCACASk5RgDQMLAkAgDCoCJCIRQwAAgD9eIA4qAiQiEkMAAIA/XmogCioCJCITQwAAgD9eaiIUQQFNDQBBAiEUDAILAkAgFEUNAEEBIRQMAgsCQCARIBKSIBOSIhFDpptEPF9FDQBBACEUDAILQQFBAyARQ2Q7P0BgGyEUDAELIAkgC3IgDXJBAXEhECAOKgIk/AAhFAsCQCAQDQAgDiAMIAogBCAUEImAgIAADAELAkACQCALQQFxRQ0AIAUgDjYCaEEAIQsgBUHgAGohEEEBIRUgBiEWDAELIAUgDjYCYEEBIQtBACEVIAVB6ABqIRYgByEQCyAWIBAgCUEBcSIOGyAMNgIAIAVB6ABqIBUgDmoiDEECdGogBUHgAGogCyAOQQFzakECdGogDUEBcSIOGyAKNgIAAkAgDCAOakEBRw0AIAX9DLgeBT4AAAAAAAAAAAAAAAAiFyAFKAJgIgoqAgxDAACAPyAKKgIIlSIRlCAFKAJoIgwqAgwiGJNDuB4FPiAMKgIIIhmTIhogESAZk5UiEpQgGJIiG/0gASAKKgIQIBGUIAwqAhAiHJMgEpQgHJIiHf0gAv0LAjggBSAPNgJcIAVBADYCWCAFIAr9AAIYIAz9AAIYIh795QEgEv0T/eYBIB795AH9CwJIIAwqAgAhE0EAKgK44MSAACEfIAoqAgAhICAMKgIEISFBACoCvODEgAAhIiAKKgIEISMgBSAdQ2Mn9kCUOAJAIAUgG0NjJ/ZAlDgCPCAFQePO2IcENgI4IAUgIiAhICMgIpMgEZQgIZMgEpSSQ2Mn9kCUkjgCNCAFIB8gEyAgIB+TIBGUIBOTIBKUkkNjJ/ZAlJI4AjAgBSAXIBggBSgCZCIMKgIMQwAAgD8gDCoCCJUiEZQgGJMgGiARIBmTlSISlJIiGP0gASAcIAwqAhAgEZQgHJMgEpSSIhz9IAL9CwIIIAUgDzYCLCAFQQA2AiggBSAeIAz9AAIYIB795QEgEv0T/eYB/eQB/QsCGCAFICIgISAMKgIEICKTIBGUICGTIBKUkkNjJ/ZAlJI4AgQgBSAfIBMgDCoCACAfkyARlCATkyASlJJDYyf2QJSSOAIAIAVB487YhwQ2AgggBSAcQ2Mn9kCUOAIQIAUgGENjJ/ZAlDgCDCAFQTBqIAogDCAEIBQQiYCAgAAgBUEwaiAFIAwgBCAUEImAgIAADAELIAX9DLgeBT4AAAAAAAAAAAAAAAAiHiAFKAJgIgwqAgxDAACAPyAMKgIIlSIRlCIYIAUoAmgiCioCDCITk0O4HgU+IAoqAggiEpMgESASk5UiEpQgE5IiHP0gASAMKgIQIBGUIhkgCioCECITkyASlCATkiIa/SAC/QsCOCAFIA82AlwgBUEANgJYIAUgDP0AAhgiFyAK/QACGCIk/eUBIBL9E/3mASAk/eQB/QsCSCAKKgIAISFBACoCuODEgAAhEyAMKgIAIRsgCioCBCEiQQAqArzgxIAAIR8gDCoCBCEdIAUgGkNjJ/ZAlDgCQCAFIBxDYyf2QJQ4AjwgBUHjztiHBDYCOCAFIB8gIiAdIB+TIBGUIhwgIpMgEpSSQ2Mn9kCUkjgCNCAFIBMgISAbIBOTIBGUIiIgIZMgEpSSQ2Mn9kCUkjgCMCAFIB4gGCAFKAJsIgoqAgwiEpNDuB4FPiAKKgIIIiGTIBEgIZOVIhGUIBKSIhL9IAEgGSAKKgIQIiGTIBGUICGSIiH9IAL9CwIIIAUgDzYCLCAFQQA2AiggBSAXIAr9AAIYIh795QEgEf0T/eYBIB795AH9CwIYIAUgHyAcIAoqAgQiGJMgEZQgGJJDYyf2QJSSOAIEIAUgEyAiIAoqAgAiH5MgEZQgH5JDYyf2QJSSOAIAIAVB487YhwQ2AgggBSAhQ2Mn9kCUOAIQIAUgEkNjJ/ZAlDgCDCAFQTBqIAUgDCAEIBQQiYCAgAALIAJBDGohAiAIQQNqIgggA0kNAAsLIAVB8ABqJICAgIAAC4QFBAF/C30DfwJ7IABBACgC8OLMgAA2AixBACgCrODEgAAiAyoCLCEEIAMqAighBSADKgIkIQYgAyoCICEHIAMqAhwhCCADKgIYIQkgACADKgIQIAEqAgQgAyoCBJMiCpQgAyoCDCABKgIAIAMqAgCTIguUkiADKgIUIAEqAgggAyoCCJMiDJSSIAMqAjAiDZQiDjgCACAAIAggCpQgCSALlJIgByAMlJIgDYyUIgc4AgQgACAOQQAqArjgxIAAIgggBSAKlCAGIAuUkiAEIAyUkiIKjCILlF1BAXQgCkO4HgU+XSIPciAOIAggCpReQQJ0ciAHQQAqArzgxIAAIgUgCpReQQR0ciAHIAUgC5RdQQN0ciAKIAMqAjQiC0M9Cpc/lF5BBXRyNgIoQwAAAAAhBEMAAAAAQwAAgD9DAAAAACAKIAtD16OwP5SVIgtDAACAP15BAXEiEBsgC0MAAAAAXSIRGyIMIAwgCyAQGyARGyILQ1yPQr+UQ65H4T+SIAuUIQtD4XqUPiEMAkACQAJAIAJBfmoOAgEAAgsgASoCIEMAAIBBXQ0BQwrXIz8hDAsgAyoCOCAMlCEECyABKgIgIQYgA/1dAjwhEiAB/V0CFCETIAMqAkQhCSABKgIcIQwgAP0MAAAAAAAAAAAAAAAAAAAAACAK/SAAIAEqAgwiDf0gASABKgIQIASSIgT9IAL9CwIIIAAgEyASIBP95QEgC/0T/eYB/eQBIAwgCSAMkyALlJL9IAIgBv0gA/0LAhgCQCAPDQAgAEMAAIA/IAqVIgo4AgggACAEIAqUOAIQIAAgDSAKlDgCDCAAIAogB5QgBZI4AgQgACAKIA6UIAiSOAIACwuwHxEFfwF9A38BfQJ/CX0CewF9CXsBfwJ9AX8EfQR/AX0HfwF9AkBBACgCtODEgAAiBSAAIAEgACoCBCABKgIEXiIGGyIHIAIgByoCBCACKgIEXiIIGyIJKgIEIgpDAAAAv5KN/AAiCyAFIAtIGyIMIAIgByAIGyICIAEgACAGGyIBIAEqAgQgAioCBF4iBxsiDSoCBCIOQwAAAL+SjfwAIgBBACAAQQBKGyIPTA0AIAEgAiAHGyIQKgIAIhEgDSoCACISkyITIAogDpMiFJQgECoCBCIVIA6TIhYgCSoCACIXIBKTIhiUkyIZi0OuR2E9XQ0AIAn9AAIYIA39AAIYIhr95QEiG0MAAIA/IBmVIhwgE5T9EyId/eYBIBD9AAIYIBr95QEiHiAcIBiMlP0TIh/95gH95AEhICAJ/QACCCIhIA39AAIIIhr95QEiIiAd/eYBIBD9AAIIIiMgGv3lASIkIB/95gH95AEhJSAbIBwgFoyU/RMiH/3mASAeIBwgFJT9EyIb/eYB/eQBIR0gIiAf/eYBICQgG/3mAf3kASEeQwAAWEJDAAA0QkMAAKJCIANBA0YbIANBAUYbQQAoAqzgxIAAIgIqAjAgIyAa/eQBICH95AH9HwCUlSIcQwAA4D9eIBxDmplpQF5qIBxDMzPzQF5qIBxDAABoQV5qIBxDAADwQV5qIBxDAAB4Ql5qIQAgDyAMIBVDAAAAv5KN/AAiASAMIAFJGyAPIAFKGyEmIBggFJUhJwJAIAMNACAXIBGTIAogFZOVIShBBCAEQQFGIARBAkYiBhtBOGwgAEEDdCIBaiIHQdTgzIAAaigCACILQX9qIQMgB0HQ4MyAAGooAgAhKSALsiEUQwAAAD8gDpMhKkMAAAA/IBKTISsgEyAWlSEsQwAAgD8gAioCNCIKlSEXIApDZmYmP5QhLSAAQQQgAEEESRtBA3QiAEHE4syAAGooAgAiLkF/aiEvIAFBiOHMgABqKAIAITAgAEHA4syAAGooAgAhMSAuQQVssiEyQQAoAuzizIAAITNBACgCwODMgAAhNEEAKAKw4MSAACE1QQEhAQNAAkAgJiAMIAFBAXEiNhsiNyAPICYgNhsiOEwNAP0MAAAAAAAAAAAAAAAAAAAAACIhIDiyQwAAAD+SIgogDpMgJ5QgEpIiHP0gACAKIA0gECA2GyIBKgIEkyAsICggNhsiCpQgASoCAJIiE/0gASAhIBP9IAAgHP0gASAZQwAAAABeIgEbISIgISAnIAogARv9IAAgCiAnIAEb/SABISMgNSA4bCE5A0ACQCAi/QwAAAC/AAAAvwAAAL8AAAC//eQB/Wf9+AEiGv0bACIBQQAgAUEAShsiASA1IBr9GwEiACA1IABIGyIATg0AICAgKiA4spL9EyIa/eYBIB0gKyABs5L9EyIf/eYBIA39AAIY/eQB/eQBIRsgJSAa/eYBIB4gH/3mASAN/QACCP3kAf3kASEaIDUgOGwiByABaiECIAcgAGohByAzIAEgOWpBAnQiAWohACA0IAFqIQEDQAJAIBr9HwAiHCABKgIAXw0AICkgIUMAAIA/IByVIgogGv0fAZQiFiAUlP0gACAKIBr9HwKMlCIYIBSU/SAB/Wj9+AEiH/0bASADcSALbCAf/RsAIANxakECdCIIaigCACIJviETIAogF5QiEUMAAKC/lEMAAIA/kiIVQwAAAABdIQUCQAJAIARBA0YNACAJQQh2Qf8BcUGCf2qyQxe30TqUIBMgBhshEwwBCyAwIAhqKgIAIBOTQwAAgD9DAAAAACAb/R8DIjogOkMAAAAAXRsiOiA6QwAAgD9eG5QgE5IhEwtDAAAAACAVIAUbIRUCQCAGDQAgCkMAALBBYA0AIApDC7wyuZRDj8J1O5IgMSAvIBggMpSO/ABxIC5sQQJ0aiAvIBYgMpSO/ABxQQJ0ai0AAUHzfmqylCATkiETC0PNzEw9IBMgFZRDAACAP5IiEyATQ83MTD1dG/0TIBv95gH9+AEiHyAf/YUBIh8gH/1m/RsAIQUCQAJAIAogLV9FDQAgBUGAgIB4ciEFDAELIAVB////B3FDAAAAAEMAAIA/QwAAAABDPQo3QCARQz0KN0CUkyIKQwAAgD9eQQFxIgUbIApDAAAAAF0iCBsiEyATIAogBRsgCBtDAAB/Q5T8AEEYdHIhBQsgASAcOAIAIAAgBTYCAAsgAEEEaiEAIAFBBGohASAdIBv95AEhGyAeIBr95AEhGiACQQFqIgIgB0gNAAsLICIgI/3kASEiIDkgNWohOSA4QQFqIjggN0cNAAsLQQAhASA2DQAMAgsLAkAgA0EBRw0AIBcgEZMgCiAVk5UhOkMAAAA/IA6TIS1DAAAAPyASkyEyIBMgFpUhKkMAAIA/IAIqAjQiCpUhGCAKQ2ZmJj+UIREgAEEDdCIBQcThzIAAaigCACIGQX9qIQMgAUHA4cyAAGooAgAhCCAGsiITjCEUQQAoAuzizIAAITBBACgCwODMgAAhMUEAKAKw4MSAACEJIARBEEghC0EBIQEDQAJAICYgDCABQQFxIjUbIi4gDyAmIDUbIgRMDQD9DAAAAAAAAAAAAAAAAAAAAAAiISAEskMAAAA/kiIKIA6TICeUIBKSIhz9IAAgCiANIBAgNRsiASoCBJMgKiA6IDUbIgqUIAEqAgCSIhX9IAEgISAV/SAAIBz9IAEgGUMAAAAAXiIBGyEiICEgJyAKIAEb/SAAIAogJyABG/0gASEjIAkgBGwhLwNAAkAgIv0MAAAAvwAAAL8AAAC/AAAAv/3kAf1n/fgBIhr9GwAiAUEAIAFBAEobIgEgCSAa/RsBIgAgCSAASBsiAE4NACAgIC0gBLKS/RMiGv3mASAdIDIgAbOS/RMiH/3mASAN/QACGP3kAf3kASEbICUgGv3mASAeIB/95gEgDf0AAgj95AH95AEhGiAJIARsIgcgAWohAiAHIABqIQcgMCABIC9qQQJ0IgFqIQAgMSABaiEBA0ACQCAa/R8AIgogASoCAF8NACAIICFDAACAPyAKlSIcIBOUIBr9HwGU/SAAIBr9HwIgFJQgHJT9IAH9aP34ASIf/RsBIANxIAZsQQJ0aiAf/RsAIANxQQJ0aigCACIFQX9KDQBDAAAAACAcIBiUIhZDAACgv5RDAACAP5IiFSAVQwAAAABdGyEVAkACQCALDQBDAACAP0MAAAAAIAVBCHZB/wFxQfV+arJDWDm0PJQiFyAXQwAAAABdGyIXIBdDAACAP14bQ3sULj+UIAVB/wFxQYB/arJD0ETYOpSSIBWU/RP9DAAAdEMAAH9DAAB/QwAAAAAgG/3lAf3mASAb/eQBIR8MAQsgFUMnoIk7lP0TIAVB////B3H9Ef2JAf2pAf37Af3mAUMAAIA/IBWT/RP95AEgG/3mASEfCyAf/fgBIh8gH/2FASIfIB/9Zv0bACEFAkACQCAcIBFfRQ0AIAVBgICAeHIhBQwBCyAFQf///wdxQwAAAABDAACAP0MAAAAAQz0KN0AgFkM9CjdAlJMiHEMAAIA/XkEBcSIFGyAcQwAAAABdIikbIhUgFSAcIAUbICkbQwAAf0OU/ABBGHRyIQULIAEgCjgCACAAIAU2AgALIABBBGohACABQQRqIQEgHSAb/eQBIRsgHiAa/eQBIRogAkEBaiICIAdIDQALCyAiICP95AEhIiAvIAlqIS8gBEEBaiIEIC5HDQALC0EAIQEgNQ0ADAILCyADQQJGIgEgBEEPSnIhCCAXIBGTIAogFZOVITogA0EDRiAEQRBIcSEJQeABQagBIAEbIABBA3RqIgFB1ODMgABqKAIAIgZBf2ohCyAGQQJ1IgBBAyAEQQJ1a2whKSAAIARBA3FsIS8gAUHQ4MyAAGooAgAhBCAGsiIVjCEXQwAAAD8gDpMhLUMAAAA/IBKTITIgEyAWlSEqQwAAgD8gAioCNCIKlSEWIApDZmYmP5QhGEEAKALs4syAACE4QQAoAsDgzIAAITlBACgCsODEgAAhLkEBIQEDQAJAICYgDCABQQFxIjcbIjUgDyAmIDcbIjBMDQD9DAAAAAAAAAAAAAAAAAAAAAAiISAwskMAAAA/kiIKIA6TICeUIBKSIhz9IAAgCiANIBAgNxsiASoCBJMgKiA6IDcbIgqUIAEqAgCSIhP9IAEgISAT/SAAIBz9IAEgGUMAAAAAXiIBGyEiICEgJyAKIAEb/SAAIAogJyABG/0gASEjIC4gMGwhMQNAAkAgIv0MAAAAvwAAAL8AAAC/AAAAv/3kAf1n/fgBIhr9GwAiAUEAIAFBAEobIgEgLiAa/RsBIgAgLiAASBsiAE4NACAgIC0gMLKS/RMiGv3mASAdIDIgAbOS/RMiH/3mASAN/QACGP3kAf3kASEbICUgGv3mASAeIB/95gEgDf0AAgj95AH95AEhGiAuIDBsIgcgAWohAiAHIABqIQMgOCABIDFqQQJ0IgFqIQAgOSABaiEBA0ACQCAa/R8AIgogASoCAF8NAEMAAIA/IAqVIhwgGv0fApQhEyAcIBr9HwGUIRQCQAJAIAlFDQAgKSATjiATk0MQWHk+lEMIrHw+kiAVlPwAaiEHIC8gFCAUjpNDEFh5PpRD9P1UO5IgFZT8AGohBQwBCyAhIBQgFZT9IAAgEyAXlP0gAf1o/fgBIh/9GwEgC3EhByAf/RsAIAtxIQULQwAAAAAgHCAWlCIUQwAAoL+UQwAAgD+SIhMgE0MAAAAAXRshEyAEIAcgBmxBAnRqIAVBAnRqKAIAIQcCQAJAIAhFDQBDAACAP0MAAAAAIAdBCHZB/wFxQfV+arJDWDm0PJQiESARQwAAAABdGyIRIBFDAACAP14bQ3sULj+UIAdB/wFxQYB/arJD0ETYOpSSIBOU/RP9DAAAdEMAAH9DAAB/QwAAAAAgG/3lAf3mASAb/eQBIR8MAQsgE0M7x4A7lP0TIAdB////B3H9Ef2JAf2pAf37Af3mAUMAAIA/IBOT/RP95AEgG/3mASEfCyAf/fgBIh8gH/2FASIfIB/9Zv0bACEHAkACQCAcIBhfRQ0AIAdBgICAeHIhBwwBCyAHQf///wdxQwAAAABDAACAP0MAAAAAQz0KN0AgFEM9CjdAlJMiHEMAAIA/XkEBcSIHGyAcQwAAAABdIgUbIhMgEyAcIAcbIAUbQwAAf0OU/ABBGHRyIQcLIAEgCjgCACAAIAc2AgALIABBBGohACABQQRqIQEgHSAb/eQBIRsgHiAa/eQBIRogAkEBaiICIANIDQALCyAiICP95AEhIiAxIC5qITEgMEEBaiIwIDVHDQALC0EAIQEgNw0ACwsL4AMEAn8DfQN/An1BAEEAKALw4syAAEEBajYC8OLMgABBAEEAKALo4syAAEEBaiIGNgLo4syAACAAQQAoAoCAwIAAa0GksgJuIQcCQAJAAkAgBkEKSQ0AQQAoAqjgxIAARQ0AIAdBACgChIDAgABPDQAgB0GUAWwiB0GQgMCAAGoqAgAiCCAHQZSAwIAAaioCACAHQZiAwIAAaioCACIJIAdBnIDAgABqKgIAIgogB0GggMCAAGoqAgBDzcxMPZIQgYCAgAAhCwJAIANBmQNJDQAgCw0AIAVFDQIgB0GkgMCAAGohDCAKQwAAgD6UIQogBSEHA0BBASAHaCIGdEEAIAogBkEBdEEGcUF9arKUIAiSIAwgBkEDdGoiDUEEaioCACIOIA0qAgAiD5JDAAAAP5QgCSAKIAZBAXZBDnFBfWqylJMgCiAOIA+TQwAAAD+UQ83MTD2SEIGAgIAAGyAFcyEFIAdBf2ogB3EiBw0ACwsgCw0BCyAFRQ0AIAVB//8DRg0BA0AgACABIAIgBCAFaCIHQQJ0aigCACIGQQJ0aiAEIAUgB3ZBf3NoIAdqIgdBAnRqKAIAIAZrQQAQh4CAgABBfyAHdCAFcSIFDQALCw8LIAAgASACIANBABCHgICAAAs="),e=>e.charCodeAt(0)),{instance:t}=await WebAssembly.instantiate(i);return t.exports}var pl=class{constructor(t,e){this.canvas=t,this.g=t.getContext("2d",{alpha:!1,desynchronized:!0}),this.layer=Uu(1,1),this.ctx=this.layer.getContext("2d"),this.api=e,this.point={},this.projected={},this.items=[],this.mem=e.memory}init(t,e,n){let{api:s}=this,{info:r,world:a,shade:o,maps:c}=t;this.info=r,this.world=a,this.pilot=new Ea(e,n),this.leader=new Ea(1,n),this.lead={},this.smoke=Oa(),this.drift=new yr(r.id),this.fleck=Du(Yc[r.id]);let l=this.puff=Uu(32,32),h=l.getContext("2d"),u=h.createRadialGradient(16,16,0,16,16,16);u.addColorStop(0,"#ffde6b"),u.addColorStop(.55,"#ff913183"),u.addColorStop(1,"#ff481000"),h.fillStyle=u,h.fillRect(0,0,32,32),this.sky=t.sky,this.skyColor=Du(r.zenith),this.mist=Du(r.haze),this.horizon=[.492,.418,.441,.585,.545,.57,.401,.503][r.id],this.lights=r.sun,this.tint=r.id===7?"#c3e2ff":"#f9f5ff";let f=s.base(),d=y=>{let v=f;return f+=y+15&-16,f>s.memory.buffer.byteLength&&s.memory.grow(Math.ceil((f-s.memory.buffer.byteLength)/65536)),v},g=t.mesh||Ar(a.relief,o),x=rl(t);S0(s,d,g,t.photo,r,a.water,this),this.tiles=new Tr(g.patches,g.xyz,{orderOnly:!0}),this.objects=T0(s,d,t.features),this.bridges=i0(s,d,x);let m=Uu(1024,1024),p=m.getContext("2d",{willReadFrequently:!0});p.globalCompositeOperation="copy",p.imageSmoothingQuality="high";let _=0;for(let y of[0,1,4,5,3]){let v=c[y];for(let w=0;w<=6;w++){let S=1024>>w;p.drawImage(v,0,0,S,S);let A=d(S*S*4);new Uint8Array(s.memory.buffer,A,S*S*4).set(p.getImageData(0,0,S,S).data),s.texture(_,w,A,S)}_++}m.width=m.height=1,this.eye=d(72),this.color=f,this.w=this.h=0}resize(t,e){if(this.w===t&&this.h===e)return;this.w=this.canvas.width=this.layer.width=t,this.h=this.canvas.height=this.layer.height=e,this.depth=this.color+t*e*4;let n=this.depth+t*e*4,{mem:s}=this;n>s.buffer.byteLength&&s.grow(Math.ceil((n-s.buffer.byteLength)/65536)),this.view=new Float32Array(s.buffer,this.eye,18),this.z=new Float32Array(s.buffer,this.depth,t*e),this.frame=new ImageData(new Uint8ClampedArray(s.buffer,this.color,t*e*4),t,e)}backdrop(t,e){let n=this.w,s=this.h,r=this.g,a=t.focal*s,o=this.info.id,c=nt(t.pitch,-1.3,1.3),h=o===3||o===5?1.6:o===2?1.19:1.045,u=1/Math.max(.78,Math.cos(c)),f=Math.PI*a*u,d=a/h*u,g=this.horizon+.055*(e.y-this.world.lz.y)/this.world.site.drop,x=Math.atan2(Math.sin(t.yaw),Math.cos(t.yaw)),m=f*(.5+x/Math.PI),p=d*(1-g-h*c);r.fillStyle=t.pitch<-.5?this.mist:this.skyColor,r.fillRect(0,0,n,s),r.save(),r.translate(n*.5,s*.5),r.rotate(-t.bank),r.drawImage(this.sky,-m,-p,f+.5,d),r.scale(-1,1),m<Math.max(n,s)&&r.drawImage(this.sky,m,-p,f+.75,d),f-m<Math.max(n,s)&&r.drawImage(this.sky,m-f*2,-p,f+.75,d),r.scale(-1,1);let _=r.createLinearGradient(0,d*.57-p,0,d*.969-p);if(_.addColorStop(0,this.mist+"00"),_.addColorStop(1,this.mist),r.fillStyle=_,r.fillRect(-2*n,d*.57-p,n*4,s*3+d),p<.75*s){let y=r.createLinearGradient(0,-p,0,d*.152-p);y.addColorStop(0,this.skyColor),y.addColorStop(1,this.skyColor+"00"),r.fillStyle=y,r.fillRect(-n,-p-1,n*2,d*.154)}r.restore()}drawObjects(t,e,n=0,s=1/0){let{api:r}=this;for(let a of t){let o=a.x-e.x,c=a.y-e.y,l=a.z-e.z,h=Er(a,o,c,l);h<n||h>=s||h>a.limit||!al(a,e,o,c,l,0)||h>90&&r.occluded(a.x,a.y,a.z,Math.max(a.rx,a.rz)+.06,a.ry+.06)||r.render(a.v,a.scratch,a.ii,a.elements,a.material)}}draw(t,e,n,s,r,a,o){this.resize(n,s);let{g:c,api:l,view:h,tiles:u,info:f}=this;h[0]=e.x,h[1]=e.y,h[2]=e.z,h[3]=e.rx,h[4]=e.ry,h[5]=e.rz,h[6]=e.ux,h[7]=e.uy,h[8]=e.uz,h[9]=e.fx,h[10]=e.fy,h[11]=e.fz,h[12]=s*e.focal,h[13]=6150,h[14]=r,h[15]=f.haze>>>16,h[16]=f.haze>>8&255,h[17]=f.haze&255,u.refresh(e),l.begin(this.color,this.depth,n,s,this.eye),this.drawObjects(this.bridges,e,0,125);for(let g of u.order){if(!g.mask)continue;let x=this.indices[g.key];l.relief(g.v,this.scratch,x.addr,x.n,x.spans,g.mask)}this.drawObjects(this.bridges,e,125),this.drawObjects(this.objects,e),this.backdrop(e,t),this.ctx.putImageData(this.frame,0,0),c.drawImage(this.layer,0,0),this.paintLanding(t,e),this.drawDrift(t,e,r);let d=ka(this.track||this.world.guide,t,o,this.lead);d&&this.drawLeader(d,e,r),this.pilot.draw(c,t,e,n,s,r,a)}drawDrift(t,e,n){let{g:s,h:r,w:a,z:o,drift:c}=this,l=c.sample(t,e,n,r,a),h=c.points;if(l){s.save(),s.strokeStyle=this.fleck,s.lineCap="round";for(let u=0;u<l;u+=7){let f=h[u],d=h[u+1];if(o[(d|0)*a+(f|0)]*h[u+2]>1.001)continue;let g=h[u+3]*.37,x=h[u+4]*.37;s.globalAlpha=h[u+6]*.58,s.lineWidth=h[u+5],s.beginPath(),s.moveTo(f-g,d-x),s.lineTo(f+g,d+x),s.stroke()}s.restore()}}projectVisible(t,e){let n=wn(e,t.x,t.y,t.z,this.w,this.h,this.projected);if(n.d<1||n.x<0||n.x>=this.w||n.y<0||n.y>=this.h)return!1;let s=this.z[(n.y|0)*this.w+(n.x|0)];return s<=0||s*n.d<=1.001}drawLeader(t,e,n){let{g:s,w:r,h:a}=this,o=this.projected,c=Na(this.track||this.world.guide,t,this.smoke);for(let l=c-1;l>=0;l--){let h=this.smoke[l];if(!this.projectVisible(h,e))continue;let u=h.size*a*e.focal/o.d;s.globalAlpha=h.alpha*B((o.d-2)/6),s.drawImage(this.puff,o.x-u,o.y-u,2*u,2*u)}this.projectVisible(t,e)&&(s.globalAlpha=t.opacity,this.leader.draw(s,t,e,r,a,n,!1)),s.globalAlpha=1}paintLanding(t,e){let{lz:n}=this.world,s=this.w,r=this.h,a=this.g,o=wn(e,n.x,n.y+.088,n.z,s,r,this.projected);if(o.d<1||o.d>3850||o.x<-.5*s||o.x>s*1.5||o.y<-.7*r||o.y>1.6*r)return;let c=this.z[nt(o.y|0,0,r-1)*s+nt(o.x|0,0,s-1)];if(c>0&&1/c<o.d-22)return;let l=e.focal*r/o.d;a.save(),a.translate(o.x,o.y),a.rotate(-e.bank),a.scale(l,l*nt((e.y-n.y)/o.d,.02,1.25)),a.fillStyle="#ef5522",a.strokeStyle="#fff",a.lineWidth=2,a.beginPath(),a.arc(0,0,9,0,Math.PI*2),a.fill(),a.stroke(),a.beginPath(),a.arc(0,0,20,0,Math.PI*2),a.stroke(),a.fillStyle="#fff";for(let h=0;h<4;h++)a.fillRect(-1,45,2,16),a.rotate(Math.PI*.5);a.restore()}dispose(){this.pilot?.dispose(),this.leader?.dispose(),this.layer.width=1,this.world=null}};/*!
fflate - fast JavaScript compression/decompression
<https://101arrowz.github.io/fflate>
Licensed under MIT. https://github.com/101arrowz/fflate/blob/master/LICENSE
version 0.8.2
*/var yn=Uint8Array,Rr=Uint16Array,m_=Int32Array,E0=new yn([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0,0,0,0]),C0=new yn([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,0,0]),g_=new yn([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]),R0=function(i,t){for(var e=new Rr(31),n=0;n<31;++n)e[n]=t+=1<<i[n-1];for(var s=new m_(e[30]),n=1;n<30;++n)for(var r=e[n];r<e[n+1];++r)s[r]=r-e[n]<<5|n;return{b:e,r:s}},I0=R0(E0,2),P0=I0.b,x_=I0.r;P0[28]=258,x_[258]=28;var L0=R0(C0,0),v_=L0.b,_E=L0.r,ku=new Rr(32768);for(ce=0;ce<32768;++ce)Ci=(ce&43690)>>1|(ce&21845)<<1,Ci=(Ci&52428)>>2|(Ci&13107)<<2,Ci=(Ci&61680)>>4|(Ci&3855)<<4,ku[ce]=((Ci&65280)>>8|(Ci&255)<<8)>>1;var Ci,ce,Ca=(function(i,t,e){for(var n=i.length,s=0,r=new Rr(t);s<n;++s)i[s]&&++r[i[s]-1];var a=new Rr(t);for(s=1;s<t;++s)a[s]=a[s-1]+r[s-1]<<1;var o;if(e){o=new Rr(1<<t);var c=15-t;for(s=0;s<n;++s)if(i[s])for(var l=s<<4|i[s],h=t-i[s],u=a[i[s]-1]++<<h,f=u|(1<<h)-1;u<=f;++u)o[ku[u]>>c]=l}else for(o=new Rr(n),s=0;s<n;++s)i[s]&&(o[s]=ku[a[i[s]-1]++]>>15-i[s]);return o}),Ra=new yn(288);for(ce=0;ce<144;++ce)Ra[ce]=8;var ce;for(ce=144;ce<256;++ce)Ra[ce]=9;var ce;for(ce=256;ce<280;++ce)Ra[ce]=7;var ce;for(ce=280;ce<288;++ce)Ra[ce]=8;var ce,D0=new yn(32);for(ce=0;ce<32;++ce)D0[ce]=5;var ce;var y_=Ca(Ra,9,1);var __=Ca(D0,5,1),zu=function(i){for(var t=i[0],e=1;e<i.length;++e)i[e]>t&&(t=i[e]);return t},Gn=function(i,t,e){var n=t/8|0;return(i[n]|i[n+1]<<8)>>(t&7)&e},Fu=function(i,t){var e=t/8|0;return(i[e]|i[e+1]<<8|i[e+2]<<16)>>(t&7)},M_=function(i){return(i+7)/8|0},b_=function(i,t,e){return(t==null||t<0)&&(t=0),(e==null||e>i.length)&&(e=i.length),new yn(i.subarray(t,e))};var w_=["unexpected EOF","invalid block type","invalid length/literal","invalid distance","stream finished","no stream handler",,"no callback","invalid UTF-8 data","extra field too long","date not in range 1980-2099","filename too long","stream finishing","invalid zip data"],Wn=function(i,t,e){var n=new Error(t||w_[i]);if(n.code=i,Error.captureStackTrace&&Error.captureStackTrace(n,Wn),!e)throw n;return n},S_=function(i,t,e,n){var s=i.length,r=n?n.length:0;if(!s||t.f&&!t.l)return e||new yn(0);var a=!e,o=a||t.i!=2,c=t.i;a&&(e=new yn(s*3));var l=function(dt){var xt=e.length;if(dt>xt){var I=new yn(Math.max(xt*2,dt));I.set(e),e=I}},h=t.f||0,u=t.p||0,f=t.b||0,d=t.l,g=t.d,x=t.m,m=t.n,p=s*8;do{if(!d){h=Gn(i,u,1);var _=Gn(i,u+1,3);if(u+=3,_)if(_==1)d=y_,g=__,x=9,m=5;else if(_==2){var S=Gn(i,u,31)+257,A=Gn(i,u+10,15)+4,R=S+Gn(i,u+5,31)+1;u+=14;for(var b=new yn(R),M=new yn(19),C=0;C<A;++C)M[g_[C]]=Gn(i,u+C*3,7);u+=A*3;for(var L=zu(M),D=(1<<L)-1,U=Ca(M,L,1),C=0;C<R;){var F=U[Gn(i,u,D)];u+=F&15;var y=F>>4;if(y<16)b[C++]=y;else{var z=0,W=0;for(y==16?(W=3+Gn(i,u,3),u+=2,z=b[C-1]):y==17?(W=3+Gn(i,u,7),u+=3):y==18&&(W=11+Gn(i,u,127),u+=7);W--;)b[C++]=z}}var N=b.subarray(0,S),X=b.subarray(S);x=zu(N),m=zu(X),d=Ca(N,x,1),g=Ca(X,m,1)}else Wn(1);else{var y=M_(u)+4,v=i[y-4]|i[y-3]<<8,w=y+v;if(w>s){c&&Wn(0);break}o&&l(f+v),e.set(i.subarray(y,w),f),t.b=f+=v,t.p=u=w*8,t.f=h;continue}if(u>p){c&&Wn(0);break}}o&&l(f+131072);for(var it=(1<<x)-1,vt=(1<<m)-1,St=u;;St=u){var z=d[Fu(i,u)&it],Rt=z>>4;if(u+=z&15,u>p){c&&Wn(0);break}if(z||Wn(2),Rt<256)e[f++]=Rt;else if(Rt==256){St=u,d=null;break}else{var Xt=Rt-254;if(Rt>264){var C=Rt-257,Nt=E0[C];Xt=Gn(i,u,(1<<Nt)-1)+P0[C],u+=Nt}var $=g[Fu(i,u)&vt],rt=$>>4;$||Wn(3),u+=$&15;var X=v_[rt];if(rt>3){var Nt=C0[rt];X+=Fu(i,u)&(1<<Nt)-1,u+=Nt}if(u>p){c&&Wn(0);break}o&&l(f+131072);var q=f+Xt;if(f<X){var Q=r-X,st=Math.min(X,q);for(Q+f<0&&Wn(3);f<st;++f)e[f]=n[Q+f]}for(;f<q;++f)e[f]=e[f-X]}}t.l=d,t.p=St,t.b=f,t.f=h,d&&(h=1,t.m=x,t.d=g,t.n=m)}while(!h);return f!=e.length&&a?b_(e,0,f):e.subarray(0,f)};var T_=new yn(0);var A_=function(i){(i[0]!=31||i[1]!=139||i[2]!=8)&&Wn(6,"invalid gzip data");var t=i[3],e=10;t&4&&(e+=(i[10]|i[11]<<8)+2);for(var n=(t>>3&1)+(t>>4&1);n>0;n-=!i[e++]);return e+(t&2)},E_=function(i){var t=i.length;return(i[t-4]|i[t-3]<<8|i[t-2]<<16|i[t-1]<<24)>>>0};function U0(i,t){var e=A_(i);return e+8>i.length&&Wn(6,"invalid gzip data"),S_(i.subarray(e,-8),{i:2},t&&t.out||new yn(E_(i)),t&&t.dictionary)}var C_=typeof TextDecoder<"u"&&new TextDecoder,R_=0;try{C_.decode(T_,{stream:!0}),R_=1}catch{}var Cs=new Map;function z0(i,t){for(let e of Cs.keys())e!==i&&!nl.includes(e)&&!t.includes(e)&&Cs.delete(e)}function ml(i){if(!Cs.has(i)){let t=new Promise((e,n)=>{let s=new Image;s.decoding="async",s.onload=async()=>{s.decode&&await s.decode().catch(()=>{}),e(s)},s.onerror=()=>{Cs.get(i)===t&&Cs.delete(i),n(Error("Could not load "+i))},s.src=Hn(i)});Cs.set(i,t)}return Cs.get(i)}async function I_(i){if(globalThis.packed?.[i]){let e=atob(globalThis.packed[i].split(",")[1]),n=new Uint8Array(e.length);for(let s=0;s<e.length;s++)n[s]=e.charCodeAt(s);return n}let t=await fetch(Hn(i));if(!t.ok)throw Error("Site data "+t.status);return new Uint8Array(await t.arrayBuffer())}async function F0(i){let t=await I_(e0(i)),e;if(t[0]===87)e=t;else if(typeof DecompressionStream=="function"){let o=new Blob([t]).stream().pipeThrough(new DecompressionStream("gzip"));e=new Uint8Array(await new Response(o).arrayBuffer())}else e=U0(t);let{dem:n,shade:s,guide:r}=Gf(e,i),a=to(new Ns(i),new Ws(n));return a.guide=r,{world:a,shade:s}}function k0(i,t,e){let n=Pn[i],s=to(new Ns(i),new Ws(t)),r=Ar(s.relief,e),{features:a,paths:o}=xu(s,e),c=vu(s,a,o,n);return{world:s,features:a,mesh:r,photo:c,info:n}}function N0(i){let t=new Array(i.length/10);for(let e=0,n=0;e<i.length;e+=10,n++)t[n]={type:i[e],x:i[e+1],y:i[e+2],z:i[e+3],w:i[e+4],h:i[e+5],d:i[e+6],tile:i[e+7],roof:i[e+8],light:i[e+9]};return t}var O0=[{side:1,mark:46,begin:1859,target:2059,goal:21.6,base:12.8,h0:1859,tgt:50.3},{side:1,mark:38.5,begin:1487,target:1648,goal:-9.25,base:-15.8,h0:1527,tgt:42},{side:-1,mark:53.25,begin:2098,target:2250,goal:21.5,base:26.9,h0:489,tgt:56.7},{side:-1,mark:55.25,begin:2240,target:2495,goal:-34.8,key:-30.9,base:-16.9,h0:1196,tgt:60.9,limit:2.55},{side:1,mark:53.75,begin:2209,target:2339,goal:9.1,base:5.4,h0:2209,tgt:56.5},{side:1,mark:44,begin:1631,target:1830,goal:-13.25,key:-14.5,base:-24.3,h0:532,tgt:48.5},{side:-1,mark:42,begin:1589,target:1748,goal:7.2,base:15.4,h0:1688,tgt:45.7},{side:1,mark:47,begin:1845,target:2058,goal:-11.6,key:-13,base:-22.5,h0:1541,tgt:51.75}],Ia={side:-1,mark:35.5,begin:1369,target:1659,goal:.15,base:9.8,h0:2033,tgt:41.7},Nu={...Ia,mark:36.5,begin:1415,h0:2017},Ir={side:1,mark:42,begin:1672,target:2059,goal:21.25,base:-12.4,h0:1925,tgt:50.3,limit:3.8},P_=[7,1.5,7,7,7,1.5,2.4,7];function B0(i,t,e=!1){let n=-i.vz;if(i.phase!=="flight"||i.passes!==i.world.spans.length||Math.abs(i.time+(i.z+t.begin)/n-t.mark)>.55||Math.abs(i.z+t.begin)>(e?68:2)||n<39||n>49||i.vy<-21||i.vy>-12||Math.abs(i.bank)>.08||Math.abs(i.yaw)>(t===Ir?.075:.045)||Math.abs(i.vx)>(t===Ir?2.8:1.1))return!1;let s=i.x+i.vx*(t.target+i.z)/n,r=i.y+i.vy*(t.begin+i.z)/n;if(t===Ir){let a=i.x+i.vx*(t.begin+i.z)/n;return i.vx<-.45&&a>=-6.5&&a<=5&&Math.abs(r-t.h0)<8}return Math.abs(s-t.base)<=2&&r<=t.h0+7&&r>=t.h0-(P_[i.world.theme]??2)}function V0(i,t,e){let n=Math.max(0,(e.target+i.z)/Math.max(-i.vz,10)),s=t.left===null&&t.x!==0,r=t.x+(s?Math.sign(t.x)*Math.min(.119,1-Math.abs(t.x)):0),a=1.36*i.bank+.1*i.rollRate+2.95*r*(.75+.25*Math.abs(r));return i.x+i.vx*n+a*Math.max(n-.24,0)}function L_(i,t,e,n,s=0){let r=t.left===null&&t.x!==0&&e.key!==void 0?e.key:e.goal,a=e===Ia?Math.max(0,Math.abs(t.x)-.37)*8:e===Nu?Math.max(0,Math.abs(t.x)-.43)*5:e===Ir?Math.max(0,Math.abs(t.x)-.35)*16+s:0;return e.side*(V0(i,t,e)-r)+a>=0||i.time-n>=(e.limit||1.9)}var gl=class{constructor(){this.reset()}reset(){this.start=this.released=this.last=null,this.done=this.used=!1,this.current=null,this.correction=0,this.remaining=0}update(t,e){let n=O0[t.world.theme];if(!n||!e||!t.assist||t.phase!=="flight"||t.stalled)return"";if(this.last!==null&&t.time<this.last&&this.reset(),!this.current){if(n===O0[0]&&-t.z<Ia.begin-68)return this.last=t.time,"";let o=e.options?.sensitivity>1?Nu:Ia;this.current=t.world.theme===0&&(e.analog??e.touched)&&-t.z<o.begin?o:n}if(this.done&&(this.current===Ia||this.current===Nu)){let o=this.used?Ir:n;this.reset(),this.current=o}let s=this.current,r=this.last;if(this.last=t.time,this.done)return"";let a=s.begin+t.z;if(a>68)return"";if(a>0)return a>-t.vz*1.28||!B0(t,s,!0)||Math.abs(e.x)+Math.abs(e.y)>.12?"":(this.remaining=nt(a/(-t.vz*1.28)),"bank");if(this.start===null){if(r===null||t.time-r>.15||a<Math.min(-2,t.vz*(t.time-r)-.1)||!B0(t,s,!0)||Math.abs(e.x)+Math.abs(e.y)>.15)return this.done=!0,"";this.start=t.time,s===Ir&&(this.correction=Math.max(0,-t.vx-2.15)*12)}if(this.released===null){let o=e.x*s.side;if(o>.04&&(this.used=!0),o<-.1||Math.abs(e.y)>.17||Math.abs(t.yaw)>.165||L_(t,e,s,this.start,this.correction)||this.used&&o<.02){if(!this.used)return this.done=!0,"";this.released=t.time}else return this.remaining=nt(Math.min(1-(t.time-this.start)/(s.limit||1.9),(s.goal-V0(t,e,s))/(s.goal-s.base))),s.side<0?"left":"right"}return this.remaining=0,t.time-this.released<.85?"release":(this.done=!0,"")}};var D_=["x","y","z","vx","vy","vz","yaw","tuck","flare","brake","bank","rollRate","time","aoa","suitLift","suitDrag"];function H0(i,t){let e=i.world,n=e.lz;if(i.phase!=="canopy"||i.clearance<2.5||i.y>n.y+190||i.y<n.y-10||(i.x-n.x)**2+(i.z-n.z)**2>530**2)return!1;let s=t.state??(t.state={phase:"canopy",opening:1,wind:{}});for(let u of D_)s[u]=i[u];let r=i.y-i.clearance+1;for(let u=0;u<270&&(e.wind(s.x,s.y,s.z,s.time,s.wind),Ja(s),$a(s,0,0),s.x+=(s.vx+.5*s.ax*oe)*oe,s.y+=(s.vy+.5*s.ay*oe)*oe,s.z+=(s.vz+.5*s.az*oe)*oe,s.vx+=s.ax*oe,s.vy+=s.ay*oe,s.vz+=s.az*oe,s.time+=oe,s.y-r<3&&u%8===0&&(r=e.height(s.x,s.z)+1),!(s.y<=r));u++);let a=Math.sin(s.airYaw),o=Math.cos(s.airYaw),c=1/Math.tan(zr);for(let u=0;u<24&&s.y>r;u++){let f=Ff(s.y),d=s.y-r;e.wind(s.x,s.y,s.z,s.time,s.wind);let g=Math.min(2,d/(f-s.wind.y));if(s.x+=(a*c*f+s.wind.x)*g,s.y+=(s.wind.y-f)*g,s.z+=(-o*c*f+s.wind.z)*g,s.time+=g,r=e.height(s.x,s.z)+1,Math.abs(s.y-r)<.005)break}if(Math.abs(r-1-n.y)>19||Math.abs(s.y-r)>3||e.wet(s.x,s.z))return!1;t.x=s.x,t.z=s.z,t.y=r-1;let l=n.x-s.x,h=n.z-s.z;return t.error=Math.hypot(l,h),!0}var U_=[297,254,304,272,292,256,310,269];function G0(i){let t=i.world,e=t.lz;if(i.phase!=="flight"||i.autoDeploy||i.clearance<80||i.y-e.y<90||i.y-e.y>155||Math.abs(i.bank)>.34||i.vy<=-24||i.vy>=0)return!1;let n=e.x-i.x,s=e.z-i.z,r=Math.hypot(n,s);return r<U_[t.theme]&&r>120&&i.horizontal>0&&n*i.vx+s*i.vz>.9*r*i.horizontal}var z_={vault:"M2 20V7h20v13h-3v-3a7 7 0 0 0-14 0v3zM1.5 4h21M12 7v3M5 7l2 4.5M19 7l-2 4.5",skim:"M2 4h6l3 4 11-5-5 9-4.5 2L9 12l-7 3zM2 21l6-4 5 2 9-5",precision:"M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M2 12h5m10 0h5M12 2v5m0 10v5M10 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0",rewind:"M12 5v14L3 12zm9 0v14l-9-7z",ahead:"M3 5v14l9-7zm9 0v14l9-7z",formation:"M1 10l6-2 4-5h2l4 5 6 2-7 2-4-3-4 3-7-2zM1 19l5-4 5 4H1m12 0 5-4 5 4H13",guide:"M3 18V5q4-2 9 .2 5-2.2 9-.2v13q-4-1.8-9 .5Q7 16.2 3 18ZM12 5v13M6 9h3m6 0h3",sound:"M11 4 5 9H2v6h3l6 5zM15 8c2.5 2 2.5 6 0 8M18 5c4.5 4 4.5 10 0 14",muted:"M11 4 5 9H2v6h3l6 5zM16 9l6 6m0-6-6 6",settings:"M9.6 4.4 10.4 2h3.2l.8 2.4 2.7 1.5 2.5-.5 1.7 2.8-1.7 1.9v3.8l1.7 1.9-1.7 2.8-2.5-.5-2.7 1.5-.8 2.4h-3.2l-.8-2.4-2.7-1.5-2.5.5-1.7-2.8 1.7-1.9v-3.8L2.7 8.2l1.7-2.8 2.5.5zM15.5 12a3.5 3.5 0 1 0-7 0 3.5 3.5 0 0 0 7 0",expand:"M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5",collapse:"M3 8h5V3m8 0v5h5M3 16h5v5m8 0v-5h5",back:"M11 4 3 12l8 8M3 12h18",arrow:"M14 5l7 7-7 7M3 12h18",right:"M9 5l7 7-7 7",close:"M5 5l14 14M19 5 5 19",suit:"M8 3 2 6v8l5-3v10l5-4 5 4V11l5 3V6l-6-3c-.6 4-7.4 4-8 0ZM12 7v10",book:"M4 6a3 3 0 0 1 3-3h13v14H7a3 3 0 0 0-3 3ZM4 18q0 3 3 3h13M9 7h7m-7 4h4",mountain:"M2 19 9 5l4 7 3-5 6 12zM6.2 10.6 9 13l2.8-2.4",pilot:"M6 18C1 9 6 3 12 3s11 6 6 15l-6 3zM4 9h16l-3 5H7z",perspective:"M12 2 1.8 7.7 12 13.6l10.2-5.9ZM2 12l10 6 10-6M2 16l10 6 10-6",camera:"M8 6l2-3h4l2 3h4q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V8q0-2 2-2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0",hud:"M3 9V4h5M21 9V4h-5M3 15v5h5m13-5v5h-5M7 12h3m4 0h3m-5 3v-1",agl:"M12 3v14m-4-9 4-5 4 5m-8 5 4 4 4-4M3 21h18",descend:"M12 3v17m-7-7 7 7 7-7",chute:"M2 12a10 10 0 1 1 20 0q-3-2-6.5 0-3.5-2-7 0Q5 10 2 12Zm0 0 10 9 10-9M8.5 12q-.3-7 3.5-10 3.8 3 3.5 10L12 21z",wind:"M3 8h10a3 3 0 1 0-3-3M2 12h18a2 2 0 1 0-2-2M4 16h10a3 3 0 1 1-3 3",launch:"M3 8l7-2 11-4-4 12-2 7-4-8-8-5Zm8 5L21 2",retry:"M3 4v6h6M3.5 10a9 9 0 1 1 .5 6",home:"M3 10 12 3l9 7v11h-6v-7H9v7H3Z",check:"M3 12l6 6L21 5",landmark:"M12 22Q4 14 4 9a8 8 0 1 1 16 0q0 5-8 13ZM12 6a3 3 0 1 0 0 6 3 3 0 0 0 0-6",globe:"M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0Zm0 0h20M12 2a15 15 0 0 0 0 20 15 15 0 0 0 0-20Z",watch:"M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM10 10l5 2.6-5 2.6z",compass:"M2 12a10 10 0 1 1 20 0 10 10 0 1 1-20 0ZM8 16l2.1-6L16 8l-2.1 6z",hand:"M4 12q-1-2 1-2l3 2V5a1.5 1.5 0 0 1 3 0V3a1.5 1.5 0 0 1 3 0v2a1.5 1.5 0 0 1 3 0v3a1.5 1.5 0 0 1 3 0v6q0 7-7 7t-9-9Z"},W0={wing:"M0 4h8l4 6 4-6h8l-3 4h-4l-5 10L7 8H3zM3 10h3l2 4H6zm18 0h-3l-2 4h2zM12 3a2 2 0 1 0 0 4 2 2 0 1 0 0-4Z",pause:"M5 3h5v18H5zm9 0h5v18h-5z",play:"M5 2l16 10L5 22z",direction:"m12 1 9 21-9-5-9 5Z"};function Me(i){return'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" '+(W0[i]?'fill="currentColor"':'fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"')+'><path d="'+(W0[i]||z_[i]||"")+'"/></svg>'}function X0(i){for(let t of i.querySelectorAll("[data-icon]"))t.innerHTML=Me(t.dataset.icon)}var et=i=>document.getElementById(i),$i=i=>Math.round(i).toLocaleString("en-US"),q0=i=>String(i).padStart(2,"0"),ri=i=>q0(Math.floor(i/60))+":"+q0(Math.floor(i%60)),Ri=i=>i>=1e3?(i/1e3).toFixed(2)+" km":Math.round(i)+" m",Y0=i=>(i*180/Math.PI%360+360)%360,Be=(i,t)=>{i.hidden===t&&(i.hidden=!t)},be=(i,t)=>{let e=et(i),n=String(t);e.textContent!==n&&(e.textContent=n)};function F_(i,t){i.style.transform="rotate("+t.toFixed(1)+"deg)"}function Pa(i,t,e=!0,n=!1){let r=["\uC544\uCE58 "+Bl(i)+"\uD68C","\uADFC\uC811 "+ns(i)+" m","\uCC29\uB959 "+Za+" m"];return'<div class="ribbons'+(e?"":" tiny")+(n?" ace":"")+'" aria-label="\uB3C4\uC804 '+Dr(t)+' / 3">'+["vault","skim","precision"].map((a,o)=>'<div class="'+(t&1<<o?"won":"")+'"><i>'+Me(a)+"</i>"+(e?r[o]:"")+"</div>").join("")+"</div>"}var Z0={exit:"",flight:"",stall:"\uC2E4\uC18D  \xB7  \uC2A4\uD2F1\uC744 \uC911\uB9BD\uC73C\uB85C",recover:"\uAE30\uB958 \uD68C\uBCF5",deploy:"\uB099\uD558\uC0B0 \uC804\uAC1C",canopy:"\uC88C\uC6B0\uB85C \uCC29\uC9C0 \uC9C0\uC810 \uC870\uC815",crash:"",landed:""},xl=class{constructor(){this.p={},this.gatePoint={},this.prediction={},this.projected={},this.fp={},this.movement={},this.bankCue=new gl,this.time=0,this.message="",this.stamp=0,this.stalled=!1}notify(t,e=1.7,n=""){let s=et("beacon");s.hidden=!t,s.textContent=t,s.className=n,this.message=t,this.time=t?e:0}reset(t,e,n,s){this.notify(""),this.stamp=0;let r=is(t.theme);this.lastBest=r.speed,this.flareTip=!1,this.lastChance=!1,this.stalled=!1,this.lastPhase="",et("hud").dataset.phase=n==="ready"?"ready":"exit",et("hud").classList.remove("low"),this.world=t,this.cadence=0,this.input=s,this.sync(e),et("takeoff").hidden=n!=="ready",et("deploy").hidden=!0,this.markerVisible=!1,this.readyToOpen=!1,this.bankCue.reset(),this.stickHelp="",et("nudge").hidden=et("split").hidden=!0,this.lastZ=null,this.redoUntil=0,this.redoTime=null,this.nextForecast=-1,this.hasForecast=!1,this.pullPrompt=!1;let a=n==="ready";for(let l of["another","nav-gate","fpm","guide-stick","pace","proximity","prediction","drift"])et(l).hidden=!0;et("guide").hidden=!a||!t.guide,et("ghost").hidden=!a||!this.best,et("section").hidden=!t.spans?.length,et("goals").hidden=!a||!e.challenges,a&&(et("arch-best").hidden=!r.speed,r.speed&&be("arch-best","\uCD5C\uACE0 "+Math.round(this.lastBest*3.6)+" km/h"),et("goals").innerHTML=Pa(t.theme,r.mask,!0,r.perfect)),et("skim-limit").textContent=" / "+ns(t.theme)+" m",et("aim").hidden=!0,et("way").hidden=!0,et("tape").hidden=n!=="replay",et("edge-name").textContent=t.site.name,et("edge-alt").textContent=$i(t.site.altitude)+" m";let o=t.wind(0,t.exit.y,-174,0);et("edge-wind").innerHTML=Me("wind")+Math.hypot(o.x,o.z).toFixed(1)+" m/s";let c=n==="replay";et("pause").innerHTML=Me(c?"close":"pause"),et("pause").setAttribute("aria-label",c?"\uB9AC\uD50C\uB808\uC774 \uB2EB\uAE30":"\uC77C\uC2DC\uC815\uC9C0"),be("velocity",0),be("timer","00:00"),be("clearance",1),be("sink","0"),be("msl",$i(t.exit.y)),be("glide","\u2013"),et("meter").textContent=""}showTrack(t,e){this.best=t,this.chasing=!!t&&e,et("ghost").setAttribute("aria-pressed",String(this.chasing)),et("ghost").hidden=!t||et("guide").hidden,et("split").hidden=!0,t&&be("ghost-name","\uB0B4 \uAE30\uB85D \xB7 "+Ri(t.near))}sync(t){if(et("hud").dataset.view=t.first?"first":"quarter",et("hud").classList.toggle("clean",!t.hud),et("camera").setAttribute("aria-label",t.first?"\uCFFC\uD130\uBDF0\uB85C \uC804\uD658":"1\uC778\uCE6D\uC73C\uB85C \uC804\uD658"),et("camera").innerHTML=Me(t.first?"perspective":"pilot"),et("toggle").setAttribute("aria-pressed",String(t.hud)),et("meter").hidden=!t.fps,et("guide").setAttribute("aria-pressed",String(t.guide&&!this.chasing)),be("wingman",t.guide||this.chasing?"\uC120\uB3C4 \uBE44\uD589":"\uB2E8\uB3C5 \uBE44\uD589"),this.input){et("goals").hidden=!t.challenges;let e=this.input.touched?"\uC67C\uCABD \uC2A4\uD2F1":"\uBC29\uD5A5\uD0A4",n=et("launch-actions").classList.contains("approach")&&this.world?this.world.site.name+" \xB7":e;be("launch-tip",n+(t.reverse?" \uC544\uB798\uB85C \uAE09\uAC15\uD558 \xB7 \uC704\uB85C \uC0C1\uC2B9":" \uC704\uB85C \uAE09\uAC15\uD558 \xB7 \uC544\uB798\uB85C \uC0C1\uC2B9"))}if(this.stickHelp=null,!t.hud||!t.challenges)for(let e of["another","nav-gate","fpm","guide-stick","proximity","prediction","drift","nudge","split"])et(e).hidden=!0}event(t,e){if(t.type==="pass"&&e?.challenges&&e.hud){let n=t.total>1?" "+t.passes+" / "+t.total:"",s=this.lastBest>0&&t.speed>=this.lastBest+.28?"  \xB7  \uCD5C\uACE0 \uAE30\uB85D":"";this.notify("\uC544\uCE58 \uD1B5\uACFC"+n+"  \xB7  "+Math.round(t.speed*3.6)+" km/h"+s,2,"pass")}else t.type==="goal"&&e?.hud&&!(this.time>0&&this.message?.startsWith("\uC544\uCE58 \uD1B5\uACFC"))?this.notify("\uADFC\uC811 \uBE44\uD589 "+t.length+" m \uB2EC\uC131",1.65,"pass"):t.type==="record"&&e?.hud&&this.time<=0?this.notify("\uADFC\uC811 \uBE44\uD589 \uAC1C\uC778 \uAE30\uB85D \uB3CC\uD30C",1.5,"pass"):t.type==="line"&&e?.hud&&this.time<=0&&t.gap?this.notify((t.side<0?"\uC67C\uCABD":"\uC624\uB978\uCABD")+" \uADFC\uC811 \uBE44\uD589  \xB7  "+t.gap.toFixed(1)+" m",1.35,"calm"):t.type==="line"&&e?.hud&&this.time<=0&&t.length>=95?this.notify("\uC5F0\uC18D \uADFC\uC811 \uBE44\uD589  "+Math.round(t.length)+" m",1.25,"calm"):t.type==="deploy"&&t.auto?this.notify("\uB099\uD558\uC0B0 \uC790\uB3D9 \uC804\uAC1C",1.85):Z0[t.type]&&this.notify(Z0[t.type],t.type==="canopy"?2.8:1.75,t.type==="stall"?"warn":"")}update(t,e,n,s,r,a,o){let c=a==="replay",l=t.phase==="ready",h=this.world.lz;if(this.time>0&&(this.time-=s)<=0&&(et("beacon").hidden=!0),l)return;if(Be(et("pace"),a==="flying"&&t.phase==="canopy"&&t.clearance>24),n.hud&&n.challenges&&a!=="benchmark"&&e&&this.challenge(t,e,n,c,o),!c&&t.phase==="flight"&&t.clearance>10&&t.y-h.y<260&&!this.lastChance&&(this.lastChance=!0,this.readyToOpen=!!t.passes&&t.clearance>160&&t.vertical<23&&(n.guide||this.chasing),this.notify(n.autoDeploy?"\uD3C9\uC9C0\uC5D0\uC11C \uB099\uD558\uC0B0 \uC790\uB3D9 \uC804\uAC1C":this.readyToOpen?"\uB099\uD558\uC0B0 \uC804\uAC1C \uC900\uBE44":"\uB099\uD558\uC0B0\uC744 \uC804\uAC1C\uD558\uC138\uC694",2.7,n.autoDeploy?"":"warn")),!c&&!this.pullPrompt&&!n.autoDeploy&&t.phase==="flight"&&(n.guide||this.chasing)&&n.hud&&(G0(t)||this.readyToOpen&&(t.clearance<108||t.vertical>25))&&(this.pullPrompt=!0,this.notify("\uC9C0\uAE08 \uB099\uD558\uC0B0 \uC804\uAC1C",1.25,"pass")),!c&&t.phase==="canopy"&&t.clearance<12&&!this.flareTip&&(this.flareTip=!0,this.notify(n.reverse?"\uC704\uB85C \uBC00\uC5B4 \uAC10\uC18D":"\uC544\uB798\uB85C \uB2F9\uACA8 \uAC10\uC18D",2.4,"calm")),t.phase!==this.lastPhase&&(et("hud").dataset.phase=t.phase,et("deploy").hidden=c||t.phase!=="flight",this.lastPhase=t.phase),o-this.stamp>63||this.stamp===0){if(et("deploy").classList.toggle("now",!n.autoDeploy&&(this.pullPrompt||t.y-h.y<(this.readyToOpen?110:225))),this.stamp=o,!n.hud)return;let m=Math.max(0,t.clearance);be("velocity",Math.round(t.v*3.6)),be("clearance",m<10?m.toFixed(1):$i(m)),be("sink",Math.abs(t.vertical).toFixed(1)),et("vsi").classList.toggle("up",t.vertical<-.2),be("glide",t.vertical>.8?Math.min(t.glide,99).toFixed(1):"\u2013"),be("msl",$i(t.y)),be("timer",ri(t.time)),et("hud").classList.toggle("low",m<20);let p=Y0(t.yaw);be("bearing",String(Math.round(p)%360).padStart(3,"0")+"\xB0"),et("ticks").style.transform="translate3d("+(-p%30*2-13)+"px,0,0)"}if(!n.hud||!e)return;if(!(t.opening>.35||t.y-h.y<315)){this.markerVisible&&(Be(et("aim"),!1),Be(et("way"),!1),this.markerVisible=!1);return}this.markerVisible=!0;let f=wn(e,h.x,h.y+2,h.z,innerWidth,innerHeight,this.p),d=f.d>2&&f.x>38&&f.x<innerWidth-38&&f.y>89&&f.y<innerHeight-36&&t.clearance>13,g=Math.hypot(h.x-t.x,h.z-t.z);Be(et("aim"),d),d&&(et("aim").style.transform="translate3d("+f.x.toFixed(1)+"px,"+f.y.toFixed(1)+"px,0)",be("range",Ri(g)));let x=!d&&g>35&&t.clearance>10;if(Be(et("way"),x),x){let m=et("way"),p=Ri(g);m.lastElementChild.textContent!==p&&(m.lastElementChild.textContent=p),F_(m.firstElementChild,Y0(Math.atan2(h.x-t.x,t.z-h.z)-e.yaw))}}approach(t,e){let n=this.prediction;if(t.time>=this.nextForecast&&(this.nextForecast=t.time+.14,this.hasForecast=H0(t,n),this.hasForecast)){let a=n.error<=Za;et("drift").classList.toggle("inside",a),et("prediction").classList.toggle("inside",a),be("miss",Math.round(n.error)+" m")}if(Be(et("drift"),this.hasForecast),!this.hasForecast){Be(et("prediction"),!1);return}let s=wn(e,n.x,n.y+.4,n.z,innerWidth,innerHeight,this.projected),r=s.d>1&&s.x>12&&s.x<innerWidth-12&&s.y>70&&s.y<innerHeight-35;Be(et("prediction"),r),r&&(et("prediction").style.transform="translate3d("+s.x.toFixed(1)+"px,"+s.y.toFixed(1)+"px,0)")}challenge(t,e,n,s,r){!s&&t.phase==="canopy"&&t.phaseTime>.35?this.approach(t,e):(Be(et("prediction"),!1),Be(et("drift"),!1));let a=t.phase==="flight"&&t.time>2;if(!s&&a&&this.lastZ!==null&&t.z<this.lastZ&&this.lastZ-t.z<18)for(let m of t.world.spans??[]){let p=m.z-m.depth*.5-2;this.lastZ<=p||t.z>p||t.passMask&1<<m.id||t.y<m.y||Math.abs(t.x-m.x)>m.half+20||(this.redoTime=nt(Ll[t.world.theme][m.id][0]-3,t.time-9,t.time-5),this.redoUntil=t.time+3.6)}this.lastZ=t.z;let o=a&&!s&&t.time<this.redoUntil;Be(et("another"),o),o&&(et("another").lastElementChild.style.transform="scaleX("+((this.redoUntil-t.time)/3.6).toFixed(3)+")");let c=a?Rf(t):null,l=c?t.z-c.z:1/0,h=a&&!s&&l<465&&l>75,u=et("nav-gate");if(h){let m=wn(e,c.x,c.y-15,c.z,innerWidth,innerHeight,this.gatePoint),p=m.d>5&&m.x>30&&m.x<innerWidth-30&&m.y>95&&m.y<innerHeight-80;Be(u,p),p&&(u.style.transform="translate3d("+m.x.toFixed(1)+"px,"+m.y.toFixed(1)+"px,0)",u.style.opacity=String(nt((l-75)/80)),(this.stamp===0||r-this.stamp>63)&&be("arch-dist",Math.round(l/5)*5+" m"))}else Be(u,!1);if(a&&l<395&&l>9&&!s){let m=l/Math.max(.01,-t.vz),p=wn(e,t.x+t.vx*m,t.y+t.vy*m,c.z,innerWidth,innerHeight,this.fp),_=p.d>3&&p.x>15&&p.x<innerWidth-15&&p.y>58&&p.y<innerHeight-55;Be(et("fpm"),_),_&&(et("fpm").style.transform="translate3d("+p.x.toFixed(1)+"px,"+p.y.toFixed(1)+"px,0)")}else Be(et("fpm"),!1);let d=a&&!s;if(Be(et("proximity"),d),d&&(!this.stamp||r-this.stamp>63)){let m=t.terrainDistance<=10;et("proximity").classList.toggle("active",m);let p=nt(t.nearDistance/ns(t.world.theme));et("proximity").classList.toggle("complete",p>=1),et("gap-bar").firstElementChild.style.transform="scaleX("+p.toFixed(3)+")";let _=t.terrainSide<-.62?"\u2190 ":t.terrainSide>.62?"\u2192 ":"";if(be("slip-tag",m?_+t.terrainDistance.toFixed(1)+" m":"\uADFC\uC811"),be("skimmed",Math.floor(t.nearDistance)),Be(et("split"),this.chasing),this.chasing){let y=Math.round(t.nearDistance-wf(this.best,t.time));be("difference",(y>0?"+":"")+y+" m"),et("split").classList.toggle("ahead",y>=0)}}let g="",x=0;if(!s&&a&&n.guide&&!this.chasing&&t.world.guide&&Math.abs(t.yaw)<.35){let m=sf(t.world,t.time,this.movement);m&&Math.abs(t.x-m.x)<28&&Math.abs(t.y-m.y)<32&&Math.abs(t.z-m.z)<25?(g=m.action,x=m.remaining):m||(g=this.bankCue.update(t,this.input),x=this.bankCue.remaining)}if(g!==this.stickHelp){this.stickHelp=g,et("guide-stick").hidden=!g;let m=g==="left"||g==="right";et("nudge").hidden=!m,m&&(et("nudge").dataset.side=g);let p=this.input?.analog??this.input?.touched,_={ready:"\uAE09\uAC15\uD558 \uC900\uBE44",up:"\uB05D\uAE4C\uC9C0 \uBC00\uAE30",down:"\uB05D\uAE4C\uC9C0 \uB2F9\uAE30\uAE30",release:"\uB193\uAE30",bank:p?"\uC2A4\uD2F1 \uC808\uBC18\uB9CC":"\uC9E7\uAC8C \uC120\uD68C",left:p?"\uC67C\uCABD \uC808\uBC18\uB9CC":"\uC67C\uCABD \uC9E7\uAC8C",right:p?"\uC624\uB978\uCABD \uC808\uBC18\uB9CC":"\uC624\uB978\uCABD \uC9E7\uAC8C"};g&&(et("guide-stick").dataset.action=n.reverse&&["down","up"].includes(g)?g==="up"?"down":"up":g,be("move-advice",_[et("guide-stick").dataset.action]))}g&&(et("cue-time").style.transform="scaleX("+x.toFixed(3)+")")}stats(t,e){if(et("meter").hidden||e-this.cadence<500)return;this.cadence=e;let n=t.summary();n.count>5&&be("meter",n.hz.toFixed(1)+" FPS \xB7 P95 "+n.p95.toFixed(1)+" ms")}};var Ou=()=>new Promise(requestAnimationFrame),vl="",Bu=()=>{let i=document.createElement("canvas");return i.id="scene",i.setAttribute("aria-label","3D \uC719\uC288\uD2B8 \uBE44\uD589"),et("world").replaceChildren(i),i};async function k_(i){let t={};for(let[e,n]of Object.entries(i))t[e]=await createImageBitmap(n);return t}var yl=class{constructor(t){this.engine=null,this.error=t,this.gen=0,this.scenery=-1,this.clock=new Os,this.follow=new Cr,this.eye={},this.pose={},this.stats={},this.received=0,this.pending=null,this.delay=0,this.revision=0}resize(){this.w=innerWidth,this.h=innerHeight,this.aspect=this.w/this.h,this.viewport?.resize(this.w,this.h),this.scale=Math.min(devicePixelRatio||1,2,Math.sqrt(1048576/(this.w*this.h))),this.pw=Math.round(this.w*this.scale),this.ph=Math.round(this.h*this.scale)}init(){if(!this.engine){if(vl!=="cpu"&&vl!=="local"){let t=Bu(),e={powerPreference:"high-performance",alpha:!1,antialias:!0,depth:!0,stencil:!1},n=t.getContext("webgl2",e);if(n){let s=n.getExtension("WEBGL_debug_renderer_info"),r=s?n.getParameter(s.UNMASKED_RENDERER_WEBGL):"";!/swiftshader|llvmpipe|softpipe|lavapipe|software rasterizer|microsoft basic render/i.test(r)||vl==="gpu"?(this.viewport=new cl(t,o=>{t===this.canvas&&this.viewport&&this.onLost(o)}),this.canvas=t,this.engine="webgl"):n.getExtension("WEBGL_lose_context")?.loseContext()}}if(this.viewport||(this.canvas=Bu(),this.engine=vl!=="local"&&typeof Worker<"u"&&typeof OffscreenCanvas<"u"&&typeof createImageBitmap=="function"?"worker":"local",this.engine==="worker"&&(this.mail=this.canvas.getContext("bitmaprenderer",{alpha:!1}),this.mail||(this.blit=this.canvas.getContext("2d",{alpha:!1})))),typeof Worker<"u"&&this.engine!=="local")try{this.workerUrl=URL.createObjectURL(new Blob([`(()=>{var K=(s,t=0,n=1)=>Math.max(t,Math.min(n,s)),Y=(s,t,n)=>s+(t-s)*n,g=s=>(s=K(s),s*s*(3-2*s));function bt(s){return()=>(s=Math.imul(s,1664525)+1013904223>>>0)/4294967296}var Rn=Math.PI*2;function kt(s,t,n,e,o,r,c,i,f,h,a,l=3){return{id:s,style:t,x:n,z:-e,y:o,depth:r,top:c,half:i,radius:f,pier:h,rise:a,count:l,angle:0}}var B1=[[kt(0,"stone",9,984,2172,7,3.9,142,36,9,30)],[kt(0,"rock",-15,960,1715,20,11,154,34,19,40)],[kt(0,"steel",18,560,1036,12,7,148,39,7,30)],[kt(0,"steel",-12,1200,1564,14.5,6,155,23,6,24,5)],[kt(0,"rock",19,1080,2619,20,10.2,162,35,21,32)],[kt(0,"rock",-10,760,844,18,10,171,39,19,45)],[kt(0,"stone",0,600,2053,8.8,5.4,138,31,11,24),kt(1,"steel",19,1080,1876,11,6,142,22,7,21,5)],[kt(0,"rock",-24,1240,1755,16,9,165,36,17,37)]];function jt(s){return B1[s.theme]||[]}function St(s,t){return s.y+s.top+(s.style==="rock"?1.75*Math.sin(t*.093+.8)+1.31*Math.sin(t*.157-1.1)+2.95*Math.sin(t*.042-.35):0)}var r0=.38,gt=.85,It=32;function Yt(s,t,n){let e=Math.PI*(n/It-.5),o=Math.sin(e),r=Math.cos(e),c=t*(s.radius*2+s.pier)+s.radius*o,i=s.y-s.rise*(1-r);if(s.style==="rock"&&n>0&&n<It){let f=s.z*.039+t*2.41,h=t?1:.56,a=Math.sin(f+e*3)+.47*Math.sin(f*3-e*8);c+=r*r*h*(t?4.25:4.6*o)*a;let l=Math.sin(f*2+n*.76)+.47*Math.cos(n*1.9-f),u=t?3.4+Math.sin(f)*3.75:0;i+=r*(h*(t?1:o)*2.7*l-u)}return{u:c,y:i}}var q1=[[-55,1978,24,26,1291,11,1],[24,2056,18,27,1345,9,2],[-56,2146,20,24,1329,8,2],[-41,2234,22,23,1181,10,1],[14,2250,10,23,1336,11,2],[-55,2330,16,26,1232,9,1],[42,2440,17,24,1192,10,1],[-57,2472,15,23,1213,9,2],[36,2538,23,24,1138,11,1],[-13,2638,31,25,1012,8,1]];function $0(s,t,n,e,o){let r=bt(92912),c=[],i=t.length;function f(a,l,u,x,d,b,y=0){let m=-l,z=s.ground(a,m);for(let p=-1;p<2;p+=2)for(let w=-1;w<2;w+=2)z=Math.min(z,s.ground(a+p*u,m+w*x));z-=3;let M=d-z;if(!(M<10||z<s.water-2)){if(c.push({x:a,n:l,w:u,d:x}),e(o,a,z,m,u,M,x,b),y){let p=2.8+5*r();e(o,a,d-.15,m,u*.48,p,x*.56,1),y>1&&(e(o,a,d+p-.16,m,u*.32,2.8,x*.33,b),e(o,a+(a>0?u:-u),z,m,u*.23,M*.68,x*.86,b===11?8:11))}n.push([a-u-5,m-x-6,a+u+5,m-x-6,9],[a-u-5,m+x+6,a-u-5,m-x-6,9])}}for(let a of q1)f(...a);for(let a=-5;a<=5;a++){let l=61*a-14;for(let u=0;u<12;u++){let x=1982+u*68;if(Math.abs(a)<=1||r()<.19)continue;let d=s.ground(l,-x)+30+r()**1.5*(281-12*u);f(l,x,17+r()*7,18+r()*7,d,8+Math.floor(r()*4),r()<.47?1:0)}}for(let a=0;a<12;a++){let l=1951+a*68;n.push([-366,-l,352,-l,11.6])}for(let a=-5;a<5;a++){let l=61*a+16.5;n.push([l,-1951,l,-2699,10])}let h=0;for(let a=0;a<t.length;a++){let l=t[a];a<i&&l.y<s.lz.y+80&&l.z<-1925&&l.z>-2770&&Math.abs(l.x)<365&&c.some(u=>Math.abs(u.x-l.x)<u.w+l.w+2&&Math.abs(u.n+l.z)<u.d+l.d+2)||(t[h++]=l)}t.length=h}var V1=[["peak",12048626,1461900,[-.86,.75,-.31],12103590,16773594,2150,2630],["wing-canyon",15510915,4274539,[-.83,.36,-.52],13528651,16763529,1300,4900],["wing-fjord",11918054,2253728,[.74,.63,-.58],9013650,16773844,1e3,1390],["newyork",16169902,7821223,[.63,.34,-.69],11506309,16759941,1830,2690],["himalaya",12049395,1071006,[-.86,.79,.18],11838617,16773339,2150,2090],["sydney",12969194,2258356,[-.73,.86,-.24],13473645,16773069,1310,2600],["wing-maple",15382943,3230329,[.78,.42,-.31],9602419,16761221,2030,2590],["night",3431310,597058,[.49,.54,-.84],8166081,8043263,1040,1390]],i0=V1.map(([s,t,n,e,o,r,c,i],f)=>({id:f,sky:s+".webp",preview:"wing-site-"+f+".webp",haze:t,zenith:n,sun:e.map(h=>h/Math.hypot(...e)),stone:o,sunlight:r,trees:c,snow:i}));var Jt=15,t1=.48,a0=["x","y","z","pitch","bank","yaw","tuck","flare","opening","brake","v","clearance","phaseTime","g"],n1=[64,8,8,1e4,1e4,1e4,3e4,3e4,3e4,3e4,256,16,250,1024],Z1=["exit","flight","opening","canopy","landed"],dt=a0.length+1;function K1(s,t,n){let e=K(t*Jt,0,s.length/dt-1),o=Math.floor(e)*dt,r=Math.min(s.length-dt,o+dt),c=e-Math.floor(e);n.time=t,n.phase=Z1[s[o]];for(let i=0;i<a0.length;i++)n[a0[i]]=a0[i]==="phaseTime"&&s[o]!==s[r]?s[o+1+i]/n1[i]+c/Jt:Y(s[o+1+i],s[r+1+i],c)/n1[i];return n}function s1(s,t,n,e){if(!s||!n||t.phase==="ready"||t.phase==="crashed"||t.phase==="landed"||t.time+t1>=s.length/(Jt*dt))return null;K1(s,t.time+t1,e);let o=e.x-t.x,r=e.y-t.y,c=e.z-t.z,i=Math.sqrt(o*o+r*r+c*c),f=e.opening>.15?9:2.4;return e.opacity=g((i-f)/Math.max(1,f))*(1-g((i-140)/95))*(1-g((e.time-(s.length/(Jt*dt)-2))/1.5)),e.opacity>.005?e:null}var c0=26;function o1(s,t,n){if(!t||t.time<1.7||t.phase!=="flight")return 0;let e=g((t.time-1.7)/1.6)*t.opacity;for(let o=0;o<c0;o++){let r=o/(c0-1),c=t.time-r*.32,i=K(c*Jt,0,s.length/dt-1),f=i|0,h=f*dt,a=Math.min(s.length-dt,h+dt),l=i-f,u=c*4.5+o*.35,x=Math.sin(u*.68+c*5.45)*r,d=Y(s[h+5],s[a+5],l)/1e4,b=Y(s[h+6],s[a+6],l)/1e4,y=Y(s[h+4],s[a+4],l)/1e4,m=.49+.05*Math.sin(u)+.62*x,z=.94+.35*r,M=n[o];M.x=Y(s[h+1],s[a+1],l)/64+m*Math.cos(d)-z*Math.sin(b),M.y=Y(s[h+2],s[a+2],l)/8-m*Math.sin(d)-z*Math.sin(y)+.61*r+.38*Math.sin(1.67*u)*r,M.z=Y(s[h+3],s[a+3],l)/8+z*Math.cos(y),M.size=(.115+r*.62)*(.96+.16*Math.sin(u*1.94)),M.alpha=e*(.4+.13*Math.sin(u*1.1))*(1-g(r))*.54}return c0}var e1=()=>Array.from({length:c0},()=>({}));var rt=32,tt=rt+1,i1=tt*tt,a1=526,X1=-8192,Q1=-4096,Y1=16384;function J1(){let s=[];function t(e,o,r){let c=Math.max(0,Math.abs(e+r*.5)-r*.5),i=o+r;if(c<16&&i>-12&&o<30&&r>8||c<48&&i>-16&&o<64&&r>16||c<128&&i>-32&&o<160&&r>32||c<240&&i>-96&&o<320&&r>64||c<448&&i>-128&&o<2048&&r>128||c<832&&i>-256&&o<2816&&r>256||c<1800&&i>-768&&o<4608&&r>512||c<3328&&i>-1024&&o<5632&&r>1024||r>2048){let h=r*.5;return{x:e+h,z:o+h,c:[t(e,o,h),t(e+h,o,h),t(e,o+h,h),t(e+h,o+h,h)]}}let f={x:e,z:o,size:r,id:s.length,step:r/rt,offset:s.length*i1};return s.push(f),f}let n=t(X1,Q1,Y1);if(s.length!==a1)throw Error("Survey format mismatch");return{root:n,leaves:s}}function r1(s,t,n){let e=s;for(;e.c;)e=e.c[(t>=e.x?1:0)+(n>=e.z?2:0)];return e}var f0=a1*i1,h0=class{constructor(t){Object.assign(this,J1()),this.dem=t}tile(t,n){return r1(this.root,t,n)}ground(t,n){let e=-n,o=r1(this.root,t,e),r=this.dem,c=Math.max(0,Math.min(rt,(t-o.x)/o.step)),i=Math.max(0,Math.min(rt,(e-o.z)/o.step)),f=Math.min(rt-1,c|0),h=Math.min(rt-1,i|0),a=c-f,l=i-h,u=o.offset+h*tt+f;return a+l<1?r[u]+a*(r[u+1]-r[u])+l*(r[u+tt]-r[u]):r[u+tt+1]+(1-a)*(r[u+tt]-r[u+tt+1])+(1-l)*(r[u+1]-r[u+tt+1])}},os=f0*2;function c1(s,t){return s.ground=t.ground.bind(t),s.relief=t,s}var ft=0,zt=1,l0=2;function $1(s,t){return s+t*4096}function h1(s,t){let n=s.theme,e=i0[n],o=bt(779+n*34057),r=[],c=[],i=s.lz,f=s.relief,h=(S,k)=>{let A=f.tile(S,-k);return .535+.465*(t[A.offset+Math.round((S-A.x)/A.step)+tt*Math.round((-k-A.z)/A.step)]>>3)/31},a=(S,k,A,E,j,H,U,q,V=0)=>r.push({type:S,x:k,y:A,z:E,w:j,h:H,d:U,tile:q,roof:V,light:h(k,E)*(.84+.25*o())}),l=n===1,u=n===7,x=n===4,d=n===3,b=n===5,y=u||x,m=new Set,z=(S,k)=>$1(Math.floor(S/8),Math.floor(k/8)),M=(S,k)=>{let A=Math.abs(S-i.x);return Math.abs(k-i.z)<195&&A<175||k>-2150&&k<0&&Math.abs(S)<34};function p(S,k,A=!1){if(M(S,k))return!1;let E=s.ground(S,k);if(E<s.water+1.7||E>i.y+(A?121:245))return!1;let j=A?8.8+o()*6:3+o()*3.25,H=A?8.7+o()*5.6:3+o()*4.65,U=E,q=E;for(let F=-1;F<=1;F+=2)for(let Q=-1;Q<=1;Q+=2){let et=s.ground(S+F*j,k+Q*H);U=Math.min(et,U),q=Math.max(et,q)}if(q-U>(A?10.5:4.95)||U<s.water+1)return!1;for(let F=-j-2;F<j+9;F+=6)for(let Q=-H-2;Q<H+9;Q+=6)if(m.has(z(S+F,k+Q)))return!1;let V=A?0:1.8+o()*2.85,X=A?14+Math.pow(o(),2.8)*Math.max(28,259-Math.abs(k-i.z+500)*.118):(o()<.72?4:7.35)+V+o()*1.55;for(let F=-j;F<j+5;F+=7.5)for(let Q=-H;Q<H+5;Q+=7.5)m.add(z(S+F,k+Q));return a(zt,S,U-.6,k,j,q-U+X+.6,H,A?Math.floor(o()*4)+8:[0,3,4,5,7,12][Math.floor(o()*6)],V),!0}let w=u?3:l?9:d?17:y?9:32;for(let S=0;S<w;S++){let k=i.x+(S%2?-1:1)*(232+o()*1020),A=i.z+621-o()*1640;S<2&&(k=i.x+(S%2?-247:272),A=i.z-110);let E=o()*Math.PI,j=Math.cos(E),H=Math.sin(E),U=7+Math.floor(o()*11),q=null;for(let V=-U;V<=U;V++){let X=k+j*V*16+H*9*Math.cos(V*.41),F=A+H*V*16-j*9*Math.cos(V*.41),Q=s.ground(X,F);if(Q<s.water+1||Q>i.y+165){q=null;continue}if(!M(X,F)){q&&!M(q.x,q.z)&&c.push([q.x,q.z,X,F,5.3]),q={x:X,z:F};for(let et=-1;et<=1;et+=2){if(o()<.38)continue;let st=et*(11+18*o());p(X-H*st,F+j*st)}}}}if(d)for(let S=-33;S<34;S++)for(let k=-31;k<=18;k++){if(o()<.36)continue;let A=S*44-18,E=i.z+k*46;E>i.z-181&&Math.abs(A)<355||p(A,E,!0)&&c.push([A-21,E+21,A+22,E+21,8],[A-21,E+21,A-21,E-26,8])}for(let S=0;S<1290;S++){let k=S<440,A=(o()-.5)*(k?135:660),E=k?10-o()*247:-100-o()*1800;if(Math.abs(A)<3.9&&E>-37)continue;let j=s.ground(A,E);if(j<s.water+7)continue;let H=(k?.32:.87)+o()**2*(k?2.8:6.2);Math.max(Math.abs(s.ground(A+H,E)-j),Math.abs(s.ground(A,E-H)-j))>H*1.8||Math.abs(A)<3.2||a(l0,A,j-.65*H,E,H,1.4*H+H*o(),H*(.65+o()*.57),Math.floor(o()*32))}let I=u?0:l?160:y?440:d?575:1520;for(let S=0;S<I;S++){let k=(o()-.5)*2430,A=60-o()*6070,E=S%3===0;E&&(k=(o()-.5)*756,A=-345-o()*1875);let j=18+o()*100;for(let H=0;H<(E?35:45);H++){let U=k+j*(o()+o()-1),q=A+j*(o()+o()-1);if(M(U,q)||m.has(z(U,q)))continue;let V=s.ground(U,q);if(V<s.water+1.2||V>e.trees+72*o())continue;let X=s.ground(U+4,q),F=s.ground(U,q+4);if(Math.abs(V-X)+Math.abs(V-F)>5.15)continue;let Q=x?2:n===6?o()<.12?0:3+Math.floor(o()*4):b?6+(o()>.81?1:0):l?6:o()<.56?0:o()<.79?1:7,et=(l?2:5)+(l?4:16)*(.07+o()**1.38)*(.62+.48*K((e.trees-V)/140)),st=et*(Q>=4?.43:.268);a(ft,U,V-et*.11,q,st,et,st,Q)}}let O=r.length;for(let S=0;S<O;S++){let k=r[S];if(k.type!==ft||Math.abs(k.x)<34||Math.abs(k.x)>=68||k.z>-1360||k.z<=-2147)continue;let A=k.x-Math.sign(k.x)*34,E=k.z+2.7;if(m.has(z(A,E))||E<i.z+600)continue;let j=s.ground(A,E);if(j<s.water+1.2||j>Math.min(i.y+145,e.trees)||Math.abs(s.ground(A+4,E)-j)+Math.abs(s.ground(A,E+4)-j)>5.15)continue;let H=.63+o()*.49;a(ft,A,j-k.h*H*.11,E,k.w*H,k.h*H,k.d*H,k.tile)}d&&$0(s,r,c,a,zt);let R=jt(s);return{features:r.filter(S=>{for(let k of R)if(Math.abs(S.z-k.z)<k.depth*.5+S.d+4&&Math.abs(S.x-k.x)<k.half+S.w+5)return!1;return!0}),paths:c}}var pt=2048,Ht=3072,Bt=-2048,Ft=256;function f1(s,t,n,e){let o=new Uint8Array(pt*Ht*4),r=bt(1997+s.theme),c=s.lz;if(![1,4,7].includes(s.theme)){let x=Math.round((Ft-c.z)/2),d=(r()-.5)*1.12;for(let b=0;b<21;b++){let y=x-265+b*53,m=360;for(;m<1720;){let z=22+(80*r()|0),M=55+(200*r()|0);if(r()>.23)for(let p=y;p<y+51;p++){let w=m+Math.round(d*(p-x));for(let I=w;I<w+z-2;I++)I>0&&I<pt&&p>0&&p<Ht&&(o[(p*pt+I)*4+2]=M-((I&3)===1?19:0))}m+=z}}}function f(x,d,b,y,m){let z=(x-Bt)*.5,M=(Ft-d)*.5,p=Math.max(0,Math.ceil(z-b)),w=Math.min(pt-1,z+b|0),I=Math.max(0,Math.ceil(M-b)),O=Math.min(Ht-1,M+b|0),R=1/(b*b);for(let S=I;S<=O;S++){let k=(S-M)*(S-M);for(let A=p;A<=w;A++){let E=(S*pt+A)*4+y,j=1-((A-z)*(A-z)+k)*R;j>0&&(o[E]=Math.max(o[E],Math.min(1,2.5*j)*m))}}}function h(x,d,b,y,m){let z=Math.ceil(Math.hypot(b-x,y-d)/1.42);for(let M=0;M<z;M++){let p=M/z;f(x+p*(b-x),d+p*(y-d),m*.34,1,236)}}for(let x of n)h(...x);for(let x=-1;x<=1;x+=2){let d,b;for(let y=c.z+990;y>c.z-2560;y-=10){let m=c.x+x*(283+97*Math.cos(.0048*y+x)+43*Math.sin(y*.007)+18*Math.sin(y*.012+x)),z=s.ground(m,y);if(z<s.water+2||z>c.y+115){d=null;continue}d!=null&&h(d,b,m,y,x===1?7.1:5.6),d=m,b=y}}let[a,l,u]=e.sun;for(let x of t){let d=x.type===ft,b=x.type===zt,y=x.h/l,m=Math.max(1,d?x.w*.58:b?Math.max(x.w,x.d)*.65:x.w*.51),z=d?5:b?Math.max(4,Math.ceil(y/m*.7)):3;for(let M=0;M<z;M++){let p=M/z,w=m*(d&&x.tile<4?1.17-.63*p:1);f(x.x-a*p*y,x.z-u*p*y,w,0,b?219:183)}d&&f(x.x,x.z,1.3+m*2.19,3,137),b&&f(x.x,x.z,m+.6,1,156)}return o}function u1(s,t){let n=new Int16Array(13312),e=0;for(let o of s){if(o.step!==4||-o.z<384)continue;let r=(o.x-o.rx- -512)/16,c=(-o.z-o.rx-384)/16;if(r<0||c<0||r+8>64||c+8>104)return null;for(let i=0;i<8;i++)for(let f=0;f<8;f++){let h=(c+i)*64+r+f,a=1/0,l=-1/0,u=3*(o.offset+4*(33*i+f))+1;for(let x=0;x<=4;x++,u+=99)for(let d=0;d<=4;d++){let b=t[u+3*d];a=Math.min(a,b),l=Math.max(l,b)}n[h]=Math.floor(a),n[h+6656]=Math.ceil(l),e++}}return e===6656?n:null}function E0(s,t,n,e,o,r){let c=Math.floor((t-o)/16),i=Math.floor((t+o)/16),f=Math.floor((n-o)/16),h=Math.floor((n+o)/16);if(c<0||i>=64||f<0||h>=104)return!1;if(r){for(let a=f;a<=h;a++)for(let l=a*64+c;l<=a*64+i;l++)if(s[l]<e)return!1}else for(let a=f;a<=h;a++)for(let l=6656+a*64+c;l<=6656+a*64+i;l++)if(s[l]>e)return!1;return!0}function l1(s,t,n,e,o,r,c,i,f=.5){let h=t.x- -512,a=-t.z-384,l=t.y;for(let u=f;u>=.0625;u*=.5){if(!E0(s,h+n*u,a+e*u,l+o*u+i,r*u+i,!0))continue;if(E0(s,h+n/32,a+e/32,l+c/32-i,r/32+i,!1))return!0;let x=u*.5;if(E0(s,h+n*x,a+e*x,l+c*x-i,r*x+i,!1))return!0}return!1}function x1(s,t,n,e,o,r,c){if(!s||e.d<64||e.d>2080)return s;let i=Math.abs(o)+e.rx,f=Math.abs(r)+e.ry,h=Math.abs(c)+e.rx;if(i*i+f*f+h*h>2730*2730)return s;if(l1(t,n,o,-c,r+e.ry,e.rx,r-e.ry,10))return 0;if(e.key===4)return s;let a=e.rx*.25;for(let l=s;l;l&=l-1){let u=31-Math.clz32(l&-l),x=o+((u&3)*2-3)*a,d=-c+((u>>2)*2-3)*a;l1(t,n,x,d,r+e.boxes[u*2+1],a,r+e.boxes[u*2],e.mask&1<<u?10:6)&&(s^=1<<u)}return s}var L0=[];for(let s=1;s<=16;s*=2){let e=function(o,r){let c=n(o,r),i=c+s,f=c+s*tt,h=f+s;if(s===1||o&&r&&o+s!==rt&&r+s!==rt){t.push(c,i,f,f,i,h);return}let a=n(o+(s>>1),r+(s>>1));function l(u,x,d,b){if(!b){t.push(u,x,a);return}for(let y=0;y<s;y++,u+=d)t.push(u,u+d,a)}l(c,i,1,r===0),l(i,h,tt,o+s===rt),l(h,f,-1,r+s===rt),l(f,c,-tt,o===0)},t=[],n=(o,r)=>r*tt+o;for(let o=0;o<rt;o+=s)for(let r=0;r<rt;r+=s)e(r,o);L0.push(Uint16Array.from(t))}function tn(s,t){let n=[...s.leaves].sort((e,o)=>o.step-e.step);for(let e of n){let o=e.step,r=e.size*.5;for(let c=0;c<4;c++){let i=c===0?-1:c===1?1:0,f=c===2?-1:c===3?1:0,h=s.tile(e.x+r+i*(r+.001),e.z+r+f*(r+.001));if(h.step<=o)continue;let a=c===1?rt:0,l=c===3?rt:0,u=i?tt:1,x=(e.offset+a+l*tt)*4,d=(e.x+a*o-h.x)/h.step,b=(e.z+l*o-h.z)/h.step,y=i?b:d,m=h.offset+(i?d:b*tt);for(let z=0;z<=rt;z++,y+=o/h.step,x+=4*u){let M=Math.floor(y),p=y-M,w=4*(m+M*u),I=4*(m+Math.ceil(y)*u);for(let O=0;O<4;O++)t[x+O]=Math.round((1-p)*t[w+O]+p*t[I+O])}}}}function x0(s,t){let{leaves:n,dem:e}=s,o=new Float32Array(f0*3),r=new Int8Array(f0*4),c=[];for(let i of n){let f=-1e9,h=1e9,a=i.step;for(let u=0;u<=rt;u++)for(let x=0;x<=rt;x++){let d=i.offset+u*tt+x,b=i.x+a*x,y=i.z+a*u,m=e[d];o[d*3]=b,o[d*3+1]=m,o[d*3+2]=-y,f=Math.max(f,m),h=Math.min(h,m);let z=x?e[d-1]:s.ground(b-a,-y),M=x<rt?e[d+1]:s.ground(b+a,-y),p=u?e[d-tt]:s.ground(b,a-y),w=u<rt?e[d+tt]:s.ground(b,-y-a),I=z-M,O=w-p,R=127/Math.sqrt(I*I+O*O+4*a*a);r[d*4]=Math.round(I*R),r[d*4+1]=Math.round(a*2*R),r[d*4+2]=Math.round(O*R),r[d*4+3]=Math.round(((t[d]>>3)/31*.75+.25)*(1-(t[d]&7)*.062)*127)}let l=i.size*.5;c.push({offset:i.offset,x:i.x+l,y:(f+h)*.5,z:-i.z-l,rx:l,ry:(f-h)*.5,rz:l,step:a})}return tn(s,r),{xyz:o,attrs:r,patches:c}}function P0(s,t,n,e,o,r=12){let c=n*t.fx+e*t.fy+o*t.fz,i=n*t.rx+e*t.ry+o*t.rz,f=n*t.ux+e*t.uy+o*t.uz,h=Math.abs,a=t.hw,l=t.hh,u=s.rx,x=s.ry,d=s.rz;return c+h(t.fx)*u+h(t.fy)*x+h(t.fz)*d>=-r&&i+c*a+h(t.rx+a*t.fx)*u+h(t.ry+a*t.fy)*x+h(t.rz+a*t.fz)*d>=-r&&-i+c*a+h(t.rx-a*t.fx)*u+h(t.ry-a*t.fy)*x+h(t.rz-a*t.fz)*d>=-r&&f+c*l+h(t.ux+l*t.fx)*u+h(t.uy+l*t.fy)*x+h(t.uz+l*t.fz)*d>=-r&&-f+c*l+h(t.ux-l*t.fx)*u+h(t.uy-l*t.fy)*x+h(t.uz-l*t.fz)*d>=-r}function d0(s,t,n,e){let o=Math.max(0,Math.abs(t)-s.rx),r=Math.max(0,Math.abs(n)-s.ry),c=Math.max(0,Math.abs(e)-s.rz);return Math.sqrt(o*o+r*r+c*c)}var C0=L0.map((s,t)=>{let n=t===4?1:4,e=Array.from({length:n*n},()=>[]),o=rt/n;for(let i=0;i<s.length;i+=3){let f=s[i],h=s[i+1],a=s[i+2],l=Math.min(f%tt,h%tt,a%tt),u=Math.floor(Math.min(f,h,a)/tt),x=Math.floor(u/o)*n+Math.floor(l/o);e[x].push(f,h,a)}let r=new Uint16Array(s.length),c=[0];for(let i of e)r.set(i,c[c.length-1]),c.push(c[c.length-1]+i.length);return{layout:r,offsets:c}});function nn(s,t){let n=new Float32Array(32);for(let e=0;e<4;e++)for(let o=0;o<4;o++){let r=1/0,c=-1/0,i=s.offset+8*(o+e*tt);for(let h=0;h<=8;h++,i+=tt)for(let a=0;a<=8;a++){let l=t[3*(i+a)+1];r=Math.min(r,l),c=Math.max(c,l)}let f=(o+e*4)*2;n[f]=r-s.y,n[f+1]=c-s.y}return n}function sn(s,t){let{fx:n,fy:e,fz:o,rx:r,ry:c,rz:i,ux:f,uy:h,uz:a}=t,l=t.hw+.034*(1+t.hw*t.hw)+.036*t.hh+.018,u=t.hh+.034*(1+t.hh*t.hh)+.036*t.hw+.018;$t(s,0,n,e,o),$t(s,5,l*n+r,l*e+c,l*o+i),$t(s,10,l*n-r,l*e-c,l*o-i),$t(s,15,u*n+f,u*e+h,u*o+a),$t(s,20,u*n-f,u*e-h,u*o-a)}function $t(s,t,n,e,o){s[t]=n,s[t+1]=e,s[t+2]=o,s[t+3]=Math.abs(n)+Math.abs(o),s[t+4]=Math.abs(e),s[25+t/5]=5.5*Math.sqrt(n*n+e*e+o*o)+.25}function on(s,t,n,e,o,r,c){let i=0;for(let f=0;f<25;f+=5){let h=t*s[f]+n*s[f+1]+e*s[f+2]+c,a=o*s[f+3]+r*s[f+4];if(h<-a)return-1;h<a&&(i|=1<<f/5)}return i}function en(s,t,n,e,o,r){let c=65535,i=n.rx*.25,f=n.boxes;for(let h=0;s;h++,s>>=1)if(s&1){let a=h*5,l=e*t[a]+o*t[a+1]+r*t[a+2]+i*t[a+3]+t[h+25],u=i*t[a],x=-i*t[a+2],d=t[a+1],b=l-3*(u+x);for(let y=0;y<16;y+=4,b+=2*x){let m=y*2+(d>0?1:0),z=0;b+f[m]*d<0&&(z=1),b+2*u+f[m+2]*d<0&&(z|=2),b+4*u+f[m+4]*d<0&&(z|=4),b+6*u+f[m+6]*d<0&&(z|=8),c&=~(z<<y)}}return c}function rn(s){if(s.cache===s.key)return;let{layout:t,offsets:n}=C0[s.key],e=s.ids=new Uint32Array(t.length);for(let o=0;o<t.length;o++)e[o]=t[o]+s.offset;if(s.cache=s.key,s.parts=n.length>2?new Array(16):null,s.parts)for(let o=0;o<16;o++)s.parts[o]=e.subarray(n[o],n[o+1])}function an(s,t){for(let n=0;n<25;n+=5){let e=s[n],o=s[n+1],r=s[n+2],c=e*t.fx+o*t.fy+r*t.fz,i=e*t.rx+o*t.ry+r*t.rz,f=e*t.ux+o*t.uy+r*t.uz;if(c<=t.hw*Math.abs(i)+t.hh*Math.abs(f))return!1}return!0}var d1=[0,89,195,392,737],cn=(s,t)=>s.d-t.d,u0=class{constructor(t,n=null,{orderOnly:e=!1,occlusion:o=!1}={}){this.patches=t,this.order=[],this.used=0,this.keys=new Int8Array(t.length).fill(-1),this.indices=e?null:new Uint32Array(3*352*1024),this.planes=new Float64Array(30),this.crop=!!n,n&&(this.patches=t.map(r=>({offset:r.offset,x:r.x,y:r.y,z:r.z,rx:r.rx,ry:r.ry,rz:r.rz,step:r.step,v:r.v,boxes:nn(r,n),cache:-1,ids:null,parts:null,d:0,key:-1,mask:0,next:0}))),this.ridge=n&&o&&!e?u1(this.patches,n):null}refresh(t){let n=!1,{keys:e,patches:o,order:r,indices:c,planes:i}=this;if(this.cx!==void 0){let l=(t.x-this.cx)**2+(t.y-this.cy)**2+(t.z-this.cz)**2,u=t.fx*this.fx+t.fy*this.fy+t.fz*this.fz,x=t.ux*this.ux+t.uy*this.uy+t.uz*this.uz;if(l<28&&u>.9997&&x>.9997&&t.hw<=this.hw+.01&&t.hh<=this.hh+.01&&t.hw>=this.hw-.06&&t.hh>=this.hh-.06&&an(i,t))return!1}this.cx=t.x,this.cy=t.y,this.cz=t.z,this.fx=t.fx,this.fy=t.fy,this.fz=t.fz,this.ux=t.ux,this.uy=t.uy,this.uz=t.uz,this.hw=t.hw,this.hh=t.hh,sn(i,t);let f=t.z<=-240&&t.z>=-1700?this.ridge:null,h=0;for(let l=0;l<o.length;l++){let u=o[l],x=u.x-t.x,d=u.y-t.y,b=u.z-t.z,y=d0(u,x,d,b),m=-1,z=y<6665?on(i,x,d,b,u.rx,u.ry,17):-1;if(z>=0){let M=y/u.step;if(m=M<82?0:M<177?1:M<356?2:M<670?3:4,y>1200&&(m=Math.max(m,y>3700?3:y>2150?2:1)),e[l]>=0&&m===e[l]+1&&M<d1[m]&&y<1340&&(m=e[l]),u.key=m,u.d=y,r[h++]=u,this.crop){let p=z&&m!==4?en(z,i,u,x,d,b):65535;f&&(p=x1(p,f,t,u,x,d,b)),p&~u.mask&&(n=!0),u.next=p}}m<0&&u.cache>=0&&u.cache<4&&y>u.step*d1[u.cache+1]+32&&(u.ids=null,u.parts=null,u.cache=-1),e[l]!==m&&(e[l]=m,n=!0)}if(r.length=h,!n)return!1;if(r.sort(cn),!c){if(this.crop)for(let l of r)l.mask=l.next;return!0}let a=0;for(let l of r)if(this.crop){if(!l.next){l.mask=0;continue}if(l.mask=l.next,rn(l),l.mask===65535)c.set(l.ids,a),a+=l.ids.length;else for(let u=l.mask;u;u&=u-1){let x=l.parts[31-Math.clz32(u&-u)];c.set(x,a),a+=x.length}}else{let u=L0[l.key];if(a+u.length>c.length)throw Error("Terrain index capacity exceeded");for(let x=0;x<u.length;x++)c[a++]=l.offset+u[x]}return this.used=a,!0}};var hn=[[[-49,24,42,95,-.22,18,.35,.74],[100,64,83,165,.23,45,.39,.66],[-164,237,129,371,-.34,176,.35,.66],[289,344,204,385,.07,112,.23,.45],[142,602,92,270,-.34,389,.34,.52],[-224,869,165,560,.11,326,.42,.48],[280,1088,239,574,.24,561,.35,.38],[-152,1328,131,344,-.31,625,.26,.44],[305,1502,327,506,.36,696,.43,.58],[-537,1360,395,788,-.4,454,.36,.42],[-803,420,384,928,-.4,-79,.31,.25],[438,295,203,535,-.19,-87,.61,.19],[-666,995,168,421,.37,90,.76,.2],[242,1219,192,593,.58,577,.412,.34],[892,558,468,999,.48,35,.31,.3],[-1453,2030,696,1510,-.64,224,.39,.26],[1328,1030,753,1127,.34,-134,.61,.22]],[[62,31,59,99,.18,9,.11,.86],[-53,1,32,50,-.38,-3,.13,.84],[-134,215,90,193,-.18,109,.16,.82],[247,284,154,300,.55,191,.18,.8],[-377,538,281,410,-.51,233,.09,.76],[127,649,62,235,-.36,383,.11,.8],[444,778,203,426,.51,211,.15,.69],[-158,949,82,355,.28,466,.23,.74],[237,1072,159,240,.24,475,.22,.81],[99,1390,47,184,-.32,639,.29,.69],[-292,1526,231,663,-.27,562,.25,.7],[590,1617,501,506,.06,595,.25,.67],[786,806,323,476,.58,92,.24,.75],[-1120,884,709,1202,.23,33,.11,.73],[1301,2741,395,770,-.22,408,.08,.76],[-723,3079,280,479,.77,519,.04,.68]],[[-54,35,43,103,-.12,2,.35,.76],[68,9,48,65,.25,37,.34,.68],[-236,242,176,560,-.07,14,.48,.59],[168,345,120,369,.3,234,.38,.55],[-154,675,106,322,.17,387,.25,.61],[679,883,212,411,.48,562,.49,.51],[-341,978,209,540,-.27,322,.34,.43],[176,1196,107,293,-.19,548,.47,.58],[-144,1377,117,357,.48,642,.29,.56],[-573,1556,418,920,.25,446,.5,.57],[-852,2316,455,386,.26,833,.45,.53],[-1062,865,553,1534,-.42,29,.27,.44],[971,2027,302,341,.43,958,.17,.28],[1529,2390,346,762,.24,1106,.04,.31],[2088,1231,852,1788,.54,-70,.24,.27]],[[47,20,41,94,.1,-2,.33,.72],[-65,21,44,91,-.31,27,.53,.74],[-152,327,102,410,-.15,105,.39,.38],[242,296,165,493,.12,108,.23,.34],[127,565,87,175,-.36,357,.4,.54],[-213,731,143,314,.29,348,.35,.53],[247,917,149,415,-.29,342,.27,.51],[-113,1131,58,183,-.34,507,.27,.61],[-431,1211,101,235,.6,589,.43,.51],[244,1487,174,465,.44,571,.25,.52],[481,1598,243,612,-.21,762,.48,.36],[865,1903,414,709,.59,699,.61,.27],[-894,202,611,1075,-.29,-42,.4,.33],[1077,864,789,1176,.19,-67,.31,.33],[-1398,1665,344,527,-.26,746,.28,.31]],[[-47,27,39,118,-.13,4,.63,.73],[108,47,81,175,.35,-36,.43,.67],[-200,278,153,416,-.3,47,.47,.52],[229,352,127,404,-.13,178,.29,.46],[-111,597,55,304,.21,337,.37,.58],[451,661,234,639,.48,75,.46,.36],[-268,856,178,464,-.24,240,.54,.43],[199,1016,151,491,-.2,478,.41,.52],[-187,1330,144,428,.39,549,.34,.49],[187,1527,110,435,-.34,681,.45,.46],[-456,1454,262,671,-.4,509,.49,.34],[486,1703,364,719,.63,716,.44,.44],[-802,786,460,1443,.28,-177,.23,.22],[916,942,378,1598,.19,-294,.47,.25],[-1371,2076,702,1525,-.58,-106,.36,.22],[1514,2366,469,1481,.38,219,.25,.2]],[[64,38,49,149,.22,19,.47,.76],[-42,6,29,64,-.21,21,.21,.8],[-196,337,148,417,-.42,214,.38,.72],[152,329,76,345,.12,99,.47,.61],[369,612,298,662,.48,186,.37,.62],[-164,682,128,319,-.36,419,.38,.73],[137,890,84,271,-.31,428,.46,.67],[-318,793,141,320,.45,468,.4,.52],[264,1307,215,601,.07,487,.54,.59],[-224,1214,71,214,.23,559,.38,.72],[587,1669,410,591,.33,577,.38,.55],[913,594,598,1230,.28,19,.39,.5],[-668,1339,133,184,-.77,776,.17,.72],[-913,1854,124,137,.58,992,.05,.69],[-623,2373,121,293,.53,1082,.11,.62],[-361,1600,115,186,.11,991,.17,.71],[-576,1545,83,157,.45,939,.18,.64],[-477,1436,68,85,-.11,1075,.15,.54],[-1372,3108,543,210,.21,1002,.18,.61]],[[56,24,49,98,.23,16,.51,.67],[-67,31,47,120,-.25,-2,.46,.72],[194,296,137,366,-.07,123,.32,.53],[-257,357,176,520,-.35,51,.32,.4],[-115,586,54,261,.29,369,.48,.65],[255,712,182,281,-.14,327,.44,.49],[-390,962,290,343,.4,388,.45,.41],[152,1049,88,348,.29,488,.46,.55],[-126,1272,77,369,-.31,552,.27,.49],[283,1448,225,492,-.45,616,.18,.53],[-522,1588,337,602,-.46,588,.39,.37],[864,785,467,933,.47,11,.25,.24],[-967,744,550,1215,-.45,46,.28,.25],[1257,1616,603,925,.21,501,.32,.31],[-1050,2427,505,901,.18,572,.29,.32]],[[-57,34,43,133,-.29,-3,.47,.78],[48,14,36,82,.29,15,.54,.71],[183,265,136,376,.29,136,.49,.62],[-184,361,96,401,.14,83,.42,.54],[136,602,79,359,-.24,359,.39,.68],[-309,758,239,555,-.1,304,.42,.63],[354,961,261,435,.21,361,.47,.6],[-140,1018,84,249,.26,481,.31,.71],[132,1309,87,426,-.3,573,.4,.56],[-253,1539,189,568,.35,596,.45,.58],[347,1662,235,421,.22,675,.29,.53],[-727,1274,442,1154,-.36,181,.42,.49],[1021,1124,551,1303,.36,-12,.31,.41],[-1251,437,754,1123,.62,-151,.37,.32],[1271,2464,504,533,-.24,797,.39,.58],[1952,3106,476,363,.48,913,.2,.42]]],fn=[[[-22,56,21,66,.06,30,.56,.23],[-46,122,42,102,-.19,90,.43,.32],[42,212,45,105,-.09,137,.46,.19],[57,297,45,97,.14,155,.49,.28],[-32,338,36,99,.13,208,.28,.22]],[[26,39,22,49,-.04,25,.43,.24],[52,124,53,114,.27,89,.44,.21],[-74,303,67,180,.04,167,.33,.24]],[[-55,116,52,134,.05,91,.41,.25],[89,195,74,125,.04,109,.48,.38]],[[-34,77,33,83,.08,34,.5,.17],[69,214,57,153,-.06,101,.36,.24],[-102,336,82,162,.04,202,.29,.27]],[[34,101,37,78,.09,40,.76,.21],[65,167,52,88,.3,71,.43,.31],[-48,265,44,150,-.07,164,.36,.18]],[],[[-27,91,26,92,-.04,62,.64,.22],[60,173,55,135,.04,101,.39,.41],[-65,310,62,174,-.12,136,.32,.23]],[[56,120,50,119,.15,52,.48,.36],[-89,216,71,130,-.06,129,.42,.31],[79,308,76,128,-.07,149,.35,.22]]];function ln(s,t,n,e,o,r,c){let i=1.37*J(.053*n+.011*t,o)+.61*J(.221*n,o+.009*t);for(let f of fn[s]){let h=n-f[1],a=h/f[3];if(Math.abs(a)>1.02)continue;let l=(t-f[0]-h*f[4]+i)/f[2],u=Math.max(Math.abs(l+a*.22),Math.abs(a-l*.16)*1.11,Math.sqrt(.92*l*l+a*a));if(u>=1)continue;let x=.68-.07*Math.abs(a)+.065*r,d=g((u-x)/(1-x)),b=-f[5]-h*f[6]-Math.abs(l)*f[2]*f[7]-f[2]*(.265*u*u+.57*d)+r*4.8+c*1.65+1.17*i,y=Y(b,e,d);y>e&&(e=qt(e,y,1.6*(1-d)+.001))}return e}var un=[[[-195,1644,325,287,.44,779,.31,.68],[11,1679,112,304,-.16,817,.37,.54],[86,1802,413,460,-.32,913,.4,.59],[68,2015,342,258,-.43,988,.46,.42],[-304,1726,167,328,.58,364,.18,.39],[-206,1693,124,310,.02,410,.62,.46],[-170,1578,116,211,.18,584,.53,.57],[-148,1848,103,180,-.37,685,.55,.36],[-27,1655,47,219,.05,662,.42,.42],[-33,1730,44,178,-.1,731,.06,.61],[97,1589,94,258,-.22,766,.53,.65],[331,1889,246,448,-.37,498,.23,.32],[235,1845,136,296,.21,654,.71,.35],[183,2005,74,174,-.14,731,.32,.33],[65,1969,65,227,-.09,721,.53,.41],[57,2040,53,175,-.01,841,.15,.45],[-18,2082,143,185,.31,933,.25,.71],[-152,2048,162,238,.39,784,.14,.48]],[[165,1693,377,264,-.68,923,.13,.81],[-42,1872,319,214,-.11,975,.09,.73],[294,1660,218,248,-.34,523,.1,.85],[148,1613,76,203,-.11,566,.05,.79],[164,1813,113,155,.28,714,.18,.77],[25,1624,28,201,-.06,638,.13,.81],[26,1725,36,118,.1,722,.23,.78],[-80,1617,110,206,-.18,771,.26,.79],[-184,1791,131,249,.18,678,.1,.73],[-192,1890,97,153,-.41,588,.15,.81],[-39,1882,115,137,.21,869,.19,.86],[-46,1901,22,124,.1,832,.27,.78],[174,1906,181,192,.45,822,.22,.71],[331,1954,125,146,-.43,633,.11,.74]],[[-182,1764,509,333,-.52,877,.49,.65],[-331,1839,262,460,-.12,404,.54,.33],[-282,1678,266,367,-.49,624,.63,.47],[-123,1738,119,251,.24,684,.56,.54],[21,1656,156,251,-.31,765,.37,.76],[164,1776,137,181,.37,934,.32,.59],[79,1942,162,298,-.12,955,.28,.62],[64,1923,39,217,-.04,715,.26,.53],[67,1997,52,186,.03,817,.62,.43],[191,1904,83,198,-.38,846,.41,.35],[-241,2268,467,426,.47,1024,.33,.46],[-208,2237,204,275,.5,719,.29,.47],[-117,2281,121,175,-.12,839,.63,.43],[-2,2234,31,171,.01,884,.28,.48],[7,2237,157,161,-.41,978,.21,.65],[143,2298,133,193,-.24,1023,.34,.52],[336,2160,114,161,-.14,970,.25,.61]],[[-226,1603,512,342,.39,838,.38,.71],[-296,1520,225,272,-.23,542,.51,.56],[-198,1635,112,273,.29,655,.64,.59],[147,1611,295,260,.42,848,.48,.61],[35,1552,55,180,.08,679,.84,.65],[43,1620,61,153,.19,716,.38,.67],[224,1638,175,248,.31,583,.74,.52],[-152,1771,235,191,-.62,854,.31,.58],[-18,1778,145,159,.4,839,.34,.69],[-75,1723,101,163,.23,820,.27,.68],[-53,1762,52,143,.07,786,.33,.7],[106,1737,89,199,.31,824,.39,.57]],[[78,1874,438,433,-.2,913,.43,.65],[-196,2127,601,541,.52,1055,.44,.61],[183,2352,584,423,-.48,1106,.43,.71],[-457,1980,264,476,.59,284,.63,.28],[-286,1755,158,345,-.17,507,.46,.31],[-159,1913,104,371,.14,486,.25,.26],[-117,2032,86,308,.06,680,.58,.45],[52,1846,58,269,-.08,683,.94,.26],[71,1739,47,193,-.09,817,.57,.34],[51,1928,48,173,.15,808,.27,.49],[447,1981,328,419,-.72,285,.47,.29],[239,1972,156,360,.13,627,.61,.38],[196,2020,131,276,-.25,759,.49,.33],[-26,2149,41,205,.05,855,.73,.37],[-216,2323,194,292,-.59,714,.16,.31],[-124,2443,121,313,.18,841,.35,.41],[57,2282,163,165,.36,1036,.48,.63],[126,2307,106,278,-.12,992,.53,.29],[167,2503,264,253,-.43,1063,.49,.61],[48,2438,55,199,-.04,1004,.53,.52],[46,2337,66,128,-.09,979,.48,.59],[168,2611,185,245,.63,1078,.16,.39]],[[77,1620,330,301,-.31,853,.54,.75],[287,1777,216,297,-.24,593,.41,.57],[171,1589,92,200,-.15,712,.22,.62],[20,1666,159,202,-.49,771,.31,.71],[-109,1670,81,128,-.42,810,.26,.64],[-74,1602,57,95,-.31,645,.12,.79],[-218,1725,93,136,-.13,804,.14,.71],[43,1790,92,181,.25,911,.47,.59],[39,1821,62,127,.18,728,.21,.72],[20,1827,41,94,-.05,702,.16,.7],[177,2072,357,272,.71,963,.33,.67],[184,2186,111,230,.05,799,.41,.65],[-137,2159,195,231,-.49,1067,.22,.6],[-70,2135,38,157,.06,826,.24,.64],[-143,2103,59,154,-.38,927,.07,.73],[-245,2013,88,131,-.41,835,.14,.64],[-278,2211,103,116,.72,992,.28,.73]],[[57,1573,391,249,-.52,806,.25,.69],[108,1830,452,263,.69,912,.42,.71],[-72,1953,359,201,-.61,970,.34,.63],[244,1603,171,232,-.32,661,.64,.62],[-214,1618,144,186,.45,631,.37,.67],[-118,1590,42,112,.08,646,.42,.7],[31,1574,142,171,.69,774,.42,.82],[92,1623,117,145,-.52,817,.63,.65],[-72,1776,151,196,-.42,860,.21,.71],[-25,1753,50,185,-.02,784,.52,.67],[-28,1809,41,121,.09,766,.48,.65],[-107,1798,149,188,.24,843,.54,.76],[7,1552,122,141,.11,767,.46,.67],[225,1811,156,226,.33,639,.42,.68],[121,1905,121,173,-.47,871,.44,.66],[23,1941,132,123,.35,903,.37,.72],[41,1949,21,122,-.03,862,.42,.62],[50,1909,87,152,-.18,901,.33,.72],[-184,1917,146,211,.34,729,.53,.6]],[[-178,1794,509,316,-.93,928,.44,.81],[159,1978,629,299,-.72,957,.38,.77],[-116,2210,514,282,-1.21,1043,.45,.78],[-82,2406,566,262,.87,1189,.43,.68],[198,1800,214,259,-.38,774,.49,.74],[119,1713,71,124,-.42,668,.56,.74],[-16,1703,157,201,-.86,801,.5,.75],[-65,1841,43,133,-.02,756,.56,.68],[-64,1806,27,114,-.03,713,.44,.71],[-322,1851,156,289,-.67,603,.36,.66],[156,1984,94,257,.14,655,.39,.68],[95,1993,51,217,-.12,769,.61,.54],[15,2067,46,130,-.07,868,.45,.63],[13,2121,30,169,.03,866,.4,.63],[-170,2082,117,252,-.32,815,.33,.69],[-254,2251,171,243,.15,676,.41,.67],[-32,2266,176,113,-.23,1016,.26,.77],[-52,2303,22,128,.01,962,.22,.68],[-148,2382,99,178,.26,899,.46,.65],[135,2468,116,212,-.19,981,.16,.6],[-73,2493,209,167,.47,1094,.14,.76]]];function xn(s,t,n,e,o,r,c,i,f){let h=t*.016+n*.006+o,a=n*.019-t*.004-o,l=Math.abs(p0(h,a)+.14),u=Math.abs(p0(2.67*h-a,1.93*a+.51*h)-.12),x=6.8*c-4.4*l+1.5*i,d=10*r+5.5*u+1.65*f,b=s===4?.85:s===0?.38:s===6?.3:.1,y=p1(un[s],t+x,n+d,e,b),m=g((y-e)/27),z=s===4||s===7,M=6.8*at(l/.19)+3.7*at(u/.17),p=5*i+1.9*f+7.5*r+3.1-M;return y+=m*(z?.66:1)*p,s===1&&(y+=m*(4.8*Math.sin(.103*y+.0011*t)+2.6*Math.sin(.244*y-.0011*n))),y}var dn=[[31,346,847,1460,1,1.08],[26,458,972,1330,-1,.57],[38,536,775,1610,1,.93],[34,394,960,1445,-1,.64],[30,487,1130,1760,1,1.33],[23,480,809,1310,-1,.38],[34,325,1045,1405,-1,.75],[26,487,835,1625,1,.89]],lt;function pn(){lt=new Float32Array(65536);for(let s=0,t=2047237946;s<lt.length;s++)t^=t<<13,t^=t>>>17,t^=t<<5,lt[s]=t/2147483648}function J(s,t){let n=Math.floor(s),e=Math.floor(t),o=n+(e<<8)&65535,r=s-n,c=t-e,i=r*r*(3-2*r),f=c*c*(3-2*c),h=lt[o],a=lt[o+256&65535],l=h+i*(lt[o+1&65535]-h),u=a+i*(lt[o+257&65535]-a);return l+f*(u-l)}function p0(s,t){let n=Math.floor(s),e=Math.floor(t),o=n+(e<<8)&65535,r=lt[o],c=lt[o+1&65535],i=lt[o+256&65535],f=lt[o+257&65535],h=s-n,a=t-e;return h+a<=1?r+h*(c-r)+a*(i-r):f+(1-h)*(i-f)+(1-a)*(c-f)}function at(s){let t=K(1-s*s);return t*t}function qt(s,t,n){let e=Math.max(0,n-Math.abs(s-t));return Math.max(s,t)+.25*e*e/n}function p1(s,t,n,e,o){let r=e;for(let c=0;c<s.length;c++){let i=s[c],f=n-i[1];if(Math.abs(f)>i[3])continue;let h=t-i[0]-f*i[4];if(Math.abs(h)>i[2])continue;let a=h*h/(i[2]*i[2])+f*f/(i[3]*i[3]);if(a>=1)continue;let l=i[7],u=h/i[2],x=f/i[3],d=(c%3-1)*.16,b=Math.abs(u+.45*x),y=Math.abs((.84+d)*x-(.54-d)*u),m=Math.abs(x-(.15+d)*u),z=Math.max(Math.sqrt(a),b,y*1.18,m*1.1);if(z>=1)continue;let M=Math.abs(h)/i[2]*.6+Math.abs(f)/i[3]*.4,p=Math.min(i[2],i[3]),w=-i[5]-f*i[6]-(z*.28+a*.72+o*M)*p*(1.17-l),I=g((w-e-1.2*p)/(3.4*p)),O=l*(1-.38*I),R=1-g((z-O)/(1-O)),S=w-p*(1-R)*(l>.55?1.6:1.15),k=Y(e,S,R);k>e&&(r=qt(r,k,Math.min(12,p*.06)*R+.001))}return r}function mn(s,t,n,e,o,r,c){let i=s===2,f=s===5,h=i||f,a=f?-t:i?t:t*o,l=197*J(n*.0011,s*13+3)+39*J(n*.004,s*16+87),u=220*at((n-e-470)/624),x=at((n-1120)/1170),d=f?584-373*x:i?667-386*x:720,b=a-d-l+(h?u:0),y=254+110*J(t*.001+n*.0014,17+s),m=h?g((b+181)/(f?202:326)):at(b/y),z=310*J(t*9e-4+1,n*53e-5-s)+119*J(t*.0018,n*.0019+s),M=Math.abs(t+z)-701,p=g((n-e+864)/2150),I=Math.abs(t+.68*z+238*o)-609-p*(973+.42*Math.max(0,n-3890)),O=Y(M,I,p),R=b+(a-d-b)*g((n-e)/1286),S=f?1-g((R-236)/856):i?1-g((R+521)/394)*g((1540-R)/854):1,k=Math.max(O/1560,-n/965);s===3&&(k*=.32+.68*g((e+875-n)/1800));let A=r*g(k)*S*(1-.57*p-.21*g((n-5250)/2320)),E=t*72e-5+J(t*94e-5+2,n*.00113+s)*.33+3.74*s,j=n*57e-5+J(n*.00132-3,t*.00106)*.24,H=J(E,j),U=1-Math.abs(J(E*.65+j*1.97,j*.93-E*1.67)),q=1-Math.abs(J(j*4.61+E*1.12,E*3.23-j*2.16)),V=1-Math.abs(J(E*6.12+j*5.48,j*7.91-E*6.28)),X=A*(1260-715*H+U*(438+341*q+101*V)+36*c),F=c*12.5+7.1*J(t*.0021,n*.002+s),Q=1-g((n-e-93)/2875),et=(8.7*c+21*J(.0016*n,s-t*.0013))*g((n-e+320)/1031),st=g((Math.abs(t)-1090)/1120)*p,ct=U*(q+.4)*st*(h?105:272)*S,ut=m*(h?152:117),mt=(h?92:22)*g((n-e-457+z)/(2039+s*113));return X+F*Q+et+ct-ut-mt}function m1(s,t,n){lt||pn();let e=s.theme,o=dn[e],r=-s.lz.z,c=s.exit.y,i=17.91*e,f=t*.0147+n*.0064+i,h=n*.0113-t*.0079-i,a=J(f*.41,h*.41),l=J((f+h*.8)*2.9,(h-f*.66)*2.9),u=J((f-h*.36)*9,(h+f*.25)*9),x=Math.abs(t),d=J(n*.0068+i,t*.0041),b=g(x/520)*64,y=1-.48*g((x-135)/243),m=t+18*J(h*.73,f*.77)+y*(3.8*l+.73*u)+b*J(h*.18,f*.23),z=n+31*J(h*.39+3,f*.45)+7*J(f-.5,h*.84)+1.52*u+b*J(f*.22,h*.15),M=o[4],p=mn(e,m,z,r,M,o[5],a),w=p-s.site.drop;if(n<5200&&x<4200){let H=o[3]-z+145*Math.sin(m*.006+i)+91*d,U=1-g((x-280)/940);if(e===2||e===5||e===3){let Gt=e===2?m:-m,Xt=at((n-(e===2?763:1090))/945),Qt=e===3?190:97;U*=1-g((Gt+69*a-Qt)/(e===3?242:156))*Math.min(1,Xt*2.65)}let q=-387-.37*n+118*a+56*d+24*l;w=qt(w,Y(w-40,q,U*g((H+481)/559)),24);let V=e===4?1.16:e===0?.65:e===7?.32:e===6?.27:0,X=g((x-34)/107)*g((3120-n)/910),F=t*.009+n*.0041+i+.075*a,Q=n*.0088-t*.0051-i+.055*d,et=1-Math.abs(p0(F,Q)-.24),st=1-Math.abs(p0(2.82*F+.43*Q,F*.52-2.73*Q)+.19),ct=X*(18*et+8*st-16);w=p1(hn[e],m+ct,z-.63*ct,w,V);let ut=M*(m*.7+t*.3),vt=43*Math.sin(n*.0056+i)+34*d,mt=e===2||e===5,T=(e===4?107:e===6?252:e===1?156:e===3?175:e===7?126:190)+74*a+55*d,P=(ut-vt)/Math.max(82,T),W=at((n-o[1]-m*.53)/181),G=at((n-o[2]+m*.72)/205),_=n-o[3]+68*a+112*d+m*M*.52,D=.355*n+205+42*W+33*G+19*d-12*a-24*g((2200-c)/650),v=mt||e===3?g((ut-59)/139)*g((n-315)/250):0,L=-D-130*P*P-v*(mt?1320:1010),N=at((m*M-125-93*d)/84)*at((n-o[1])/261),C=at((m*M+141+52*a)/116)*at((n-o[2]-253)/309),B=N+C;w=qt(w,Y(w-17,-.39*n-136,Math.min(1,B*1.65)),11),w=qt(w,Y(w-34,L,(1-g((_+67)/150))*g((n+112)/161)),19);let Z=g((x-33)/88),$=at((m*M-167-85*d+.18*(z-o[1]))/93),it=at((m*M+143-57*a-.24*(z-o[2]))/68);w-=Z*($*118+it*86)*g((n-35)/135)*g((o[3]+216-n)/318);let yt=e===4||e===7,Mt=(yt?3.6:5.5)*l+(yt?1.5:2.4)*u;e===1&&(w+=6.2*Math.sin(.103*w+.0011*m)+2.6*Math.sin(w*.244-.0011*z)),w+=Mt*g((w+s.site.drop-4)/65);let wt=X*g((w+s.site.drop-74)/270),Lt=wt*(e===1?21:37),xt=at((et-1)/.185),At=at((st-1)/.085);w+=Lt*(.33-.59*xt-.24*At+.64*a+.27*d);let Tt=(w+m*.095+z*.051+16*d)*(e===1?.033:.014),Ct=Tt-Math.floor(Tt);w+=wt*(g((Ct-.38)/.16)-Ct)*(e===1?7:14);let Dt=g((5200-n)/500)*g((4200-x)/500);w=Y(p-s.site.drop,w,Dt);let Nt=(1-g((x-20-g(n/1200)*18)/58))*g((n+240)/171)*g((o[3]+258-n)/255),Kt=-.357*n-190-8*a+11*d+Mt+24*g((2200-c)/650);w>Kt&&(w=Y(w,Kt,Nt))}if(n<355&&x<994){let H=g((x-1.35)/21),U=21*J(t*.028,i+5)+2.6*J(t*.165,i)-7,q=.12+H*(U+g((x-31)/300)*(117*J(t*.004+11,i)-49)),V=Math.max(0,n-q),X=K(V/o[0]),F=1-(1-X)*(1-X),Q=g((x-1.35)/5)+g((-n-2)/6),et=26*H*a+28*g((-n-2)/118)*d+3*H*l+105*g((-n-3)/340)+Math.min(1,Q)*(.62*u+.27*J(.77*t,i+n*.81)),st=J(.48*t-.14*n,i+n*.19),ct=(9*l+4*u+1.6*st+1.1*J(t*1.31,n*.32))*F,ut=et+ct-(245+22*a+31*d)*F,vt=1-g((x-62)/204),mt=1-g((x-240)/675),Zt=(1-g((V-o[0]*.81)/115))*g((n+990)/626);w=Y(w,qt(w,ut,5),mt*Zt),w=Y(w,ut,vt*(1-g((V-2)/18))*g((n+298)/250))}if(n>0&&n<495&&x<230){let H=ln(e,t,n,w,i,l,u);w=Y(w,H,g(n/24)*g((495-n)/52)*g((230-x)/44))}let I=g((Math.abs(t-s.lz.x)-221)/219),O=1-g((Math.abs(n-r)-253)/642),R=(1-I)*O,S=g((Math.abs(t-s.lz.x)+Math.abs(n-r)*.51-178)/425),k=(3.1*a+1.2*l)*S,A=Y(w,k-s.site.drop,R),E=e===3?1920:r-690;if(n>1430&&n<E&&x<970){let H=g((n-1430)/107)*g((E-n)/121)*g((970-x)/130);e===4&&(A-=11*at((t+12*d)/63)*at((n-1592-.4*t)/132));let U=xn(e,t,n,A,i,a,d,l,u);A=Y(A,U,H)}let j=c+A;return n<300||n>1500||x>510?j:yn(s,t,n,j,a,l,u)}function yn(s,t,n,e,o,r,c){let i=jt(s);for(let f=0;f<i.length;f++){let h=i[f],a=n+h.z;if(Math.abs(a)>238)continue;let l=t-h.x,u=h.half-Math.abs(l);if(u>18){let S=l-(.065*a+o*13+3*r),k=1-g((Math.abs(S)-9)/47),A=s.theme===0&&a>0?65:110,E=1-g((Math.abs(a)-16)/A),j=h.style==="rock"?15:6,H=h.y-32-j-.34*a+4*o+2.5*r+1.3*c;e=Y(e,Math.min(e,H),k*E)}if(u>80||u<-270)continue;let x=h.style==="rock",d=.18*a*Math.sign(l)+14*o+5.6*r+1.2*c,b=u+d*g((Math.abs(a)-h.depth*.48)/40),y=1-g((b-(x?12:6))/52),m=g((u+260)/195),z=1-g((Math.abs(a+.23*u)-14)/213),M=g((9-u)/10)*(1-g((Math.abs(a)-h.depth*.65)/13))*g((u+65)/54),p=St(h,Math.sign(l)*h.half),w=p+(x?32:15)+27*o+9*r+3*c-.28*a-.23*u,I=y*z*m,O=e+Math.max(0,w-e)*I,R=x?Math.max(O,p+4+2*r):p+Math.max(0,-u*.024);e=Y(O,R,M)}return e}var M1=[["\\uBCA8\\uB8E8\\uC544 \\uCCA8\\uBD09","\\uC11C\\uC54C\\uD504\\uC2A4",2700,1260,62,2993,1389,.35,.76],["\\uCF54\\uD37C \\uBA54\\uC0AC","\\uBBF8\\uAD6D \\uB0A8\\uC11C\\uBD80",2250,1190,13,2787,1021,-.52,.45],["\\uC194\\uBE44\\uD06C \\uD53C\\uC624\\uB974","\\uB178\\uB974\\uC6E8\\uC774 \\uC11C\\uD574\\uC548",1402,1390,3,3384,0,.59,.63],["\\uC2DC\\uD2F0 \\uD06C\\uB808\\uC2A4\\uD2B8","\\uBD81\\uBBF8 \\uC11C\\uBD80",2180,1300,-68,3083,862,-.38,.24],["\\uB8E8\\uB9C8 \\uC124\\uBD09","\\uB3D9\\uD788\\uB9D0\\uB77C\\uC57C",3210,1460,68,3512,1717,.15,.38],["\\uCF54\\uB784 \\uD5E4\\uB4DC","\\uD638\\uC8FC \\uB0A8\\uB3D9\\uBD80",1288,1280,-2,3092,0,-.62,.82],["\\uC544\\uCE74\\uB124 \\uB2A5\\uC120","\\uC77C\\uBCF8 \\uC911\\uBD80",2450,1210,-27,2825,1214,.48,.27],["\\uB178\\uB974\\uB2EC \\uBE59\\uBCBD","\\uBD81\\uADF9\\uAD8C",2390,1410,12,3411,963,-.59,.62]],y1=M1.map(([s,t,n,e],o)=>({name:s,origin:t,theme:o,altitude:n,drop:e})),m0=class{constructor(t=0){this.theme=Number.isInteger(t)&&y1[t]?t:0,this.site=y1[this.theme];let[,,n,e,o,r,c,i,f]=M1[this.theme];this.exit={x:0,y:n,z:0,yaw:0},this.lz={x:o,y:n-e,z:-r,r:this.theme===3?90:110},this.water=c,this.drift=i,this.tail=f}ground(t,n){return m1(this,t,-n)}height(t,n){return Math.max(this.water,this.ground(t,n))}wet(t,n){return this.ground(t,n)<this.water}wind(t,n,e,o,r={}){let c=t*.0027-e*.0031+n*.0039+o*.14+this.theme*41,i=.22*Math.sin(c),h=(.16+.84*g((n-this.lz.y)/82))*(.3+.7*g(-e/155));return r.x=h*(this.drift+i),r.y=h*(.065*Math.sin(c*2.17-.006*e)+.07*Math.cos(c*.73)),r.z=h*(-this.tail+i-.1*Math.cos(.18*o+e*.0017)),r}};function b1(s,t,n){let e=i0[s],o=c1(new m0(s),new h0(t)),r=x0(o.relief,n),{features:c,paths:i}=h1(o,n),f=f1(o,c,i,e);return{world:o,features:c,mesh:r,photo:f,info:e}}function g1(s){let t=new Float64Array(10*s.length);for(let n=0,e=0;n<s.length;n++,e+=10){let o=s[n];t[e]=o.type,t[e+1]=o.x,t[e+2]=o.y,t[e+3]=o.z,t[e+4]=o.w,t[e+5]=o.h,t[e+6]=o.d,t[e+7]=o.tile,t[e+8]=o.roof,t[e+9]=o.light}return t}var Mn=[.65,.69,.59,.33,1,.57,.86,1],z1=[16773852,16764049,15006463,16768429,15333375,16773578,16757573,12446463],t0=36;function j0(s){return s-t0*Math.floor(s/t0+.5)}var y0=class{constructor(t){let n=bt(727+t*31);this.id=t,this.snow=t===4||t===7,this.leaf=t===6;let e=Math.round(560*Mn[t]);this.seeds=new Float32Array(e*5);for(let o=0;o<5*e;o++)this.seeds[o]=n();this.points=new Float32Array(e*7)}sample(t,n,e,o,r){if(t.phase!=="flight"||e===0||t.v<16)return 0;let c=g((30-t.terrainDistance)/26),f=g((t.v-16)/30)*(this.snow?.78:.16+.64*c+.3*t.tuck);if(f<.035)return 0;let h=o*n.focal,a=this.seeds,l=this.points,u=t.vx*n.fx+t.vy*n.fy+t.vz*n.fz,x=t.vx*n.rx+t.vy*n.ry+t.vz*n.rz,d=t.vx*n.ux+t.vy*n.uy+t.vz*n.uz,b=this.leaf?.7:1,y=0;for(let m=0;m<a.length;m+=5){let z=a[m+3],M=a[m+4],p=j0(a[m]*t0+e*(1.25+.8*M)-n.x),w=j0(a[m+1]*t0-e*(.24+.78*z)-n.y),I=j0(a[m+2]*t0-e*.52-n.z),O=p*p+w*w+I*I;if(O>310)continue;let R=p*n.fx+w*n.fy+I*n.fz;if(R<1.25)continue;let S=(p*n.rx+w*n.ry+I*n.rz)/R,k=(p*n.ux+w*n.uy+I*n.uz)/R,A=r*.5+h*S,E=o*.5-h*k;if(A<0||E<0||A>r||E>o)continue;let j=f*(.38+.56*z)*g((310-O)/160)*g((R-1.25)/1.9)*(.14+.86*g((S*S+k*k)/.11));if(j<.035)continue;let H=(.004+M*.004)*h/R;l[y++]=A,l[y++]=E,l[y++]=R,l[y++]=(x-S*u)*H,l[y++]=(k*u-d)*H,l[y++]=Math.min(5,Math.max(o*9e-4,(this.leaf?.047:.018)*(.35+z)*h/R)),l[y++]=j*b}return y}};var _t=0,n0=1,nt=2,Et=3,s0=4,Ot=5,H0=6,w1=7,F0=8,M0=9,O0=10,bn={1:[11297355,9387308],4:[14280940,7901616],5:[14195050,9853250],7:[10932709,5273765]};function gn(s,t){let{world:n,info:e}=s,{half:o,radius:r,pier:c,rise:i,top:f,count:h}=t,a=t.depth/2,l=r*2+c,u=bt(521+n.theme*97+t.id*3),x=t.style==="rock",d=t.style==="steel",[b,y]=bn[n.theme]||[e.stone,e.stone],m=d?2569802:13078631,z=d?16732964:16770747,M=d?1.78:2.2,p=f-(d?1.56:1.3),[w,I,O]=e.sun,R=e.sunlight,S=n.theme===7,k=[],A=[],E=-i;function j(T,P,W,G,_,D,v=1,L=v){let N=P[0]-T[0],C=P[1]-T[1],B=P[2]-T[2],Z=G[0]-T[0],$=G[1]-T[1],it=G[2]-T[2],yt=C*it-B*$,Mt=B*Z-N*it,wt=N*$-C*Z,Lt=Math.hypot(yt,Mt,wt);if(Lt<1e-6)return;let xt=k.length/9,At=(S?.51:.75)+.14*Mt/Lt,Pt=Math.max(0,(yt*w+Mt*I+wt*O)/Lt)*(S?.48:.6),Tt=Math.abs(Mt)>Math.abs(wt)&&Math.abs(Mt)>Math.abs(yt)?1:Math.abs(yt)>Math.abs(wt)?0:2,Ct=(_>>16)*(D===Ot?1:At*(S?.65:.95)+Pt*(R>>16)/255),Dt=(_>>8&255)*(D===Ot?1:At*(S?.88:1)+Pt*(R>>8&255)/255),Nt=(_&255)*(D===Ot?1:At*1.12+Pt*(R&255)/255),Kt=D===H0||D===F0||D===w1;function Gt(Xt,Qt,N1,G1){let Y0=Xt[0],J0=Xt[1],T0=Xt[2];k.push(t.x+Y0,t.y+J0,t.z+T0,Kt?N1:Tt===0?T0:Y0,Kt?G1:Tt===1?T0:J0,Math.min(255,Ct*Qt),Math.min(255,Dt*Qt),Math.min(255,Nt*Qt),D)}Gt(T,v,0,0),Gt(P,v,1,0),Gt(W,L,1,1),Gt(G,L,0,1),A.push(xt,xt+1,xt+2,xt,xt+2,xt+3)}function H(T,P,W,G,_,D,v,L,N){j([T,W,_],[P,W,_],[P,W,G],[T,W,G],D,v,L,N)}function U(T,P,W,G,_,D,v,L,N=-a,C=a){j([T,P,G>0?C:N],[T,P,G>0?N:C],[T,W,G>0?N:C],[T,W,G>0?C:N],_,D,v,L)}function q(T,P,W,G){let _=Math.floor((T+o)*.5)+1,D=C=>{let B=Math.floor((C+o)*.5)*2-o,Z=St(t,B)-t.y;return Z+(St(t,B+2)-t.y-Z)*(C-B)*.5},v=T,L=W,N=D(T);for(;v<P;){let C=Math.min(P,_++*2-o),B=W+(G-W)*(C-T)/(P-T),Z=D(C);if(C-v>1e-6){j([v,N,a],[C,Z,a],[C,Z,-a],[v,N,-a],b,_t);let $=.65+K((L+i)/i)*.29;X([v,L],[C,B],[C,Z],[v,N],b,_t,$,1.08)}v=C,L=B,N=Z}}function V(T,P,W,G){let _=-i-5;for(let N=0,C=Math.ceil((P-T)/3);N<=C;N++)for(let B=0;B<=4;B++)_=Math.min(_,n.ground(t.x+T+(P-T)*N/C,t.z-a+a*B/2)-t.y-12);E=Math.min(E,_);let D=-i,v=x?y:d?10003882:m,L=x?_t:n0;U(T,_,W?St(t,T)-t.y:D,-1,v,L,.61,.95),U(P,_,G?St(t,P)-t.y:D,1,v,L,.61,.95),x?q(T,P,_,_):et(T,P,W,G,_)}function X(T,P,W,G,_,D,v=1,L=v,N=0){let C=a+N,B=$=>[$[0],$[1],C],Z=$=>[$[0],$[1],-C];j(B(T),B(P),B(W),B(G),_,D,v,L),j(Z(P),Z(T),Z(G),Z(W),_,D,v,L)}function F(T,P,W,G,_,D,v=1,L=v,N=0){X([T,P],[W,P],[W,G],[T,G],_,D,v,L,N)}function Q(T,P,W,G,_,D,v){let L=_*.5/Math.hypot(W-T,G-P),N=(G-P)*L,C=(T-W)*L;X([T+N,P+C],[W+N,G+C],[W-N,G-C],[T-N,P-C],D,nt,.74,1.26,v)}function et(T,P,W,G,_){let D=T+(W?0:M),v=P-(G?0:M),L=-i-2.5,N=d?10003882:m,C=(D+v)/2,B=Math.min(d?2.1:2.54,(P-T)*.36);if(F(T,_,P,L,N,n0,.48,1.14),F(T,L,P,L+.46,d?3753557:7096115,nt),F(T,L+.46,P,-i-.34,d?15915201:z,Et),F(T,-i-.34,P,-i,d?7679009:9004370,nt),F(D,-i,v,p,m,d?M0:n0,1,.76),W||G)return;let Z=B*.66;if(d){for(let $ of[-1,1]){let it=C+$*B;F(it-.56,_,it+.56,L,5465717,nt,.64,1.12,.034),F(it-.34,_,it-.13,L,10993084,nt,.67,1.14,.086)}F(T,L-3.72,P,L-2.7,z,nt,.85,1.11,.11),F(T,L-2.7,P,L-2.26,16775131,nt,1,1,.11),F(C-Z,-i,C+Z,p,z,nt,.79,1.1,.055),F(C-Z*.32,-i,C+Z*.32,p,7743002,nt,1,.79,.11);for(let $=-i+2.8;$<p-.45;$+=6)F(C-Z,$,C+Z,$+.36,15114092,nt,1,1,.128)}else{X([C-B,L],[C+B,L],[C+Z,p],[C-Z,p],16175018,Et,.76,1.04,.041);let $=-i+1,it=p-4;F(C-Z*.71,$,C+Z*.71,it,6502441,Et,.73,.86,.071),F(C-Z*.48,$+.34,C+Z*.48,it-.34,11363139,Et,1,.78,.106),F(C-B,it,C+B,it+.58,7029814,nt,1,1,.118),F(C-B,it+.58,C+B,it+1.04,z,nt,1.11,1.13,.118),F(C-1,p-2.55,C+1,p-.63,4271144,nt,.91,1.15,.086),F(C-.67,p-2.21,C+.67,p-.92,16755508,Ot,1,1,.124),F(C-.48,p-2.04,C+.48,p-1.09,16773078,Ot,1,1,.14)}}function st(T){let P=r+M,W=r>32?6:4,G=_=>-i+(i+M)*Math.sqrt(1-(_/P)**2);for(let _ of[-1,1])for(let D=0;D<W;D++){let v=P*D/W,L=P*(D+1)/W,N=G(v),C=G(L),B=T+_*v,Z=T+_*L,$=n.theme===6?15486501:16738869;Q(B,N+.09,Z,p-.25,.74,$,.075),Q(Z,C-.24,Z,p,.87,z,.095),F(Z-.66,p-1.22,Z+.66,p,16757867,H0,1,.86,.115),D>0&&F(B-.65,N-.41,B+.65,N+1.03,$,H0,.84,1.1,.121)}Q(T,M,T,p,.63,z,.126)}function ct(T,P){let[W,G]=T(P,0),[_,D]=T(P+1,0),[v,L]=T(P,M),[N,C]=T(P+1,M),B=d?11947571:11767667,Z=d?w1:F0,$=d?.64:.54;j([W,G,-a],[_,D,-a],[_,D,0],[W,G,0],B,d?M0:Et,.98,$),j([W,G,0],[_,D,0],[_,D,a],[W,G,a],B,d?M0:Et,$,.98);let it=P===It/2||P===It/2-1,yt=d?1:.79+u()*.27,Mt=it?d?16772546:13586473:z,wt=[W,G],Lt=[_,D],xt=[v,L],At=[N,C];if(X(wt,Lt,At,xt,Mt,Z,yt,yt*1.04),X(xt,At,[N,p],[v,p],m,d?M0:n0,d?1.16:1,.64),it){let Pt=P===It/2?0:1,[Tt,Ct]=T(P+Pt*.61,.64),[Dt,Nt]=T(P+1-(1-Pt)*.61,.64);X([Tt,Ct],[Dt,Nt],[Dt,Nt+.72],[Tt,Ct+.72],16760152,Ot,1,1,.092)}}function ut(){let T=-o,P=o,W=a-r0,G=d?3356998:7824471;function _(v,L,N=G,C=s0,B=1,Z=B){H(T,P,f,v,L,N,C,Z,B)}for(let v of[-1,1]){let L=d?W-1.41:1.47,N=W-.53,C=O*v>0?.54:.75;if(_(v<0?-W:N,v<0?-N:W,G,s0,v<0?C:.97,v<0?.97:C),_(v<0?-N:L,v<0?-L:N,d?7564390:11773071,s0,.78),d)_(v<0?-L:L-.154,v<0?-L+.154:L,15853006,nt),_(v<0?-L+.154:.105,v<0?-.105:L-.154);else{let B=v*.74;_(v<0?-L:B+.104,v<0?B-.104:L,G,O0),_(B-.104,B-.051,3681061,nt),_(B-.051,B+.051,14145233,nt),_(B+.051,B+.104,4403241,nt)}}if(d)for(let v=T;v<P;v+=10){let L=Math.min(P,v+5.4);H(v,L,f,-.105,.105,16770209,nt),L<P&&H(L,Math.min(v+10,P),f,-.105,.105,G,s0)}else _(-.636,.636,G,O0);F(T,p,P,p+.25,d?7867657:5714724,nt),F(T,p+.25,P,f-.24,d?z:13735786,d?nt:Et,.93,1.12),F(T,f-.24,P,f,4666670,nt),F(T,f,P,f+gt,d?16308926:16175012,nt,.83,1.29);for(let v of[-1,1]){let L=v*o,N=-L,C=v*W,B=f+gt;j([L,f,C],[N,f,C],[N,B,C],[L,B,C],11182999,nt,.6,1),H(T,P,f+gt,v===1?W:-a,v===1?a:-W,15194044,nt),U(o*v,f,f+gt,v,z,nt,1,1,-a,-W),U(o*v,f,f+gt,v,z,nt,1,1,W,a)}let D=Math.floor((o-.5)/7);for(let v=-D;v<=D;v++){let L=7*v;F(L-.4,f-.24,L+.4,f+gt,d?3684415:6374971,nt,.88,1.06,.033),F(L-.29,f+.07,L+.29,f+.61,16764021,Ot,1,1,.121)}}function vt(T,P){let W=It;function G(_,D){if(D===0){let L=Yt(t,P,_);return[L.u,L.y-t.y]}let v=Math.PI*(_/W-.5);return[T+(r+D)*Math.sin(v),-i+(i+D)*Math.cos(v)]}d&&st(T);for(let _=0;_<W;_++){if(!x){ct(G,_);continue}let[D,v]=G(_,0),[L,N]=G(_+1,0);j([D,v,-a],[L,N,-a],[L,N,0],[D,v,0],y,_t,.93,.56),j([D,v,0],[L,N,0],[L,N,a],[D,v,a],y,_t,.56,.93),q(D,L,v,N)}}let mt=-o;for(let T=0;T<h;T++){let P=(T-(h-1)*.5)*l;V(mt,P-r,T===0,!1),vt(P,T-(h-1)*.5),mt=P+r}V(mt,o,!1,!0),x||ut();let Zt=f+(x?6.1:gt);return{vertices:Float32Array.from(k),indices:Uint16Array.from(A),bounds:{x:t.x,y:t.y+(E+Zt)/2,z:t.z,rx:o,ry:(Zt-E)/2,rz:a+.2}}}function zn(s){let t=Math.ceil(4*s.half),n=(s.count-1)/2,e=new Float32Array(2*t+1),o=new Float32Array(e.length);e.fill(-1/0);for(let r=-n;r<=n;r++){let c=Yt(s,r,0);for(let i=1;i<=It;i++){let f=Yt(s,r,i),h=(f.y-c.y)/(f.u-c.u);for(let a=Math.ceil(c.u*4);a<f.u*4;a++)e[t+a]=c.y+(a*.25-c.u)*h;c=f}}for(let r=-t;r<=t;r++)o[r+t]=St(s,r*.25);return{half:t,base:e,top:o}}function wn({world:s,photo:t,info:n},e){let[o,r,c]=n.sun,{half:i,base:f,top:h}=zn(e),a=e.style==="rock",l=e.y+e.top+(a?6:gt),u=e.x-Bt,x=Ft-e.z,d=e.depth*.5,b=335,y=1/c,m=d*Math.abs(y),z=Math.max(0,Math.ceil((x-d+Math.min(0,c*b))*.5)),M=Math.min(Ht-1,Math.floor((x+d+Math.max(0,c*b))*.5));for(let p=z;p<=M;p++){let w=x-2*p,I=Math.max(0,-w*y-m),O=Math.min(b,-w*y+m),R=Math.max(0,Math.ceil((u-e.half-Math.max(o*I,o*O))*.5)),S=Math.min(pt-1,Math.floor((u+e.half-Math.min(o*I,o*O))*.5));for(let k=R;k<=S;k++){let A=s.ground(Bt+k*2,Ft-p*2),E=Math.min(O,(l-A)/r);if(I>E)continue;let j=k*2-u,H=Math.max(1,Math.ceil((E-I)*.33));for(let U=0;U<=H;U++){let q=I+(E-I)*U/H,V=j+o*q;if(Math.abs(V)>e.half)continue;let X=A+q*r,F=i+Math.round(V*4);if(X<f[F]||X>h[F]&&(a||Math.abs(w+q*c)<d-r0))continue;let Q=4*(p*pt+k);t[Q]=Math.max(t[Q],204*K((b-q)/104));break}}}}function k1(s){return jt(s.world).map(t=>(wn(s,t),gn(s,t)))}function I1(s,t,n){if(!n.length)return[];let e=t(Math.max(...n.map(o=>o.vertices.length/9))*s.point_size());return n.map(({vertices:o,indices:r,bounds:c})=>{let i=t(o.byteLength),f=t(r.length*4),h=new Float32Array(s.memory.buffer,i,o.length);h.set(o);for(let a=0;a<h.length;a+=9){h[a+3]*=.0625,h[a+4]*=.0625;let l=h[a+8];l===_t&&(h[a+3]*=.41,h[a+4]*=.56),h[a+8]=l===_t?0:l===n0||l===Et||l===s0||l===F0||l===O0?1:2}return new Uint32Array(s.memory.buffer,f,r.length).set(r),{...c,v:i,ii:f,scratch:e,elements:r.length,material:0,limit:5700}})}function g0(s,t,n,e={}){let o=Math.cos(s),r=Math.sin(s),c=Math.cos(t),i=Math.sin(t),f=Math.cos(n),h=Math.sin(n);return e.fx=r*c,e.fy=i,e.fz=-o*c,e.rx=f*o+h*r*i,e.ry=-h*c,e.rz=f*r-h*o*i,e.ux=h*o-f*r*i,e.uy=f*c,e.uz=h*r+f*o*i,e.yaw=s,e.pitch=t,e.bank=n,e}function Ut(s,t,n,e,o,r,c={}){t-=s.x,n-=s.y,e-=s.z;let i=c.d=t*s.fx+n*s.fy+e*s.fz,f=r*s.focal/Math.max(.1,i);return c.x=o*.5+f*(t*s.rx+n*s.ry+e*s.rz),c.y=r*.5-f*(t*s.ux+n*s.uy+e*s.uz),c}function _0(s,t,n){return s*(Math.sin(n*(t<0?9.2:8.4))+.48*Math.sin(n*(t<0?19.3:23.1)))}var b0=g(.188/.86);function S1(s,t){let n=K(s.bank*1.3,-1,1),{tuck:e,flare:o}=s;return t.cx=-n*.016*(1-.47*b0),t.cy=-.005+.117*o+e*.048,t.cz=-.182+(e*.52-o*.132)*(1-.9*b0),t.hx=.946-(.219*Math.pow(e,1.4)-.031*o)*(1-.47*b0),t.hy=-n*.096,t.hz=n*.047*(1-.9*b0),t}var Vt=[{name:"\\uC560\\uD504\\uD130\\uBC88",color:16737303,accent:16773584},{name:"\\uBCFC\\uD2B8",color:13039672,accent:1170621},{name:"\\uB9C8\\uB9B0",color:55551,accent:16646143},{name:"\\uC624\\uB85C\\uB77C",color:10706431,accent:6681087},{name:"\\uD50C\\uB808\\uC5B4",color:16068437,accent:16766528},{name:"\\uD3F4\\uB77C",color:16120831,accent:3321066}],io=Vt.map((s,t)=>"wing-pilot-kit-"+t+".webp"),E1=Vt.map((s,t)=>"wing-pilot-flight-"+t+".webp"),kn=2*Math.PI,v1=s=>Math.max(-1,Math.min(1,s));function R0(s,t,n,e){let o=(1+Math.min(1,(s.v||0)/88))*.006;return S1(s,e),e.x=e.cx+t*e.hx,e.y=e.cy+t*e.hy+_0(o,t,n),e.z=e.cz+t*e.hz,e}var In=288,A1=6,L1=.806;function Sn(s){let t=0,n=.34,e=0,o=0;if(s<25){t=(s%5-2)*.445;let i=(Math.floor(s/5)-2)*.5;n=Math.max(0,-i),e=Math.max(0,i)}else o=(s-24)*kn/12;let r=.5+s*.08,c=1.57+.7*e-.67*n;return{bank:t,tuck:n,flare:e,spin:o,v:64,time:r,rise:c,reach:4.26,fit:L1*1.28}}var U0=[];function T1(s,t){let n=R0(s,t,s.time,{}),e=s.bank+s.spin,o=Math.cos(e),r=Math.sin(e),c=n.x*o+n.y*r,i=-n.x*r+n.y*o,f=s.side||0,h=Math.hypot(f,s.reach),a=Math.hypot(s.rise,h),l=(c*s.reach-n.z*f)/h,u=(c*f+n.z*s.reach)/h,x=(i*h-u*s.rise)/a,d=a-(i*s.rise+u*h)/a,b=s.fit*a/(2.48*d);return{x:(l*o-x*r)*b,y:-(l*r+x*o)*b}}function vn(s){let t=Sn(s),n=T1(t,-1),e=T1(t,1),o=e.x-n.x,r=e.y-n.y,c=1/(o*o+r*r);return{x:n.x,y:n.y,dx:o*c,dy:r*c}}function An(s,t,n,e,o,r){let c=t.cam,i=t.pilot,f=i.left,h=i.right,a=i.x-c.x,l=i.y-c.y,u=i.z-c.z,x=a*c.fx+l*c.fy+u*c.fz,d=(a*c.rx+l*c.ry+u*c.rz)/x,b=(a*c.ux+l*c.uy+u*c.uz)/x,y=f.x-c.x,m=f.y-c.y,z=f.z-c.z,M=h.x-c.x,p=h.y-c.y,w=h.z-c.z,I=y*c.fx+m*c.fy+z*c.fz,O=M*c.fx+p*c.fy+w*c.fz;if(Math.min(I,O,x)<.25)return!1;let R=r*x/2.05,S=(y*c.rx+m*c.ry+z*c.rz)/I,k=(y*c.ux+m*c.uy+z*c.uz)/I,A=(M*c.rx+p*c.ry+w*c.rz)/O,E=(M*c.ux+p*c.uy+w*c.uz)/O,j=(A-S)*R,H=(k-E)*R,U=U0[n]??(U0[n]=vn(n)),q=j*U.dx+H*U.dy,V=H*U.dx-j*U.dy,X=e+R*(S-d)-q*U.x+V*U.y,F=o+R*(b-k)-V*U.x-q*U.y;return s.transform(q,V,-V,q,X,F),!0}function P1(s,t,n,e,o,r,c,i,f,h){let a=In,l=t[E1[e]];if(!l||c<=0)return;let u=Math.round(2*v1((n.bank||0)/.89)),d=12+Math.round(2*v1((n.flare||0)-(n.tuck||0)))*5+u;if(s.save(),!(h?.pilot?.left&&An(s,h,d,o,r,c))){let b=c/L1;s.translate(o,r),s.rotate(i),s.scale(b,b)}s.drawImage(l,d%A1*a,Math.floor(d/A1)*a,a,a,-.5,-.5,1,1),s.restore()}var W0=Math.PI/2;function D0(s,t,n){let e=s.phase,o=e==="exit",r=e==="landed",c=e==="crashed",i=s.phaseTime??s.time??0,f=e==="ready"?0:o?g(i/.85):1,h=r||e==="canopy"?1:K(s.opening||0),a=g((h-.035)/.82),l=r?g((i-.14)/.94):0,u=r?Math.sin(Math.PI*K(i/.55)):0,x=1-f,d=s.bank||0,b=a*g(((s.clearance??100)-1.2)*.51)*(1-l),y=d*(1-a*.58)*(1-l),m=c?g(i/.36):0,z=.12+.085*(s.flare||0),M=Y(W0,s.pitch||0,f)*(1-a)+W0*a+z*b;n.up=Y(Math.max(x,a),1,l)*(1-m),n.pitch=Y(Y(M,W0,l),-.055,m),n.bank=Y(y,Math.sign(d||1)*.23,m),n.yaw=s.yaw||0,n.grip=a*(1-l),n.turn=d,n.age=i,n.open=h,n.seat=b,n.lift=o?Math.sin(Math.PI*K(i/.7)):0,n.sink=u*.115,n.lean=(.17+.024*Math.sin(2.2*t))*x+.19*n.lift+.05*l+u*.22,n.shake=.009*Math.sin(t*2.57)*x,n.y=s.y-n.sink,c&&s.impact?.kind==="ground"&&(n.y-=m*K((s.clearance||0)-.28)),n.crash=m,n.pressure=K(((s.v||0)-45)/22),n.extract=e==="opening"?g(i/.126)*(1-g((i-.126)/.264)):0;let p=s.flare||0,w=K(Math.max((s.tuck||0)+p,.74*Math.abs(d))),I=Y(n.pressure*.48,1,w*(2-w))*(1-a);return n.sweep=Math.max(p,I,.73*n.lift)*(1-n.extract),n}function C1(s,t,n){g0(t.yaw,t.pitch,t.bank,t);let e=t.up,o=.023*t.turn*(1-e),r=Y(.204,-.17-t.lean*.65,e),c=Y(.793,.722,e);return n.x=s.x+t.rx*o+t.ux*r+t.fx*c,n.y=t.y+t.ry*o+t.uy*r+t.fy*c,n.z=s.z+t.rz*o+t.uz*r+t.fz*c,n}function j1(s,t){let n=s.phase==="canopy"||s.phase==="landed"?1:s.opening||0,e=g((n-.035)/.82),o=g((n+.035)/.91),r=g(n/.925),c=s.phase==="landed"||s.phase==="crashed",i=s.phaseTime??0,f=c?g((i-.08)/1.72):0,h=s.phase==="opening"?g((i-.09)/.72):1,a=(s.bank||0)*.65*(1-f)*e;return t.sin=Math.sin(a),t.cos=Math.cos(a),t.x=-f*1.28,t.y=(.24+h*(1.8+4.55*o))*(1-f)-.846*f,t.z=(.08+h*(3.5-3.64*o))*(1-f)+5.56*f,t.arc=(.16+1.14*r)*(1-f),t.half=(.118+3.582*r)*(1-f*.29),t.chord=.14+3.06*g((n-.01)/.64),t.air=r,t.fold=f,t.line=h,t}var z0=28,N0=(s,t=1)=>"rgb("+[16,8,0].map(n=>Math.round((s>>n&255)*t)).join(",")+")",Rt="#182431",w0="#fff8ec";function G0(s,t,n){t.d>.08&&n.d>.08&&(s.moveTo(t.x,t.y),s.lineTo(n.x,n.y))}function ht(s,t,n,e,o,r,c){s.beginPath();for(let i=o;i<=r;i++){let f=t[i][n];if(f.d<.08)return;i===o?s.moveTo(f.x,f.y):s.lineTo(f.x,f.y)}for(let i=r;i>=o;i--){let f=t[i][e];if(f.d<.08)return;s.lineTo(f.x,f.y)}s.closePath(),s.fillStyle=c,s.fill()}var B0=[0,.05,.09,.26,.5,.78,.87,.97,1,.27,.36,.46,.53,.46,.09],k0=class{constructor(t){this.frame={},this.mesh=Array.from({length:z0+1},()=>B0.map(()=>({}))),this.pins=Array.from({length:7},()=>({})),this.tint=N0(t.color),this.shade=N0(t.color,.76),this.edge=N0(t.accent)}at(t,n,e,o){let r=this.frame,c=r.cos*t+r.sin*n;return Ut(this.cam,this.f.x+c*this.cy-e*this.sy,this.f.y+r.cos*n-r.sin*t,this.f.z+c*this.sy+e*this.cy,this.w,this.h,o)}draw(t,n,e,o,r,c,i,f){this.cam=o,this.f=n,this.w=r,this.h=c;let h=j1(n,this.frame);this.sy=Math.sin(n.yaw||0),this.cy=Math.cos(n.yaw||0);let a=this.at(h.x,h.y,h.z,this.pins[6]);if(f&&o.pitch<.08&&a.d<.12||f&&o.pitch<-.15&&h.air>.92&&h.fold===0&&Math.abs(n.bank)<.31)return;let l=this.mesh,u=1-h.air,x=1.08*(1-g((h.air-.03)/.6)),d=Math.cos(x),b=Math.sin(x);for(let M=0;M<=z0;M++){let p=2*M/z0-1,w=p*p,I=Math.abs(p),O=Math.abs(Math.cos(Math.PI*3.5*p)),R=K((n.flare||0)+.94*Math.sign(p)*(n.bank||0)),S=h.arc*w*(.69+.31*w),k=h.chord*(1-.115*w),A=.025*Math.sin(3.71*i+p*Math.PI),E=p*h.half+h.x,j=h.fold*(.56*Math.sin(5.8*p)+.3*Math.sin(17*p));for(let H=0;H<B0.length;H++){let U=B0[H];H>=9&&H<=12&&(U+=(H===9?.74:H===10?.56:H===11?.7:.56)*I);let q=R*g((U-.5)/.49)*(.32+.69*I)*h.air,V=(.106*Math.sin(Math.PI*Math.sqrt(U))+.025*(1-U)+.0025)*k*(.73+.29*O),X=-(H>=13?-1:1)*V+(.053+.03*O)*k*Math.sin(Math.PI*U),F=(1-h.fold)*(X-S+.115*k*(U-.37)-.54*q+A)+h.fold*.084*O,Q=k*(U-.48)+.178*w*h.air-.109*q+j;this.at(E+u*.094*Math.sin(p*38+i*14+U*18),h.y+d*F+b*Q,h.z-b*F+d*Q,l[M][H])}}t.save();let y=K(c/620,.52,2.4),z=h.sin*((o.x-n.x)*this.cy+(o.z-n.z)*this.sy)+(o.y-n.y)*h.cos>h.y;ht(t,l,0,8,0,z0,this.tint);for(let M=0;M<7;M++){let p=M*4,w=p+4,I=l[p][4],O=l[w][4],R=t.createLinearGradient(I.x,I.y,O.x,O.y);R.addColorStop(0,this.shade),R.addColorStop(.52,this.tint),R.addColorStop(.92,this.tint),R.addColorStop(1,this.shade),ht(t,l,0,8,p,w,R)}for(let M=0;M<2;M++)ht(t,l,0,8,M?21:0,M?28:7,Rt),ht(t,l,0,8,M?23:1,M?27:5,this.tint),ht(t,l,0,8,M?22:5,M?23:6,this.edge);ht(t,l,0,1,0,28,Rt),ht(t,l,1,2,0,28,w0),ht(t,l,6,7,0,28,Rt),ht(t,l,9,10,7,21,w0),ht(t,l,11,12,9,19,this.edge),z&&(ht(t,l,8,13,0,28,this.shade),ht(t,l,13,14,0,28,this.tint),ht(t,l,14,0,0,28,Rt),ht(t,l,9,10,7,21,w0),ht(t,l,11,12,9,19,this.edge)),t.strokeStyle="rgba(45,38,52,.53)",t.lineWidth=.98*y,t.beginPath();for(let M=0;M<=28;M+=4){let p=l[M];G0(t,p[0],p[4]),G0(t,p[4],p[8])}t.stroke();for(let M=-1;M<=1;M+=2){let p=M<0?0:3,w=M<0?0:16,I=h.fold*h.fold,O=this.at(.16*M,.49-1.44*I,.042+.7*I,this.pins[p]),R=this.at(.28*M+.122*h.x,.44-1.27*I+.13*h.y,.024+.13*h.z+.58*I,this.pins[p+1]),S=this.at(M*.33,.81-.29*K((n.flare||0)+M*(n.bank||0))-1.77*I,-.19+.97*I,this.pins[p+2]);f||(t.strokeStyle=Rt,t.lineWidth=y*2.2,t.beginPath(),G0(t,O,R),t.stroke());for(let k=0;k<3;k++){t.beginPath();for(let A=w;A<=w+12;A+=4){let E=k===2?S:R,j=l[A][2<<k];Math.min(E.d,j.d)<.1||(t.moveTo(E.x,E.y),t.quadraticCurveTo((E.x+j.x)*.5,(E.y+j.y)*.5+h.fold*c*.083,j.x,j.y))}t.strokeStyle=k===0?"rgba(29,42,58,.77)":k===1?"rgba(253,246,228,.67)":this.shade,t.lineWidth=y*.78,t.stroke()}}if(h.air<.625&&a.d>.13){let M=this.at(h.x+.16*Math.sin(3.9*i),h.y+.36,h.z+.41,this.pins[0]),p=.316*c*o.focal*K(3*h.line)*(1-h.air*1.6)*(1-h.fold)/Math.max(.1,M.d);if(M.d>.25&&p>1){let w=t.createRadialGradient(-.31*p,-.45*p,.04*p,0,0,p);w.addColorStop(0,"rgba(255,249,234,.24)"),w.addColorStop(.46,"rgba(255,255,255,.06)"),w.addColorStop(1,"rgba(1,8,17,.48)"),t.translate(M.x,M.y),t.rotate(-.45+.13*Math.sin(i*3.9)),t.scale(.66,1);for(let I=0;I<8;I++)t.beginPath(),t.moveTo(0,0),t.arc(0,0,p,I*Math.PI*.25,(I+1)*Math.PI*.25),t.fillStyle=I%2?w0:Rt,t.fill();t.beginPath(),t.arc(0,0,p,0,Math.PI*2),t.fillStyle=w,t.fill(),t.lineWidth=Math.max(.5,p*.052),t.strokeStyle=this.tint,t.stroke(),t.beginPath(),t.arc(0,0,p*.117,0,Math.PI*2),t.fillStyle=Rt,t.fill(),t.stroke()}}t.restore()}};var Tn=Vt.map((s,t)=>"wing-pilot-base-"+t+".webp");var H1=8,I0=224,O1=2.38,En=[.13,.36,.64,.84,1.02,1.14,1.25,1.37,1.48,1.63,1.89],Ln=[0,.16,.33,.48,.73,1.25],F1=[0,.71,1.325],Pn=[-.79,-.235,.345,.84,1.36];function S0(s,t){for(let n=1;n<s.length;n++)if(t<.5*(s[n-1]+s[n]))return n-1;return s.length-1}function o0(s,t,n,e,o,r){s.drawImage(t,n%H1*I0+1,Math.floor(n/H1)*I0+1,I0-2,I0-2,e,o,r,r)}function Cn(s,t,n,e,o,r){let c=Math.atan2(Math.sin(e.yaw-n.yaw),Math.cos(e.yaw-n.yaw));if(n.up>.5){if(n.grip<.54)return;let f=Math.min(o*1.16,r*1.03),h=g((-e.pitch-.18)/.92)*n.seat;if(h>.008){let l=.5*o-.5*f-K(c*r*e.focal,-o*.4,o*.4),u=Math.min(1,h*(2.1-1.15*Math.abs(c)));o0(s,t,46,l,r-f*(.44+u*.36),f)}let a=Math.min(o*.79,r*.994);for(let l=0;l<2;l++){let u=l*2-1,x=g((u*c+u*n.turn*.69+.55*n.sweep-.29)/.58);if(x<.005)continue;let d=l?o-a*(.68+.32*x):-a*.32*(1-x),b=r-a+.24*r*(.74-n.sweep)+.23*r*e.pitch;o0(s,t,47+l,d,Math.max(r-a,b),a)}return}let i=Math.min(.61*o,.69*r);for(let f=0;f<2;f++){let h=f*2-1,a=g((n.sweep+.064*h*n.turn-.53)/.49),l=g((c*h-.48)/.67),u=Math.max(a,l);if(u<.005)continue;let x=(.563+.326*l)*u,d=f?o-i*x:i*(x-1),b=r+i*(.025-.41*u-.436*l)+r*K(.18*(e.pitch-n.pitch),-.17,.094);o0(s,t,44+f,d,b,i)}}function jn(s,t,n){let e=n.yaw-t.yaw,o=Math.atan2(Math.sin(e),Math.cos(e));return s.phase==="ready"?K(Math.round(3-(o+.5)/.42),0,6):s.phase==="exit"?K(Math.round(6+12*t.age/.85),7,17):s.phase==="opening"?18+S0(En,t.age):s.phase==="canopy"?t.seat<.47?36:Math.abs(s.bank)>.32&&Math.abs(o)<.33?s.bank<0?42:43:K(Math.round(32-(o+.081)/.38),29,35):s.phase==="landed"?36+S0(Ln,t.age):s.phase==="crashed"&&t.up>.47?38:-1}function Hn(s,t,n,e,o,r){let c=r.x-o.x,i=r.y-o.y,f=r.z-o.z,h=c*o.rx+i*o.ry+f*o.rz,a=-(c*o.fx+i*o.fy+f*o.fz),l=c*o.ux+i*o.uy+f*o.uz,u=Math.atan2(l,Math.hypot(h,a)),x=Math.atan2(Math.abs(h),a),d=S0(Pn,u),b=S0(F1,x),y=F1[b]*(h<0?-1:1),m=Math.cos(y),z=Math.sin(y),M=o.rx*m+o.fx*z,p=o.ry*m+o.fy*z,w=o.rz*m+o.fz*z,I=Math.atan2(-(M*r.ux+p*r.uy+w*r.uz),M*r.rx+p*r.ry+w*r.rz),O=O1*e;s.save(),s.translate(n.x,n.y),s.rotate(I),y<0&&s.scale(-1,1),o0(s,t,49+3*d+b,-.5*O,-.5*O,O),s.restore()}var e0=class{constructor(t=0,n={}){this.kit=Vt[t]?t:0,this.assets=n,this.pose={},this.spot={},this.tip={},this.hands={left:{},right:{}},this.frame={pilot:this.hands},this.chute=new k0(Vt[this.kit])}eyeAt(t,n=t.time||0,e={}){return C1(t,D0(t,n,this.pose),e)}draw(t,n,e,o,r,c=n.time||0,i=!1){let f=D0(n,c,this.pose),h=this.assets[Tn[this.kit]];if((f.open>0||n.phase==="opening"&&f.age>.087)&&this.chute.draw(t,n,f,e,o,r,c,i),i){h&&Cn(t,h,f,e,o,r);return}let a=Ut(e,n.x,n.phase==="crashed"?f.y:n.y,n.z,o,r,this.spot);if(a.d<.16)return;let l=r*e.focal/a.d,u=jn(n,f,e);if(u>=0&&h){let b=O1*l;t.save(),t.translate(a.x,a.y),t.rotate((u===42||u===43?0:f.bank)-e.bank),o0(t,h,u,-.5*b,-.5*b,b),t.restore();return}let x=this.hands;g0(f.yaw,f.pitch,f.bank,x),x.x=n.x,x.y=f.y,x.z=n.z;let d=e.yaw-f.yaw+.22;if(h&&(Math.cos(d)<.91||e.pitch>f.pitch+.085||e.pitch<f.pitch-.511)){Hn(t,h,a,l,x,e);return}for(let b=-1;b<=1;b+=2){let y=R0(n,b,c,this.tip),m=b<0?x.left:x.right;m.x=n.x+x.rx*y.x+x.ux*y.y-x.fx*y.z,m.y=f.y+x.ry*y.x+x.uy*y.y-x.fy*y.z,m.z=n.z+x.rz*y.x+x.uz*y.y-x.fz*y.z}this.frame.cam=e,P1(t,this.assets,n,this.kit,a.x,a.y,2.05*l,f.bank-e.bank,c,this.frame)}dispose(){this.assets=null}};function q0(s){let t=Math.fround(s.x)*.119+Math.fround(s.z)*.913,n=t-Math.floor(t);return n>.997?0:n}function Fn(s){s.sort((e,o)=>q0(e)-q0(o));let t=new Uint32Array(49),n=s.length;for(let e=0;e<=48;e++){let o=e/48,r=1-o*o*(3-2*o)+.003;for(;n&&q0(s[n-1])>r;)n--;t[e]=n}return t}function _1(s,t,n=!1){let e=new Map,o=t===ft?168:200;for(let i of s){let f=Math.floor(i.x/o)+65536*Math.floor(-i.z/o),h=e.get(f);h||(h={members:[],x0:1e6,x1:-1e6,y0:1e6,y1:-1e6,z0:1e6,z1:-1e6},e.set(f,h)),h.members.push(i),n&&t===ft&&(h.extra=Math.max(h.extra||0,.24*i.h,i.w)),h.x0=Math.min(h.x0,i.x-i.w),h.x1=Math.max(h.x1,i.x+i.w),h.y0=Math.min(h.y0,i.y),h.y1=Math.max(h.y1,i.y+i.h),h.z0=Math.min(h.z0,i.z-i.d),h.z1=Math.max(h.z1,i.z+i.d)}let r=[...e.values()];r.sort((i,f)=>f.z0-i.z0);let c=0;for(let i of r){i.x=.5*(i.x0+i.x1),i.y=.5*(i.y0+i.y1),i.z=.5*(i.z0+i.z1),i.rx=i.x1-i.x,i.ry=i.y1-i.y,i.rz=i.z1-i.z,i.base=c,t===ft&&(n?i.cuts=Fn(i.members):i.members.sort((f,h)=>h.h-f.h));for(let f of i.members)s[c++]=f;i.count=i.members.length,i.members=null,i.seen=!1,i.hidden=!1}return r}var On=[7835971,12026710,5145658,8358738,9673589,8561739,9926449,6783356];function V0(s){return[s>>>16&255,s>>8&255,s&255]}function _n(s,t,n,e,o){let{sun:r,trees:c,snow:i,id:f}=e,h=V0(e.stone),a=V0(e.sunlight),l=V0(On[f]),u=f===3||f===1||f===6?[.49,.44,.61]:f===7?[.15,.284,.47]:[.412,.512,.632],{xyz:x,attrs:d}=t,b=x.length/3;for(let y=0;y<b;y++){let m=y*9,z=x[y*3],M=x[y*3+1],p=x[y*3+2],w=d[4*y]/127,I=d[4*y+1]/127,O=d[4*y+2]/127,R=(z-Bt)*.5|0,S=(Ft-p)*.5|0,k=(R|S)<0||R>=pt||S>=Ht?-4:(R+S*pt)*4,A=k<0?0:n[k+3]*.0022,E=k<0?0:n[k+2]*.0021,j=k<0?0:n[k+1]/255,H=k<0?0:n[k]*.0016,U=M<o,q=d[4*y+3]/127,V=K((q-.23)*1.3)*Math.max(0,w*r[0]+I*r[1]+O*r[2]),X=g((I-.37)*1.87),F=g((M-i+50-Math.max(0,.83-I)*316)/170)*g((I-.25)*1.76),Q=f===1?0:g((c-M+174)/263)*g((I-.47)*2.44);s[m]=z,s[m+1]=U?o:M,s[m+2]=p,s[m+3]=z*.032+p*.017-M*.021,s[m+4]=p*.027-z*.013+M*(f===1?.058:.039);let et=.84+.13*X+.105*Math.cos(z*.0235+M*.027+p*.0127);for(let st=0;st<3;st++){let ct=h[st]*(1-.27*X)+X*39,ut=l[st]*(1.12-(st===0?1:.91)*A+E*(st===0?.33:-.28));ct+=Q*(ut-ct),ct+=(248-ct)*F,ct+=j*(156-ct)*.68,U&&(ct=st===0?12:st===1?110:149);let vt=u[st]*(.77+I*.23)+a[st]*.00333*V;s[m+st+5]=Math.min(250,ct*et*(vt*(1-H))+(U?22:8))}s[m+8]=U?2:f===1?0:X}}function U1(s,t,n,e,o,r,c){let i=n.patches,f=s.memory,h=t(n.xyz.length*12),a=t(1089*s.point_size()),l=C0.map(({layout:u,offsets:x})=>{let d=t(u.length*4);new Uint32Array(f.buffer,d,u.length).set(u);let b=t(x.length*4);return new Uint32Array(f.buffer,b,x.length).set(x),{addr:d,n:u.length,spans:b}});_n(new Float32Array(f.buffer,h,n.xyz.length*3),n,e,o,r),s.survey(h,i.length);for(let u of i)u.v=h+36*u.offset;c.indices=l,c.scratch=a}function Un(s,t){let n=t===ft,e=t===zt,o=n?4:e?10:6,r=n?2:e?14:8,c=new Float32Array(s.length*9*o),i=new Uint32Array(s.length*3*r),f=_1(s,t),h=0,a=0;for(let l of s){let u=l.x,x=l.y,d=l.z,b=l.h,y=l.w,m=l.d,z=l.tile,M=(p,w,I,O,R,S,k,A,E=z)=>{c[h++]=p,c[h++]=w,c[h++]=I,c[h++]=O,c[h++]=R,c[h++]=S*l.light,c[h++]=k*l.light,c[h++]=A*l.light,c[h++]=E};if(n){let p=.25*(z%4)+.005,w=.005+.5*(1-(z>>2));M(u-y,x,d,p,w,156,170,172),M(u+y,x,d,p+.24,w,156,170,172),M(u+y,x+b,d+b*.238,p+.24,w+.49,304,323,312),M(u-y,x+b,d+b*.238,p,w+.49,304,323,312);for(let I of[0,1,2,0,2,3])i[a++]=I}else if(e){let p=b-l.roof+x,w=Math.max(1,Math.round(b/9)),I=0;for(let[O,R]of[[-y,m],[y,m],[y,-m],[-y,-m]])M(u+O,x,d+R,I++,0,146,153,191);I=0;for(let[O,R]of[[-y,m],[y,m],[y,-m],[-y,-m]])M(u+O,p,d+R,I++,w,237,211,189);M(u,x+b,d+m,.5,.5,253,150,112),M(u,x+b,d-m,2.5,.5,236,143,124);for(let O of[0,1,5,0,5,4,1,2,6,1,6,5,2,3,7,2,7,6,3,0,4,3,4,7,4,5,8,6,7,9,4,8,9,4,9,7,8,5,6,8,6,9])i[a++]=O}else{M(u,x,d,.5,0,91,97,102,0),M(u,x+b,d,.5,1,185,163,142,0),M(u-y,x+.45*b,d,0,.5,166,158,161,0),M(u+y,x+.55*b,d,1,.5,105,121,138,0),M(u,x+.6*b,d-m,.15,.21,143,137,133,0),M(u,x+.49*b,d+m,.72,.66,149,155,154,0);for(let p of[2,5,1,5,3,1,3,4,1,4,2,1,5,2,0,3,5,0,4,3,0,2,4,0])i[a++]=p}}for(let l of f)for(let u=0;u<l.count;u++){let x=(l.base+u)*r*3;for(let d=0;d<r*3;d++)i[x+d]+=o*u}return{a:c,ids:i,groups:f,stride:o,triangles:r}}function R1(s,t,n){let e=[];for(let o of[ft,zt,l0]){let{a:r,ids:c,groups:i,stride:f,triangles:h}=Un(n.filter(x=>x.type===o),o),a=t(r.byteLength),l=t(c.byteLength),u=t(Math.max(1,...i.map(x=>x.count*f))*s.point_size());new Float32Array(s.memory.buffer,a,r.length).set(r),new Uint32Array(s.memory.buffer,l,c.length).set(c);for(let x of i)x.v=a+x.base*f*36,x.ii=l+x.base*h*12,x.material=o===ft?1:o===zt?3:0,x.scratch=u,x.elements=h*3*x.count,x.limit=o===ft?2140:o===zt?3610:1150,e.push(x)}return e}function Z0(s){return"#"+s.toString(16).padStart(6,"0")}var K0=(s,t)=>typeof OffscreenCanvas<"u"?new OffscreenCanvas(s,t):Object.assign(document.createElement("canvas"),{width:s,height:t});async function W1(){let s=Uint8Array.from(atob("AGFzbQEAAAABMQdgAn9/AGAFfX19fX0Bf2AAAX9gBH9/f38AYAV/f39/fwBgA39/fwBgBn9/f39/fwADDAsAAQICAwQEBAUEBgQFAXABAQEFAwEAFAYJAX8BQYCAwAALB1YJBm1lbW9yeQIABnN1cnZleQAACG9jY2x1ZGVkAAEEYmFzZQACCnBvaW50X3NpemUAAwd0ZXh0dXJlAAQFYmVnaW4ABQZyZW5kZXIABgZyZWxpZWYACgrZRguLBAYCfwJ9BX8CfQN/CX1BACECQQAgADYCgIDAgABBACABQQAgAUGPBEkbIgM2AoSAwIAAAkAgA0UNAANAIAJBlAFsIgFBnIDAgABqIAAqAoAJIAAqAgAiBJNDAAAAP5QiBTgCACABQZCAwIAAaiIGIAUgBJI4AgAgAUGYgMCAAGogACoCCCAFkzgCACABQaSAwIAAaiEHQQAhCEEAIQlBACEKIAAqAgQiCyEMA0AgACAJQQN2QaDKAGwgCEEDcUGgAmxqaiENQQAhDiAAIApBA3RBGHFBJGxqIApBAXQiD0EYcUGkCWxqKgIEIgUhBANAIAUgDSAOaiIBQQRqKgIAIhCXIAFBKGoqAgAiEZcgAUHMAGoqAgAiEpcgAUHwAGoqAgAiE5cgAUGUAWoqAgAiFJcgAUG4AWoqAgAiFZcgAUHcAWoqAgAiFpcgAUGAAmoqAgAiF5cgAUGkAmoqAgAiGJchBSAEIBCWIBGWIBKWIBOWIBSWIBWWIBaWIBeWIBiWIQQgDkGkCWoiDkHE0wBHDQALIAcgD0ECdGoiASAEOAIAIAFBBGogBTgCACAIQQFqIQggCUECaiEJIAsgBZchCyAMIASWIQwgCkEBaiIKQRBHDQALIAYgCyAMk0MAAAA/lDgCECAGIAsgDJJDAAAAP5Q4AgQgAEGksgJqIQAgAkEBaiICIANHDQALCwvfBwoDfwp9AX8BfQF/BH0BfwN9DX8Be0EAIQUCQEEAKAKo4MSAACIGRQ0AQQAhBSACQQAoAqzgxIAAIgcqAgiTIQggASAHKgIEkyEJIAAgByoCAJMhCkEAKgK84MSAACELQQAqArjgxIAAIQwgBIwhDSADjCEOIAcqAiwhDyAHKgIoIRAgByoCJCERQQAoArTgxIAAIhKyIRNBACgCsODEgAAiFLIhFUMAAAAAIRZDAAAAACEXQwAAAAAhGEEAIRkDQCAQIAQgDSAZQQJxGyAJkiIClCARIAMgDiAZQQFxGyAKkiIBlJIgDyAOIAMgGUEESRsgCJIiAJSSIhpDAABIQl0NASAXIAsgByoCMEMAAIA/IBqVIhqUIhsgByoCHCAClCAHKgIYIAGUkiAHKgIgIACUkpSTIhyXIRcgFiAbIAcqAhAgApQgByoCDCABlJIgByoCFCAAlJKUIAySIgKXIRYgEyAcliETIBUgApYhFSAYIBqXIRggGUEBaiIZQQhHDQALQQEhHQJAIBP8ACIHQQIgB0ECShtBfmpBA3YiHiAX/ABBAmoiByASQX9qIBIgB0obQQhtIh9KDQAgGEMzM5M/lCECIBb8AEECaiIHIBRBf2ogFCAHShtBCG0iICAV/AAiB0ECIAdBAkobQX5qQQN2IiEgICAhShsgIWtBAWohIiAhQQN0ISMgBkECdCEkIBJBeGohJSAUQXhqISYgISAGIB5sakECdEHA4MSAAGohJ0EAIR1BACgCwODMgAAhKANAAkAgISAgSg0AICggHkEDdCIHICUgByAlSBsgFGxBAnRqISkgIyEFICchByAiIRIDQAJAIAcqAgAiASACYA0AICkgBSAmIAUgJkgbQQJ0aiIGKgIAIAJdDQQgByAG/QAAACAG/QAAEP3qASAGIBRBAnQiGWoiBv0AAAAgBv0AABD96gH96gEgBiAZaiIG/QAAACAG/QAAEP3qAf3qASAGIBlqIgb9AAAAIAb9AAAQ/eoB/eoBIAYgGWoiBv0AAAAgBv0AABD96gH96gEgBiAZaiIG/QAAACAG/QAAEP3qAf3qASAGIBlqIgb9AAAAIAb9AAAQ/eoB/eoBIAYgGWoiGf0AAAAgGf0AABD96gH96gEiKiAqICr9DQgJCgsMDQ4PAAECAwQFBgf96gEiKiAqICr9DQQFBgcAAQIDDA0ODwgJCgv96gH9HwAiATgCAAsgASACYEUNAyAFQQhqIQUgB0EEaiEHIBJBf2oiEg0ACwsgJyAkaiEnIB4gH04hHSAeIB9HIQcgHkEBaiEeIAcNAAsLIB1BAXEhBQsgBQsIAEGA48yAAAsEAEEwC5UCAwJ9An8CeyAAQThsIAFBA3RqIgFB1ODMgABqIAM2AgAgAUHQ4MyAAGogAjYCAAJAIABBAUoNACADRQ0AQzSAtztDZRniOyAAGyEEQwAABkNDAAAXQyAAGyEFIAMgA2wiAUEBIAFBAUsbIQZBACEHAkAgAUEESQ0AIAT9EyEIIAX9EyEJIAZBfHEiByEDIAIhAANAIAAgAP0AAgBBCP2tAf0M/wAAAP8AAAD/AAAA/wAAAP1O/fsBIAn95QEgCP3mAf0LAgAgAEEQaiEAIANBfGoiAw0ACyABIAdGDQELIAYgB2shAyACIAdBAnRqIQADQCAAIAAtAAGzIAWTIASUOAIAIABBBGohACADQX9qIgMNAAsLC+MBAQJ/QQAgAkEHakEIbSIFNgKo4MSAAEEAQQA2AujizIAAIANBB2pBCG0hBgJAAkACQCACQQhIDQAgA0EISA0AIAYgBWwiBUGBgAJJDQELQQBBADYCqODEgAAMAQtBwODEgABBACAFQQJ0/AsAC0EAIAA2AuzizIAAQQAgBDYCrODEgABBACABNgLA4MyAAEEAIAI2ArDgxIAAQQAgAzYCtODEgABBACACskMAAAA/lDgCuODEgABBACADskMAAAA/lDgCvODEgAAgAUEAIAIgA2xBAnQiAvwLACAAQQAgAvwLAAsnAEEAQQAoAvDizIAAQQFqNgLw4syAACAAIAEgAiADIAQQh4CAgAALnA4IDH8DfQN/AXsGfQF7BX0BeyOAgICAAEHwAGsiBSSAgICAAAJAIANFDQAgBUHoAGpBBGohBiAFQeAAakEEaiEHQQAhCANAIAJBCGooAgAiCUEwbCEKIAEgAkEEaigCACILQTBsaiEMAkAgASACKAIAIg1BMGxqIg4oAixBACgC8OLMgAAiD0YNACAOIAAgDUEkbGogBBCIgICAAAsgASAKaiEKAkAgDCgCLCAPRg0AIAwgACALQSRsaiAEEIiAgIAACwJAIAooAiwgD0YNACAKIAAgCUEkbGogBBCIgICAAAsCQCAMKAIoIgkgDigCKCILcSAKKAIoIg1xDQACQAJAIAQNAAJAIAkgC3IgDXJBAXEiEA0AIAoqAgQgDioCBCIRkyAMKgIAIA4qAgAiEpOUIAwqAgQgEZMgCioCACASk5RgDQMLAkAgDCoCJCIRQwAAgD9eIA4qAiQiEkMAAIA/XmogCioCJCITQwAAgD9eaiIUQQFNDQBBAiEUDAILAkAgFEUNAEEBIRQMAgsCQCARIBKSIBOSIhFDpptEPF9FDQBBACEUDAILQQFBAyARQ2Q7P0BgGyEUDAELIAkgC3IgDXJBAXEhECAOKgIk/AAhFAsCQCAQDQAgDiAMIAogBCAUEImAgIAADAELAkACQCALQQFxRQ0AIAUgDjYCaEEAIQsgBUHgAGohEEEBIRUgBiEWDAELIAUgDjYCYEEBIQtBACEVIAVB6ABqIRYgByEQCyAWIBAgCUEBcSIOGyAMNgIAIAVB6ABqIBUgDmoiDEECdGogBUHgAGogCyAOQQFzakECdGogDUEBcSIOGyAKNgIAAkAgDCAOakEBRw0AIAX9DLgeBT4AAAAAAAAAAAAAAAAiFyAFKAJgIgoqAgxDAACAPyAKKgIIlSIRlCAFKAJoIgwqAgwiGJNDuB4FPiAMKgIIIhmTIhogESAZk5UiEpQgGJIiG/0gASAKKgIQIBGUIAwqAhAiHJMgEpQgHJIiHf0gAv0LAjggBSAPNgJcIAVBADYCWCAFIAr9AAIYIAz9AAIYIh795QEgEv0T/eYBIB795AH9CwJIIAwqAgAhE0EAKgK44MSAACEfIAoqAgAhICAMKgIEISFBACoCvODEgAAhIiAKKgIEISMgBSAdQ2Mn9kCUOAJAIAUgG0NjJ/ZAlDgCPCAFQePO2IcENgI4IAUgIiAhICMgIpMgEZQgIZMgEpSSQ2Mn9kCUkjgCNCAFIB8gEyAgIB+TIBGUIBOTIBKUkkNjJ/ZAlJI4AjAgBSAXIBggBSgCZCIMKgIMQwAAgD8gDCoCCJUiEZQgGJMgGiARIBmTlSISlJIiGP0gASAcIAwqAhAgEZQgHJMgEpSSIhz9IAL9CwIIIAUgDzYCLCAFQQA2AiggBSAeIAz9AAIYIB795QEgEv0T/eYB/eQB/QsCGCAFICIgISAMKgIEICKTIBGUICGTIBKUkkNjJ/ZAlJI4AgQgBSAfIBMgDCoCACAfkyARlCATkyASlJJDYyf2QJSSOAIAIAVB487YhwQ2AgggBSAcQ2Mn9kCUOAIQIAUgGENjJ/ZAlDgCDCAFQTBqIAogDCAEIBQQiYCAgAAgBUEwaiAFIAwgBCAUEImAgIAADAELIAX9DLgeBT4AAAAAAAAAAAAAAAAiHiAFKAJgIgwqAgxDAACAPyAMKgIIlSIRlCIYIAUoAmgiCioCDCITk0O4HgU+IAoqAggiEpMgESASk5UiEpQgE5IiHP0gASAMKgIQIBGUIhkgCioCECITkyASlCATkiIa/SAC/QsCOCAFIA82AlwgBUEANgJYIAUgDP0AAhgiFyAK/QACGCIk/eUBIBL9E/3mASAk/eQB/QsCSCAKKgIAISFBACoCuODEgAAhEyAMKgIAIRsgCioCBCEiQQAqArzgxIAAIR8gDCoCBCEdIAUgGkNjJ/ZAlDgCQCAFIBxDYyf2QJQ4AjwgBUHjztiHBDYCOCAFIB8gIiAdIB+TIBGUIhwgIpMgEpSSQ2Mn9kCUkjgCNCAFIBMgISAbIBOTIBGUIiIgIZMgEpSSQ2Mn9kCUkjgCMCAFIB4gGCAFKAJsIgoqAgwiEpNDuB4FPiAKKgIIIiGTIBEgIZOVIhGUIBKSIhL9IAEgGSAKKgIQIiGTIBGUICGSIiH9IAL9CwIIIAUgDzYCLCAFQQA2AiggBSAXIAr9AAIYIh795QEgEf0T/eYBIB795AH9CwIYIAUgHyAcIAoqAgQiGJMgEZQgGJJDYyf2QJSSOAIEIAUgEyAiIAoqAgAiH5MgEZQgH5JDYyf2QJSSOAIAIAVB487YhwQ2AgggBSAhQ2Mn9kCUOAIQIAUgEkNjJ/ZAlDgCDCAFQTBqIAUgDCAEIBQQiYCAgAALIAJBDGohAiAIQQNqIgggA0kNAAsLIAVB8ABqJICAgIAAC4QFBAF/C30DfwJ7IABBACgC8OLMgAA2AixBACgCrODEgAAiAyoCLCEEIAMqAighBSADKgIkIQYgAyoCICEHIAMqAhwhCCADKgIYIQkgACADKgIQIAEqAgQgAyoCBJMiCpQgAyoCDCABKgIAIAMqAgCTIguUkiADKgIUIAEqAgggAyoCCJMiDJSSIAMqAjAiDZQiDjgCACAAIAggCpQgCSALlJIgByAMlJIgDYyUIgc4AgQgACAOQQAqArjgxIAAIgggBSAKlCAGIAuUkiAEIAyUkiIKjCILlF1BAXQgCkO4HgU+XSIPciAOIAggCpReQQJ0ciAHQQAqArzgxIAAIgUgCpReQQR0ciAHIAUgC5RdQQN0ciAKIAMqAjQiC0M9Cpc/lF5BBXRyNgIoQwAAAAAhBEMAAAAAQwAAgD9DAAAAACAKIAtD16OwP5SVIgtDAACAP15BAXEiEBsgC0MAAAAAXSIRGyIMIAwgCyAQGyARGyILQ1yPQr+UQ65H4T+SIAuUIQtD4XqUPiEMAkACQAJAIAJBfmoOAgEAAgsgASoCIEMAAIBBXQ0BQwrXIz8hDAsgAyoCOCAMlCEECyABKgIgIQYgA/1dAjwhEiAB/V0CFCETIAMqAkQhCSABKgIcIQwgAP0MAAAAAAAAAAAAAAAAAAAAACAK/SAAIAEqAgwiDf0gASABKgIQIASSIgT9IAL9CwIIIAAgEyASIBP95QEgC/0T/eYB/eQBIAwgCSAMkyALlJL9IAIgBv0gA/0LAhgCQCAPDQAgAEMAAIA/IAqVIgo4AgggACAEIAqUOAIQIAAgDSAKlDgCDCAAIAogB5QgBZI4AgQgACAKIA6UIAiSOAIACwuwHxEFfwF9A38BfQJ/CX0CewF9CXsBfwJ9AX8EfQR/AX0HfwF9AkBBACgCtODEgAAiBSAAIAEgACoCBCABKgIEXiIGGyIHIAIgByoCBCACKgIEXiIIGyIJKgIEIgpDAAAAv5KN/AAiCyAFIAtIGyIMIAIgByAIGyICIAEgACAGGyIBIAEqAgQgAioCBF4iBxsiDSoCBCIOQwAAAL+SjfwAIgBBACAAQQBKGyIPTA0AIAEgAiAHGyIQKgIAIhEgDSoCACISkyITIAogDpMiFJQgECoCBCIVIA6TIhYgCSoCACIXIBKTIhiUkyIZi0OuR2E9XQ0AIAn9AAIYIA39AAIYIhr95QEiG0MAAIA/IBmVIhwgE5T9EyId/eYBIBD9AAIYIBr95QEiHiAcIBiMlP0TIh/95gH95AEhICAJ/QACCCIhIA39AAIIIhr95QEiIiAd/eYBIBD9AAIIIiMgGv3lASIkIB/95gH95AEhJSAbIBwgFoyU/RMiH/3mASAeIBwgFJT9EyIb/eYB/eQBIR0gIiAf/eYBICQgG/3mAf3kASEeQwAAWEJDAAA0QkMAAKJCIANBA0YbIANBAUYbQQAoAqzgxIAAIgIqAjAgIyAa/eQBICH95AH9HwCUlSIcQwAA4D9eIBxDmplpQF5qIBxDMzPzQF5qIBxDAABoQV5qIBxDAADwQV5qIBxDAAB4Ql5qIQAgDyAMIBVDAAAAv5KN/AAiASAMIAFJGyAPIAFKGyEmIBggFJUhJwJAIAMNACAXIBGTIAogFZOVIShBBCAEQQFGIARBAkYiBhtBOGwgAEEDdCIBaiIHQdTgzIAAaigCACILQX9qIQMgB0HQ4MyAAGooAgAhKSALsiEUQwAAAD8gDpMhKkMAAAA/IBKTISsgEyAWlSEsQwAAgD8gAioCNCIKlSEXIApDZmYmP5QhLSAAQQQgAEEESRtBA3QiAEHE4syAAGooAgAiLkF/aiEvIAFBiOHMgABqKAIAITAgAEHA4syAAGooAgAhMSAuQQVssiEyQQAoAuzizIAAITNBACgCwODMgAAhNEEAKAKw4MSAACE1QQEhAQNAAkAgJiAMIAFBAXEiNhsiNyAPICYgNhsiOEwNAP0MAAAAAAAAAAAAAAAAAAAAACIhIDiyQwAAAD+SIgogDpMgJ5QgEpIiHP0gACAKIA0gECA2GyIBKgIEkyAsICggNhsiCpQgASoCAJIiE/0gASAhIBP9IAAgHP0gASAZQwAAAABeIgEbISIgISAnIAogARv9IAAgCiAnIAEb/SABISMgNSA4bCE5A0ACQCAi/QwAAAC/AAAAvwAAAL8AAAC//eQB/Wf9+AEiGv0bACIBQQAgAUEAShsiASA1IBr9GwEiACA1IABIGyIATg0AICAgKiA4spL9EyIa/eYBIB0gKyABs5L9EyIf/eYBIA39AAIY/eQB/eQBIRsgJSAa/eYBIB4gH/3mASAN/QACCP3kAf3kASEaIDUgOGwiByABaiECIAcgAGohByAzIAEgOWpBAnQiAWohACA0IAFqIQEDQAJAIBr9HwAiHCABKgIAXw0AICkgIUMAAIA/IByVIgogGv0fAZQiFiAUlP0gACAKIBr9HwKMlCIYIBSU/SAB/Wj9+AEiH/0bASADcSALbCAf/RsAIANxakECdCIIaigCACIJviETIAogF5QiEUMAAKC/lEMAAIA/kiIVQwAAAABdIQUCQAJAIARBA0YNACAJQQh2Qf8BcUGCf2qyQxe30TqUIBMgBhshEwwBCyAwIAhqKgIAIBOTQwAAgD9DAAAAACAb/R8DIjogOkMAAAAAXRsiOiA6QwAAgD9eG5QgE5IhEwtDAAAAACAVIAUbIRUCQCAGDQAgCkMAALBBYA0AIApDC7wyuZRDj8J1O5IgMSAvIBggMpSO/ABxIC5sQQJ0aiAvIBYgMpSO/ABxQQJ0ai0AAUHzfmqylCATkiETC0PNzEw9IBMgFZRDAACAP5IiEyATQ83MTD1dG/0TIBv95gH9+AEiHyAf/YUBIh8gH/1m/RsAIQUCQAJAIAogLV9FDQAgBUGAgIB4ciEFDAELIAVB////B3FDAAAAAEMAAIA/QwAAAABDPQo3QCARQz0KN0CUkyIKQwAAgD9eQQFxIgUbIApDAAAAAF0iCBsiEyATIAogBRsgCBtDAAB/Q5T8AEEYdHIhBQsgASAcOAIAIAAgBTYCAAsgAEEEaiEAIAFBBGohASAdIBv95AEhGyAeIBr95AEhGiACQQFqIgIgB0gNAAsLICIgI/3kASEiIDkgNWohOSA4QQFqIjggN0cNAAsLQQAhASA2DQAMAgsLAkAgA0EBRw0AIBcgEZMgCiAVk5UhOkMAAAA/IA6TIS1DAAAAPyASkyEyIBMgFpUhKkMAAIA/IAIqAjQiCpUhGCAKQ2ZmJj+UIREgAEEDdCIBQcThzIAAaigCACIGQX9qIQMgAUHA4cyAAGooAgAhCCAGsiITjCEUQQAoAuzizIAAITBBACgCwODMgAAhMUEAKAKw4MSAACEJIARBEEghC0EBIQEDQAJAICYgDCABQQFxIjUbIi4gDyAmIDUbIgRMDQD9DAAAAAAAAAAAAAAAAAAAAAAiISAEskMAAAA/kiIKIA6TICeUIBKSIhz9IAAgCiANIBAgNRsiASoCBJMgKiA6IDUbIgqUIAEqAgCSIhX9IAEgISAV/SAAIBz9IAEgGUMAAAAAXiIBGyEiICEgJyAKIAEb/SAAIAogJyABG/0gASEjIAkgBGwhLwNAAkAgIv0MAAAAvwAAAL8AAAC/AAAAv/3kAf1n/fgBIhr9GwAiAUEAIAFBAEobIgEgCSAa/RsBIgAgCSAASBsiAE4NACAgIC0gBLKS/RMiGv3mASAdIDIgAbOS/RMiH/3mASAN/QACGP3kAf3kASEbICUgGv3mASAeIB/95gEgDf0AAgj95AH95AEhGiAJIARsIgcgAWohAiAHIABqIQcgMCABIC9qQQJ0IgFqIQAgMSABaiEBA0ACQCAa/R8AIgogASoCAF8NACAIICFDAACAPyAKlSIcIBOUIBr9HwGU/SAAIBr9HwIgFJQgHJT9IAH9aP34ASIf/RsBIANxIAZsQQJ0aiAf/RsAIANxQQJ0aigCACIFQX9KDQBDAAAAACAcIBiUIhZDAACgv5RDAACAP5IiFSAVQwAAAABdGyEVAkACQCALDQBDAACAP0MAAAAAIAVBCHZB/wFxQfV+arJDWDm0PJQiFyAXQwAAAABdGyIXIBdDAACAP14bQ3sULj+UIAVB/wFxQYB/arJD0ETYOpSSIBWU/RP9DAAAdEMAAH9DAAB/QwAAAAAgG/3lAf3mASAb/eQBIR8MAQsgFUMnoIk7lP0TIAVB////B3H9Ef2JAf2pAf37Af3mAUMAAIA/IBWT/RP95AEgG/3mASEfCyAf/fgBIh8gH/2FASIfIB/9Zv0bACEFAkACQCAcIBFfRQ0AIAVBgICAeHIhBQwBCyAFQf///wdxQwAAAABDAACAP0MAAAAAQz0KN0AgFkM9CjdAlJMiHEMAAIA/XkEBcSIFGyAcQwAAAABdIikbIhUgFSAcIAUbICkbQwAAf0OU/ABBGHRyIQULIAEgCjgCACAAIAU2AgALIABBBGohACABQQRqIQEgHSAb/eQBIRsgHiAa/eQBIRogAkEBaiICIAdIDQALCyAiICP95AEhIiAvIAlqIS8gBEEBaiIEIC5HDQALC0EAIQEgNQ0ADAILCyADQQJGIgEgBEEPSnIhCCAXIBGTIAogFZOVITogA0EDRiAEQRBIcSEJQeABQagBIAEbIABBA3RqIgFB1ODMgABqKAIAIgZBf2ohCyAGQQJ1IgBBAyAEQQJ1a2whKSAAIARBA3FsIS8gAUHQ4MyAAGooAgAhBCAGsiIVjCEXQwAAAD8gDpMhLUMAAAA/IBKTITIgEyAWlSEqQwAAgD8gAioCNCIKlSEWIApDZmYmP5QhGEEAKALs4syAACE4QQAoAsDgzIAAITlBACgCsODEgAAhLkEBIQEDQAJAICYgDCABQQFxIjcbIjUgDyAmIDcbIjBMDQD9DAAAAAAAAAAAAAAAAAAAAAAiISAwskMAAAA/kiIKIA6TICeUIBKSIhz9IAAgCiANIBAgNxsiASoCBJMgKiA6IDcbIgqUIAEqAgCSIhP9IAEgISAT/SAAIBz9IAEgGUMAAAAAXiIBGyEiICEgJyAKIAEb/SAAIAogJyABG/0gASEjIC4gMGwhMQNAAkAgIv0MAAAAvwAAAL8AAAC/AAAAv/3kAf1n/fgBIhr9GwAiAUEAIAFBAEobIgEgLiAa/RsBIgAgLiAASBsiAE4NACAgIC0gMLKS/RMiGv3mASAdIDIgAbOS/RMiH/3mASAN/QACGP3kAf3kASEbICUgGv3mASAeIB/95gEgDf0AAgj95AH95AEhGiAuIDBsIgcgAWohAiAHIABqIQMgOCABIDFqQQJ0IgFqIQAgOSABaiEBA0ACQCAa/R8AIgogASoCAF8NAEMAAIA/IAqVIhwgGv0fApQhEyAcIBr9HwGUIRQCQAJAIAlFDQAgKSATjiATk0MQWHk+lEMIrHw+kiAVlPwAaiEHIC8gFCAUjpNDEFh5PpRD9P1UO5IgFZT8AGohBQwBCyAhIBQgFZT9IAAgEyAXlP0gAf1o/fgBIh/9GwEgC3EhByAf/RsAIAtxIQULQwAAAAAgHCAWlCIUQwAAoL+UQwAAgD+SIhMgE0MAAAAAXRshEyAEIAcgBmxBAnRqIAVBAnRqKAIAIQcCQAJAIAhFDQBDAACAP0MAAAAAIAdBCHZB/wFxQfV+arJDWDm0PJQiESARQwAAAABdGyIRIBFDAACAP14bQ3sULj+UIAdB/wFxQYB/arJD0ETYOpSSIBOU/RP9DAAAdEMAAH9DAAB/QwAAAAAgG/3lAf3mASAb/eQBIR8MAQsgE0M7x4A7lP0TIAdB////B3H9Ef2JAf2pAf37Af3mAUMAAIA/IBOT/RP95AEgG/3mASEfCyAf/fgBIh8gH/2FASIfIB/9Zv0bACEHAkACQCAcIBhfRQ0AIAdBgICAeHIhBwwBCyAHQf///wdxQwAAAABDAACAP0MAAAAAQz0KN0AgFEM9CjdAlJMiHEMAAIA/XkEBcSIHGyAcQwAAAABdIgUbIhMgEyAcIAcbIAUbQwAAf0OU/ABBGHRyIQcLIAEgCjgCACAAIAc2AgALIABBBGohACABQQRqIQEgHSAb/eQBIRsgHiAa/eQBIRogAkEBaiICIANIDQALCyAiICP95AEhIiAxIC5qITEgMEEBaiIwIDVHDQALC0EAIQEgNw0ACwsL4AMEAn8DfQN/An1BAEEAKALw4syAAEEBajYC8OLMgABBAEEAKALo4syAAEEBaiIGNgLo4syAACAAQQAoAoCAwIAAa0GksgJuIQcCQAJAAkAgBkEKSQ0AQQAoAqjgxIAARQ0AIAdBACgChIDAgABPDQAgB0GUAWwiB0GQgMCAAGoqAgAiCCAHQZSAwIAAaioCACAHQZiAwIAAaioCACIJIAdBnIDAgABqKgIAIgogB0GggMCAAGoqAgBDzcxMPZIQgYCAgAAhCwJAIANBmQNJDQAgCw0AIAVFDQIgB0GkgMCAAGohDCAKQwAAgD6UIQogBSEHA0BBASAHaCIGdEEAIAogBkEBdEEGcUF9arKUIAiSIAwgBkEDdGoiDUEEaioCACIOIA0qAgAiD5JDAAAAP5QgCSAKIAZBAXZBDnFBfWqylJMgCiAOIA+TQwAAAD+UQ83MTD2SEIGAgIAAGyAFcyEFIAdBf2ogB3EiBw0ACwsgCw0BCyAFRQ0AIAVB//8DRg0BA0AgACABIAIgBCAFaCIHQQJ0aigCACIGQQJ0aiAEIAUgB3ZBf3NoIAdqIgdBAnRqKAIAIAZrQQAQh4CAgABBfyAHdCAFcSIFDQALCw8LIAAgASACIANBABCHgICAAAs="),n=>n.charCodeAt(0)),{instance:t}=await WebAssembly.instantiate(s);return t.exports}var v0=class{constructor(t,n){this.canvas=t,this.g=t.getContext("2d",{alpha:!1,desynchronized:!0}),this.layer=K0(1,1),this.ctx=this.layer.getContext("2d"),this.api=n,this.point={},this.projected={},this.items=[],this.mem=n.memory}init(t,n,e){let{api:o}=this,{info:r,world:c,shade:i,maps:f}=t;this.info=r,this.world=c,this.pilot=new e0(n,e),this.leader=new e0(1,e),this.lead={},this.smoke=e1(),this.drift=new y0(r.id),this.fleck=Z0(z1[r.id]);let h=this.puff=K0(32,32),a=h.getContext("2d"),l=a.createRadialGradient(16,16,0,16,16,16);l.addColorStop(0,"#ffde6b"),l.addColorStop(.55,"#ff913183"),l.addColorStop(1,"#ff481000"),a.fillStyle=l,a.fillRect(0,0,32,32),this.sky=t.sky,this.skyColor=Z0(r.zenith),this.mist=Z0(r.haze),this.horizon=[.492,.418,.441,.585,.545,.57,.401,.503][r.id],this.lights=r.sun,this.tint=r.id===7?"#c3e2ff":"#f9f5ff";let u=o.base(),x=M=>{let p=u;return u+=M+15&-16,u>o.memory.buffer.byteLength&&o.memory.grow(Math.ceil((u-o.memory.buffer.byteLength)/65536)),p},d=t.mesh||x0(c.relief,i),b=k1(t);U1(o,x,d,t.photo,r,c.water,this),this.tiles=new u0(d.patches,d.xyz,{orderOnly:!0}),this.objects=R1(o,x,t.features),this.bridges=I1(o,x,b);let y=K0(1024,1024),m=y.getContext("2d",{willReadFrequently:!0});m.globalCompositeOperation="copy",m.imageSmoothingQuality="high";let z=0;for(let M of[0,1,4,5,3]){let p=f[M];for(let w=0;w<=6;w++){let I=1024>>w;m.drawImage(p,0,0,I,I);let O=x(I*I*4);new Uint8Array(o.memory.buffer,O,I*I*4).set(m.getImageData(0,0,I,I).data),o.texture(z,w,O,I)}z++}y.width=y.height=1,this.eye=x(72),this.color=u,this.w=this.h=0}resize(t,n){if(this.w===t&&this.h===n)return;this.w=this.canvas.width=this.layer.width=t,this.h=this.canvas.height=this.layer.height=n,this.depth=this.color+t*n*4;let e=this.depth+t*n*4,{mem:o}=this;e>o.buffer.byteLength&&o.grow(Math.ceil((e-o.buffer.byteLength)/65536)),this.view=new Float32Array(o.buffer,this.eye,18),this.z=new Float32Array(o.buffer,this.depth,t*n),this.frame=new ImageData(new Uint8ClampedArray(o.buffer,this.color,t*n*4),t,n)}backdrop(t,n){let e=this.w,o=this.h,r=this.g,c=t.focal*o,i=this.info.id,f=K(t.pitch,-1.3,1.3),a=i===3||i===5?1.6:i===2?1.19:1.045,l=1/Math.max(.78,Math.cos(f)),u=Math.PI*c*l,x=c/a*l,d=this.horizon+.055*(n.y-this.world.lz.y)/this.world.site.drop,b=Math.atan2(Math.sin(t.yaw),Math.cos(t.yaw)),y=u*(.5+b/Math.PI),m=x*(1-d-a*f);r.fillStyle=t.pitch<-.5?this.mist:this.skyColor,r.fillRect(0,0,e,o),r.save(),r.translate(e*.5,o*.5),r.rotate(-t.bank),r.drawImage(this.sky,-y,-m,u+.5,x),r.scale(-1,1),y<Math.max(e,o)&&r.drawImage(this.sky,y,-m,u+.75,x),u-y<Math.max(e,o)&&r.drawImage(this.sky,y-u*2,-m,u+.75,x),r.scale(-1,1);let z=r.createLinearGradient(0,x*.57-m,0,x*.969-m);if(z.addColorStop(0,this.mist+"00"),z.addColorStop(1,this.mist),r.fillStyle=z,r.fillRect(-2*e,x*.57-m,e*4,o*3+x),m<.75*o){let M=r.createLinearGradient(0,-m,0,x*.152-m);M.addColorStop(0,this.skyColor),M.addColorStop(1,this.skyColor+"00"),r.fillStyle=M,r.fillRect(-e,-m-1,e*2,x*.154)}r.restore()}drawObjects(t,n,e=0,o=1/0){let{api:r}=this;for(let c of t){let i=c.x-n.x,f=c.y-n.y,h=c.z-n.z,a=d0(c,i,f,h);a<e||a>=o||a>c.limit||!P0(c,n,i,f,h,0)||a>90&&r.occluded(c.x,c.y,c.z,Math.max(c.rx,c.rz)+.06,c.ry+.06)||r.render(c.v,c.scratch,c.ii,c.elements,c.material)}}draw(t,n,e,o,r,c,i){this.resize(e,o);let{g:f,api:h,view:a,tiles:l,info:u}=this;a[0]=n.x,a[1]=n.y,a[2]=n.z,a[3]=n.rx,a[4]=n.ry,a[5]=n.rz,a[6]=n.ux,a[7]=n.uy,a[8]=n.uz,a[9]=n.fx,a[10]=n.fy,a[11]=n.fz,a[12]=o*n.focal,a[13]=6150,a[14]=r,a[15]=u.haze>>>16,a[16]=u.haze>>8&255,a[17]=u.haze&255,l.refresh(n),h.begin(this.color,this.depth,e,o,this.eye),this.drawObjects(this.bridges,n,0,125);for(let d of l.order){if(!d.mask)continue;let b=this.indices[d.key];h.relief(d.v,this.scratch,b.addr,b.n,b.spans,d.mask)}this.drawObjects(this.bridges,n,125),this.drawObjects(this.objects,n),this.backdrop(n,t),this.ctx.putImageData(this.frame,0,0),f.drawImage(this.layer,0,0),this.paintLanding(t,n),this.drawDrift(t,n,r);let x=s1(this.track||this.world.guide,t,i,this.lead);x&&this.drawLeader(x,n,r),this.pilot.draw(f,t,n,e,o,r,c)}drawDrift(t,n,e){let{g:o,h:r,w:c,z:i,drift:f}=this,h=f.sample(t,n,e,r,c),a=f.points;if(h){o.save(),o.strokeStyle=this.fleck,o.lineCap="round";for(let l=0;l<h;l+=7){let u=a[l],x=a[l+1];if(i[(x|0)*c+(u|0)]*a[l+2]>1.001)continue;let d=a[l+3]*.37,b=a[l+4]*.37;o.globalAlpha=a[l+6]*.58,o.lineWidth=a[l+5],o.beginPath(),o.moveTo(u-d,x-b),o.lineTo(u+d,x+b),o.stroke()}o.restore()}}projectVisible(t,n){let e=Ut(n,t.x,t.y,t.z,this.w,this.h,this.projected);if(e.d<1||e.x<0||e.x>=this.w||e.y<0||e.y>=this.h)return!1;let o=this.z[(e.y|0)*this.w+(e.x|0)];return o<=0||o*e.d<=1.001}drawLeader(t,n,e){let{g:o,w:r,h:c}=this,i=this.projected,f=o1(this.track||this.world.guide,t,this.smoke);for(let h=f-1;h>=0;h--){let a=this.smoke[h];if(!this.projectVisible(a,n))continue;let l=a.size*c*n.focal/i.d;o.globalAlpha=a.alpha*g((i.d-2)/6),o.drawImage(this.puff,i.x-l,i.y-l,2*l,2*l)}this.projectVisible(t,n)&&(o.globalAlpha=t.opacity,this.leader.draw(o,t,n,r,c,e,!1)),o.globalAlpha=1}paintLanding(t,n){let{lz:e}=this.world,o=this.w,r=this.h,c=this.g,i=Ut(n,e.x,e.y+.088,e.z,o,r,this.projected);if(i.d<1||i.d>3850||i.x<-.5*o||i.x>o*1.5||i.y<-.7*r||i.y>1.6*r)return;let f=this.z[K(i.y|0,0,r-1)*o+K(i.x|0,0,o-1)];if(f>0&&1/f<i.d-22)return;let h=n.focal*r/i.d;c.save(),c.translate(i.x,i.y),c.rotate(-n.bank),c.scale(h,h*K((n.y-e.y)/i.d,.02,1.25)),c.fillStyle="#ef5522",c.strokeStyle="#fff",c.lineWidth=2,c.beginPath(),c.arc(0,0,9,0,Math.PI*2),c.fill(),c.stroke(),c.beginPath(),c.arc(0,0,20,0,Math.PI*2),c.stroke(),c.fillStyle="#fff";for(let a=0;a<4;a++)c.fillRect(-1,45,2,16),c.rotate(Math.PI*.5);c.restore()}dispose(){this.pilot?.dispose(),this.leader?.dispose(),this.layer.width=1,this.world=null}};postMessage({kind:"ready"});var Wt=null,X0=null,A0=0,Q0=null,D1=s=>{if(s)for(let t of Object.values(s))t?.close?.()};onmessage=async s=>{let t=s.data,{gen:n,kind:e}=t;try{if(e==="setup"){A0=n;let o=b1(t.id,t.dem,t.shade),r=g1(o.features);o.world.guide=t.guide;let c={gen:n,kind:"data",rows:r},i=[r.buffer];if(t.raster){let f=Wt?.api||await W1();if(n!==A0)return;Wt?.sky?.close?.(),Wt?.dispose(),X0??(X0=new OffscreenCanvas(1,1)),D1(Q0),Q0=t.sprites,(Wt=new v0(X0,f)).init({...o,maps:t.maps,sky:t.sky},t.kit,Q0),D1(t.maps)}else c.photo=o.photo,c.mesh=o.mesh,i.push(o.photo.buffer,o.mesh.xyz.buffer,o.mesh.attrs.buffer);postMessage(c,i)}else if(e==="track"&&n===A0&&Wt)Wt.track=t.track;else if(e==="frame"&&n===A0){let o=performance.now();Wt.draw(t.p,t.c,t.w,t.h,t.t,t.first,t.guide);let r=X0.transferToImageBitmap();postMessage({kind:"frame",gen:n,image:r,number:t.number,ms:performance.now()-o},[r])}}catch(o){postMessage({kind:"error",gen:n,message:o.message,stack:o.stack})}};})();
`],{type:"application/javascript"}));let t=this.worker=new Worker(this.workerUrl);t.onmessage=e=>{if(this.worker!==t){e.data?.image?.close?.();return}this.revoke(),e.data.kind!=="ready"&&this.message(e.data)},t.onerror=t.onmessageerror=e=>{this.worker===t&&(e.preventDefault?.(),this.reject||this.scenery>=0?this.fail(e.message||"Worker unavailable"):this.stopWorker())}}catch{this.stopWorker()}this.resize()}}revoke(){this.workerUrl&&URL.revokeObjectURL(this.workerUrl),this.workerUrl=null}stopWorker(){this.worker?.terminate(),this.worker=null,this.revoke(),this.busy=!1,this.pending=null,this.mail=this.blit=null,this.engine==="worker"&&(this.engine="local",this.canvas=Bu())}async setup(t,e,n,s){let r=this.worker,a=[];if(t.raster){let[o,c,l]=await Promise.all([k_(n),Promise.all(e.map(h=>createImageBitmap(h))),createImageBitmap(s)]);a=[...Object.values(o),...c,l],t.sprites=o,t.maps=c,t.sky=l}if(t.gen!==this.gen||r!==this.worker){for(let o of a)o.close?.();return null}return new Promise((o,c)=>{this.accept=o,this.reject=c,r.postMessage(t,a)})}onLost(t){t||(this.scenery=-1,this.lost=!0,this.error(new Error("WebGL context lost")))}async survey(t,e,n,s,r){let{world:a,shade:o}=await F0(e.site);if(this.gen!==t)return null;r(34,"\uBE5B\uACFC \uC9C0\uD615\uC744 \uB9DE\uCD94\uB294 \uC911");let[c,l,h]=n?await s:[];if(this.gen!==t)return null;let u,f=a.relief.dem;if(this.worker){let d={kind:"setup",gen:t,id:e.site,dem:f,shade:o,guide:n?a.guide:null,kit:e.kit,raster:n},g;try{let x=new Promise((m,p)=>{g=setTimeout(()=>p(Error("Terrain worker timeout")),9e3)});u=await Promise.race([this.setup(d,l,h,c),x])}catch{if(this.gen!==t)return null;this.stopWorker(),this.accept?.(null),this.accept=this.reject=null}finally{clearTimeout(g)}}return this.gen!==t?null:(u||(u=k0(e.site,f,o)),{world:a,shade:o,payload:u})}async load(t,e){if(this.lost&&(this.dispose(),this.lost=!1),this.init(),this.resize(),this.scenery===t.site&&this.world&&(this.kit===t.kit||this.viewport))return this.kit!==t.kit&&(this.viewport.pilotAt(t.kit),this.kit=t.kit),this.reset(),this.world;let n=++this.gen;this.scenery=-1;let s=Pn[t.site],r=!this.viewport,a=r?[...new Set([...Pu(t.kit),Pu(1)[0]])]:[];z0(s.sky,a),e(8,"\uC0B0\uC545 \uC9C0\uD615\uC744 \uBD88\uB7EC\uC624\uB294 \uC911");let o=Promise.all([ml(s.sky),Promise.all(nl.map(ml)),Promise.all(a.map(async x=>[x,await ml(x)])).then(Object.fromEntries)]),[c,[l,h,u]]=await Promise.all([this.survey(n,t,r,o,e),o]);if(this.gen!==n||!c)return null;let{world:f,shade:d,payload:g}=c;if(this.world=f,e(71,"\uBE44\uD589 \uC7A5\uBE44\uB97C \uD655\uC778\uD558\uB294 \uC911"),await Ou(),this.gen!==n)return null;if(gu(f,g.features),this.engine!=="worker"){let x={...g,maps:h,world:f,sky:l,info:s,shade:d};if(this.viewport){this.viewport.load(x,t.kit);let m=this.viewport,{renderer:p,lens:_,scene:y}=m;if(p.compileAsync){m.preparing=!0;try{await p.compileAsync(y,_)}finally{m.preparing=!1,m!==this.viewport&&m.dispose()}}}else{this.local?.dispose();let m=await A0();if(this.gen!==n)return null;this.local=new pl(this.canvas,m),this.local.init(x,t.kit,u)}}return this.gen!==n?null:(this.scenery=t.site,this.kit=t.kit,this.reset(),e(93,"\uC774\uB959 \uC9C0\uC810\uC744 \uD655\uC778\uD558\uB294 \uC911"),f)}reset(){this.follow.reset(),this.viewport?.follow.reset(),this.resetMetrics(),this.revision++,this.pending=null,this.dirty=!0}setTrack(t){this.viewport?.leader?this.viewport.leader.track=t:this.local?this.local.track=t:this.engine==="worker"&&this.worker&&this.worker.postMessage({kind:"track",gen:this.gen,track:t})}resetMetrics(){this.clock.reset()}snapshot(t){let e=this.stats;for(let n of["x","y","z","v","vx","vy","vz","terrainDistance","yaw","pitch","bank","flare","tuck","phase","phaseTime","time","opening","clearance","rollRate","brake","g"])e[n]=t[n];return e.impact=t.impact,e}draw(t,e,n,s){if(this.scenery<0)return null;let r=performance.now();if(this.dirty=!1,this.engine==="webgl"){let c=this.viewport.draw(t,e,n,s);return this.clock.sample(r,performance.now()-r),this.received++,c}let a=ws(t,Yi(t,s,this.pose),this.eye),o=this.follow.follow(this.world,t,a,e,this.aspect,n.first,n.look,s,n.motion);return this.engine==="local"?(this.local.draw(t,o,this.pw,this.ph,s,n.first,n.guide),this.clock.sample(r,performance.now()-r),this.received++):(this.pending={kind:"frame",gen:this.gen,number:this.revision,p:this.snapshot(t),c:o,w:this.pw,h:this.ph,t:s,first:n.first,guide:n.guide},this.send()),o}send(){if(this.busy||!this.pending||!this.worker)return;let t=this.pending;this.pending=null,this.busy=!0,this.started=performance.now(),this.worker.postMessage(t)}message(t){if(t.kind==="frame"){if(this.busy=!1,this.gen!==t.gen||t.number!==this.revision){t.image.close(),this.send();return}let e=t.image,n=this.canvas;(n.width!==e.width||n.height!==e.height)&&(n.width=e.width,n.height=e.height),this.mail?this.mail.transferFromImageBitmap(e):(this.blit.drawImage(e,0,0),e.close());let s=performance.now();this.clock.sample(s,t.ms),this.received++,this.delay=s-this.started,this.send(),this.present?.(),this.present=null;return}if(this.gen===t.gen){if(t.kind==="error"){this.fail(t.message);return}t.rows&&(t.features=N0(t.rows),t.rows=null),this.accept?.(t),this.accept=this.reject=null}}fail(t){let e=new Error(t);this.reject?(this.reject(e),this.reject=this.accept=null):this.error(e)}async prime(t,e){let n=this.gen;if(this.engine==="worker"){let s=new Promise((r,a)=>{let o=setTimeout(()=>a(Error("Raster startup timed out")),18e3);this.present=()=>{clearTimeout(o),r()}});this.draw(t,0,e,0),await s}else this.draw(t,0,e,0);this.gen===n&&(await Ou(),await Ou())}dispose(){this.gen++,this.scenery=-1,this.revision++,this.worker?.terminate(),this.worker=null,this.revoke(),this.viewport?.preparing||this.viewport?.dispose(),this.viewport=null,this.local?.dispose(),this.local=null,this.engine=null,this.world=null,this.accept?.(null),this.accept=this.reject=null,this.present?.(),this.present=null,this.busy=!1,this.pending=null,this.mail=this.blit=null}};var J0=["KeyA","KeyD","KeyW","KeyS","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"],$0={KeyC:"camera",Digit1:"first",Digit2:"quarter",Escape:"escape",KeyP:"pause",Space:"space",KeyZ:"rewind",KeyT:"pace",KeyR:"retry",KeyM:"mute",KeyH:"hud",KeyF:"expand",KeyE:"deploy",Enter:"enter"},Rs=i=>{i.cancelable&&i.preventDefault()};function N_(i,t=1){let e=Math.pow(nt((Math.abs(i)-.04)/.96),1.34);return Math.sign(i)*e*(1+(t-1)*(1-Math.min(1,e/.75)**2))}function O_(i,t,e,n){let s=Math.hypot(t,e)||1,r=Math.abs(e),a=n.assist!==!1,c=.12*(a?B((r/s-.8)/.18):0)*B((r-.43)/.34),l=N_(nt(s+c),n.sensitivity)/s,h=a?B((r-.18)/.3)*(1-B((Math.abs(t)/Math.max(.01,r)-.12)/.14)):0;i.a=nt(t*l*(1-h),-1,1),i.b=nt(e*l,-1,1)}var _l=class{constructor(t,e,n,s){this.element=t,this.options=e,this.mode=n,this.action=s,this.stick=document.querySelector("#stick"),this.thumb=document.querySelector("#thumb"),this.look={x:0,y:0,zoom:1},this.keys=new Set,this.touched=matchMedia("(pointer:coarse)").matches||navigator.maxTouchPoints>0,this.analog=this.touched,this.element.classList.toggle("touch",this.touched),this.reset(),t.addEventListener("pointerdown",r=>this.press(r)),addEventListener("pointermove",r=>this.move(r),{passive:!1});for(let r of["pointerup","pointercancel","lostpointercapture"])addEventListener(r,a=>this.release(a));addEventListener("keydown",r=>this.key(r,!0)),addEventListener("keyup",r=>this.key(r,!1)),t.addEventListener("contextmenu",Rs),t.addEventListener("wheel",r=>{(n()==="flying"||n()==="replay")&&!this.options.first&&(Rs(r),this.look.zoom=nt(this.look.zoom*Math.exp(r.deltaY*82e-5),.74,2.3))},{passive:!1})}reset(){this.keys.clear(),this.left=this.right=null,this.x=this.y=this.a=this.b=0,this.holdX=this.holdY=0,this.dx=this.dy=this.yaw=this.pitch=0,this.look.x=0,this.look.y=0,this.look.zoom=1,this.spring=!1,this.tilt=!1,this.keyMotion=!1,this.stick.classList.remove("press"),this.stick.style.removeProperty("transform"),this.thumb.style.transform="",this.atStop=!1,this.stick.classList.remove("stop")}key(t,e){let n=t.code;if(!e){this.keys.delete(n);return}if(!(t.ctrlKey||t.altKey||t.metaKey)&&!((n==="Enter"||n==="Space")&&t.target.matches("button:focus-visible,a:focus-visible,input"))&&!(t.target.matches('input[type="range"]')&&J0.includes(n))){if(J0.includes(n)){this.mode()==="flying"&&(Rs(t),this.analog=!1,this.keys.add(n));return}$0[n]&&(Rs(t),t.repeat||this.action($0[n]))}}press(t){if(t.target.closest("button,a,input,dialog,.modal,[data-no-drag]"))return;let e=this.mode(),n=e==="flying";if(!n&&e!=="replay"&&e!=="ready")return;let s=t.pointerType==="mouse",r=n&&(s&&t.button===0||!s&&t.clientX<innerWidth*.58),a=r?"left":"right";if(this[a]===null){t.pointerType==="touch"&&!this.touched&&(this.touched=!0,this.element.classList.add("touch")),Rs(t);try{this.element.setPointerCapture(t.pointerId)}catch{}if(this[a]=t.pointerId,r){this.analog=!0,this.stick.classList.add("press");let o=this.stick.getBoundingClientRect(),c=o.left+o.width*.5,l=o.top+o.height*.5;this.radius=o.width*.365;let h=Math.hypot(t.clientX-c,t.clientY-l)<o.width*.54;this.cx=h?c:nt(t.clientX,24,innerWidth-24),this.cy=h?l:nt(t.clientY,24,innerHeight-24),this.stick.style.transform="translate3d("+(this.cx-c)+"px,"+(this.cy-l)+"px,0)",this.updatePointer(t)}else this.sx=t.clientX,this.sy=t.clientY,this.baseYaw=this.look.x,this.basePitch=this.look.y,this.spring=!1}}updatePointer(t){let e=(t.clientX-this.cx)/this.radius,n=(t.clientY-this.cy)/this.radius,s=Math.hypot(e,n)||1,r=nt(s)/s;O_(this,e,n,this.options),this.thumb.style.transform="translate3d("+e*r*this.radius+"px,"+n*r*this.radius+"px,0)"}move(t){if(t.pointerId===this.left)Rs(t),this.updatePointer(t);else if(t.pointerId===this.right){Rs(t);let e=Math.max(300,Math.min(innerWidth,innerHeight)),n=this.options.first?1.19:Math.PI;this.yaw=nt(this.baseYaw+2.65*(t.clientX-this.sx)/e,-n,n),this.pitch=nt(this.basePitch-2.11*(t.clientY-this.sy)/e,-1.31,1.43)}}release(t){t.pointerId===this.right&&(this.right=null,this.spring=this.mode()!=="replay"),t.pointerId===this.left&&(this.left=null,this.a=this.b=0,this.thumb.style.transform="",this.atStop=!1,this.stick.classList.remove("stop"),this.stick.style.removeProperty("transform"),this.stick.classList.remove("press"))}poll(t){let e=this.keys,n=Number(e.has("ArrowRight")||e.has("KeyD"))-Number(e.has("ArrowLeft")||e.has("KeyA")),s=Number(e.has("ArrowDown")||e.has("KeyS"))-Number(e.has("ArrowUp")||e.has("KeyW"));this.holdX=n&&n===this.dx?this.holdX+t:0,this.holdY=s&&s===this.dy?this.holdY+t:0,this.dx=n,this.dy=s;let r=this.options.sensitivity,a=n*(.36*r+(1-.36*r)*B(this.holdX/(.94+(1-r)*.4))),o=s*(.57+.43*B(this.holdY/(.62+(1-r)*.28)));this.x=nt(this.a+a,-1,1),this.y=nt(this.b+o,-1,1)*(this.options.reverse?-1:1);let c=Math.abs(this.y)>=.86;if(c!==this.atStop&&(this.atStop=c,c?this.stick.classList.add("stop"):this.stick.classList.remove("stop")),this.left===null&&(this.keyMotion||n||s)){this.keyMotion=!!(n||s);let h=36.5/37*100/Math.max(1,Math.hypot(a,o));this.thumb.style.transform=this.keyMotion?"translate3d("+a*h+"%,"+o*h+"%,0)":""}this.spring&&(this.yaw=this.pitch=0);let l=this.spring?6.5:23;Math.abs(this.look.x-this.yaw)>1e-4?this.look.x=bn(this.look.x,this.yaw,l,t):this.look.x=this.yaw,Math.abs(this.look.y-this.pitch)>1e-4?this.look.y=bn(this.look.y,this.pitch,l,t):this.look.y=this.pitch}};var Pr="#0a1219",Is="#f4fcf8",Ml="#8debd1",B_="#ff6129",bl='Barlow, KR, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif',K0=2*Math.PI,wl=i=>i&&Number.isFinite(i.x)&&Number.isFinite(i.z);function V_(i,t,e,n){let s=Math.min(i.exit.x,i.lz.x-i.lz.r),r=Math.max(i.exit.x,i.lz.x+i.lz.r),a=Math.max(i.exit.z,i.lz.z+i.lz.r),o=Math.min(i.exit.z,i.lz.z-i.lz.r);function c(d){wl(d)&&(s=Math.min(s,d.x),r=Math.max(r,d.x),a=Math.max(a,d.z),o=Math.min(o,d.z))}if(t)for(let d of t)c(d);c(e);let l=Math.ceil(Math.max((a-o)/.79,(r-s)/(.72*n),400)/100)*100,h=l*n,u=Math.round((s+r-h)/2/20)*20,f=Math.round((a+o-l)/2/20)*20;return{left:u,top:f,width:h,height:l}}function H_(i,t,e,n,s,r){let a=e.left-.5*r,o=.5*r-e.top,c=t.relief,l=n+2;if(!c||a<-8192||o>12288||a+(n+1)*r>8192||o-(s+1)*r<-4096){for(let u=0,f=0;u<s+2;u++)for(let d=0;d<n+2;d++)i[f++]=t.ground(a+d*r,u*r-o);return}let h=c.dem;for(let u of c.leaves){let f=Math.max(0,Math.ceil((u.x-a)/r)),d=Math.min(n+2,Math.ceil((u.x+u.size-a)/r)),g=Math.max(0,Math.ceil((o-u.z-u.size)/r)),x=Math.min(s+2,Math.ceil((o-u.z)/r));if(!(f>=d||g>=x))for(let m=g;m<x;m++){let p=(o-u.z-m*r)/u.step,_=Math.min(me-1,p|0),y=p-_,v=u.offset+_*Wt;for(let w=f;w<d;w++){let S=(a-u.x+w*r)/u.step,A=Math.min(me-1,S|0),R=S-A,b=v+A;i[m*l+w]=R+y<1?h[b]+R*(h[b+1]-h[b])+y*(h[b+Wt]-h[b]):h[b+Wt+1]+(1-R)*(h[b+Wt]-h[b+Wt+1])+(1-y)*(h[b+1]-h[b+Wt+1])}}}}function G_(i,t,e,n,s){let r=i.createImageData(n,s),a=r.data,o=n+2,c=new Float32Array(o*(s+2)),l=e.width/n,h=t.lz.y,u=1/(t.exit.y-h),f=t.water;H_(c,t,e,n,s,l);let d=0,g=e.width>6400?200:100;for(let x=0;x<s;x++){let m=(x+1)*o+1;for(let p=0;p<n;p++,m++){let _=c[m],y=c[m-1],v=c[m+1],w=c[m-o],S=c[m+o],A=(v-y)*.5,R=(S-w)*.5,b=Math.sqrt(A*A+R*R),M=nt((_-h)*u),C=(A*.73+R*.51+.45*l)/Math.sqrt(b*b+l*l),L=nt((4*_-w-v-S-y)*.23/l,-.8,.8),D=(C-.38)*(21+20*M)+14*L,U=Math.round(_/g),F=Math.abs(_-U*g),z=U%5===0,W=nt(1.07-F/Math.max(.03,b*(z?1.23:.95)))*nt(b/2)*nt((g-b)/(.75*g)),N=D+W*(z?87:47),X=12+43*M+N,it=32+52*M+N*1.06,vt=30+46*M+N,St=nt(1.15-Math.abs(_-f)/Math.max(.35,b*1.05));if(_<f){let $=nt(1-(f-_)/64);X=4+$*3,it=24+$*40,vt=32+$*46}let Rt=(2*p-n)/n,Xt=(2*x-s)/s,Nt=1-.31*(Rt*Rt+Xt*Xt);a[d++]=Math.max(5,(X+St*57)*Nt),a[d++]=Math.max(10,(it+St*103)*Nt),a[d++]=Math.max(12,(vt+St*103)*Nt),a[d++]=255}}return r}function Xn(i,t,e,n,s){i.moveTo(t,e),i.lineTo(n,s)}function W_(i,t,e,n){if(n?.length){i.beginPath();for(let s of n){let r=Math.max(.4,s.w*e),a=Math.max(.4,s.d*e);i.rect((s.x-t.left)*e-r,(s.z-t.top)*e-a,2*r,2*a)}i.fillStyle="rgba(172,193,184,.31)",i.fill()}}function X_(i,t,e,n,s){let r=t.width>6400?1e3:500,a=r*s,o=Math.ceil(t.left/r)*a-t.left*s,c=Math.ceil(t.top/r)*a-t.top*s;i.beginPath();for(let h=o;h<e;h+=a)Xn(i,h,0,h,n);for(let h=c;h<n;h+=a)Xn(i,0,h,e,h);i.strokeStyle="rgba(186,224,203,.16)",i.lineWidth=.65,i.stroke(),i.beginPath();for(let h=o;h<e;h+=a){Xn(i,h,0,h,6),Xn(i,h,n,h,n-6);for(let u=c;u<n;u+=a)Xn(i,h-1.8,u,h+1.8,u),Xn(i,h,u-1.8,h,u+1.8)}for(let h=c;h<n;h+=a)Xn(i,0,h,6,h),Xn(i,e,h,e-6,h);i.lineWidth=.85,i.strokeStyle="rgba(198,231,214,.42)",i.stroke(),i.save(),i.translate(17,n-17),i.fillStyle=Is,i.font="700 11px "+bl,i.lineJoin="round",i.textAlign="left",i.lineWidth=2,i.strokeStyle=Pr;let l=r===500?"500 m":"1 km";i.strokeText(l,-1,-8),i.fillText(l,-1,-8),i.fillRect(0,0,a,2.7),i.fillStyle=Pr,i.fillRect(a*.5,.7,a*.5-.7,1.3),i.restore(),i.save(),i.translate(e-24,32),i.fillStyle=Is,i.textAlign="center",i.font="800 13px "+bl,i.strokeStyle=Pr,i.lineWidth=2,i.strokeText("N",0,-6),i.fillText("N",0,-6),i.beginPath(),i.moveTo(0,-2),i.lineTo(6,15),i.lineTo(0,11),i.lineTo(-6,15),i.closePath(),i.stroke(),i.fill(),i.fillStyle="#849991",i.beginPath(),i.moveTo(0,-2),i.lineTo(0,11),i.lineTo(-6,15),i.closePath(),i.fill(),i.restore()}function q_(i,t,e,n,s,r,a,o){let c=n?1:-1;if(i<98)return 1;if(i>e-98)return-1;function l(h){if(!wl(h)||Math.abs((h.z-s.top)*r-t)>15)return;let u=(h.x-s.left)*r-i;Math.abs(u)>15&&Math.abs(u)<91&&(c-=2*Math.sign(u))}if(a)for(let h of a)l(h);return l(o),c>0?1:-1}function Y_(i,t,e,n,s,r,a){let o=r?Ml:Is,c=s+14;if(i.save(),i.translate(e,n),i.beginPath(),Xn(i,a*(s+3),0,a*c,0),i.strokeStyle=o,i.lineWidth=.9,i.stroke(),r){i.beginPath(),i.arc(0,0,s,0,K0),i.fillStyle="#5af2ba28",i.fill(),i.strokeStyle=Ml,i.lineWidth=1.25,i.stroke(),i.beginPath();for(let u=0;u<4;u++)Xn(i,0,s-3,0,s+3),i.rotate(Math.PI/2);i.stroke(),i.fillStyle=Ml,i.fillRect(-1.65,-1.65,3.3,3.3)}else i.beginPath(),i.moveTo(-s,s*.64),i.lineTo(0,-s),i.lineTo(s,s*.64),i.closePath(),i.fillStyle=Pr,i.fill(),i.strokeStyle=Is,i.lineWidth=1.75,i.stroke(),i.fillStyle=Is,i.fillRect(-1.25,-1,2.5,2.5);i.translate((c+5)*a,0),i.textAlign=a>0?"left":"right",i.lineJoin="round",i.font="800 13px "+bl,i.fillStyle=o,i.strokeStyle="#030b0de8",i.lineWidth=3;let l=r?"\uCC29\uB959":"\uC774\uB959";i.strokeText(l,0,-2),i.fillText(l,0,-2);let h=String(Math.round(t.y)).replace(/(\d)(\d{3})$/,"$1,$2")+" m";i.font="600 12px "+bl,i.fillStyle=Is,i.strokeText(h,0,13),i.fillText(h,0,13),i.restore()}function Z_(i,t,e,n,s){let r=u=>(u.x-t.left)*e,a=u=>(u.z-t.top)*e,o=wl(s)&&s.phase!=="ready",c,l;if(i.beginPath(),n)for(let u of n)wl(u)&&(l?i.lineTo(r(u),a(u)):i.moveTo(r(u),a(u)),c=l,l=u);let h=o?s:l;if(!(!h||!o&&!c))return o&&l&&i.lineTo(r(h),a(h)),i.lineJoin="round",i.lineCap="round",i.lineWidth=5,i.strokeStyle="#020909b8",i.stroke(),i.lineWidth=2.8,i.strokeStyle=B_,i.stroke(),{pilot:h,previous:c}}function J_(i,t,e,n,{pilot:s,previous:r}){if(i.save(),i.translate((s.x-t.left)*e,(s.z-t.top)*e),n?.landing||n?.impact||n?.phase==="landed"||n?.phase==="crashed")i.beginPath(),i.arc(0,0,4.5,0,K0);else{let a=Number.isFinite(n?.yaw)?n.yaw:r?Math.atan2(s.x-r.x,r.z-s.z):0;i.rotate(a),i.beginPath(),i.moveTo(0,-10),i.lineTo(6.3,6.8),i.lineTo(0,3.7),i.lineTo(-6.3,6.8),i.closePath()}i.lineWidth=3,i.strokeStyle=Pr,i.stroke(),i.fillStyle="#fff",i.fill(),i.restore()}var Sl=class{constructor(t,e){this.world=t,this.canvas=e,this.ctx=e.getContext("2d",{alpha:!1}),this.lots=t.contacts?.sites.filter(n=>n.type===Ie)}draw(t=null,e=null){if(!this.ctx)return;let{width:n,height:s}=this.canvas;if(!n||!s)return;let r=this.ctx,a=this.world,o=V_(a,t,e,n/s),c=[n,s,o.left,o.top,o.width,o.height].join("/");if(c!==this.key){let m=a.relief?416:206,p=Math.min(1,m/Math.max(n,s)),_=Math.max(1,Math.round(n*p)),y=Math.max(1,Math.round(s*p));if(this.image=G_(r,a,o,_,y),this.buffer=null,p<1&&typeof OffscreenCanvas=="function"){let v=new OffscreenCanvas(_,y),w=v.getContext("2d",{alpha:!1});w&&(w.putImageData(this.image,0,0),this.buffer=v,this.image=null)}this.key=c}r.save(),r.setTransform(1,0,0,1,0,0),r.imageSmoothingEnabled=!0,this.buffer?r.drawImage(this.buffer,0,0,n,s):(r.putImageData(this.image,0,0),(this.image.width!==n||this.image.height!==s)&&r.drawImage(this.canvas,0,0,this.image.width,this.image.height,0,0,n,s));let l=Math.min(n,s)/360,h=n/l,u=s/l,f=h/o.width;r.scale(l,l),W_(r,o,f,this.lots),X_(r,o,h,u,f);let d=m=>(m.x-o.left)*f,g=m=>(m.z-o.top)*f;for(let m of a.spans||[]){let p=f*m.half;r.beginPath(),Xn(r,d(m)-p,g(m),d(m)+p,g(m)),r.strokeStyle=Pr,r.lineWidth=5,r.stroke(),r.strokeStyle=e?.passMask&1<<m.id?Ml:Is,r.lineWidth=2.2,r.stroke()}let x=Z_(r,o,f,t,e);for(let m of[a.exit,a.lz]){let p=m===a.lz,_=d(m),y=g(m),v=q_(_,y,h,p,o,f,t,e);Y_(r,m,_,y,p?Math.max(7,m.r*f):7,p,v)}x&&J_(r,o,f,e,x),r.restore()}dispose(){this.ctx=this.world=this.canvas=this.buffer=this.image=this.lots=null}};var cn=(i,t,e="",n="secondary")=>'<button class="'+n+'" id="'+i+'">'+(e?Me(e):"")+t+"</button>",Ki=(i,t,e="")=>'<div class="pair"><small>'+i+"</small><strong>"+t+"</strong> "+e+"</div>",j0=(i,t,e)=>'<div class="switch">'+t.map(([n,s,r])=>"<button data-"+i+'="'+s+'" aria-pressed="'+(e===s)+'">'+(r?Me(r):"")+n+"</button>").join("")+"</div>",$_=i=>j0("view",[["1\uC778\uCE6D","first","pilot"],["\uCFFC\uD130\uBDF0","quarter","perspective"]],i.first?"first":"quarter"),qn=(i,t,e,n)=>'<button class="option" data-key="'+i+'" role="switch" aria-checked="'+n+'"><span>'+t+(e?"<small>"+e+"</small>":"")+"</span><i></i></button>",Tl=()=>"<footer>"+cn("ok","\uC644\uB8CC","","primary")+"</footer>",Al=class{constructor(t){this.opt=t,this.el=et("panel"),this.chart=null,this.kind=null,this.before=null}close(){this.chart?.dispose(),this.chart=null,this.el.hidden=!0,this.el.innerHTML="",this.kind=null,this.before?.focus?.({preventScroll:!0}),this.before=null}show(t,e,n,s,r="",a=!0){let o=this.kind===t,c=o?this.el.querySelector(".inside")?.scrollTop:0,l=o?[...this.el.querySelectorAll("button")].indexOf(document.activeElement):-1,h=this.el.hidden?document.activeElement:null;h&&(this.before=h),this.chart?.dispose(),this.chart=null,this.kind=t,this.el.dataset.kind=t,this.el.innerHTML='<div class="modal '+t+'"><header><div><span class="eyebrow">'+n+'</span><h2 id="panel-title">'+e+"</h2></div>"+(a?'<button id="close" class="tool" aria-label="\uB2EB\uAE30">'+Me("close")+"</button>":"")+'</header><div class="inside">'+s+"</div>"+r+"</div>",this.el.hidden=!1,this.el.querySelector(".inside").scrollTop=c||0,this.el.querySelectorAll("button")[Math.max(0,l)]?.focus({preventScroll:!0})}open(t,e){let n=this.opt;switch(t){case"choose":this.show(t,"\uC774\uB959 \uC9C0\uC810","JUMP SITES",'<div class="site-grid">'+Ze.map((s,r)=>'<button data-site="'+r+'" aria-pressed="'+(n.site===r)+'"><img draggable="false" alt="" src="'+Hn(Pn[r].preview)+'"><span><small>'+s.origin+"</small><b>"+s.name+"</b><em>"+$i(s.altitude)+" m</em></span>"+(n.challenges?Pa(r,is(r).mask,!1,is(r).perfect):"")+(n.site===r?"<i>"+Me("check")+"</i>":"")+"</button>").join("")+"</div>");break;case"kits":this.show(t,"\uC288\uD2B8 \uC0C9\uC0C1","FLIGHT SUIT",'<div class="kit-grid">'+en.map((s,r)=>'<button data-kit="'+r+'" aria-pressed="'+(n.kit===r)+'"><img draggable="false" alt="" src="'+Hn(Ul[r])+'"><b><i style="background:#'+s.color.toString(16).padStart(6,"0")+'"></i>'+s.name+"</b></button>").join("")+"</div>",Tl());break;case"settings":this.show(t,"\uBE44\uD589 \uC124\uC815","SETTINGS",'<div id="options">'+(e.personalTrack?qn("track","\uB0B4 \uAE30\uB85D \uB530\uB77C \uB0A0\uAE30","\uC774 \uC9C0\uC810\uC5D0\uC11C \uC138\uC6B4 \uCD5C\uACE0 \uADFC\uC811 \uBE44\uD589 \uAE30\uB85D\uC744 \uC120\uB3C4 \uD30C\uC77C\uB7FF \uB300\uC2E0 \uD45C\uC2DC\uD569\uB2C8\uB2E4.",e.chasing):"")+qn("guide","\uC120\uB3C4 \uD30C\uC77C\uB7FF",e.chasing?"\uB0B4 \uAE30\uB85D \uB530\uB77C \uB0A0\uAE30\uB97C \uB044\uBA74 \uC801\uC6A9\uB429\uB2C8\uB2E4.":"\uBE44\uD589 \uB3C4\uC804\uC744 \uCF1C\uBA74 \uC544\uCE58\uC640 \uADFC\uC811 \uC120\uD68C \uD0C0\uC774\uBC0D\uB3C4 \uC548\uB0B4\uD569\uB2C8\uB2E4.",n.guide)+qn("challenges","\uBE44\uD589 \uB3C4\uC804","\uADFC\uC811 \uAC70\uB9AC\uC640 \uC544\uCE58 \uD1B5\uACFC, \uCC29\uB959 \uBAA9\uD45C\uB97C \uD45C\uC2DC\uD569\uB2C8\uB2E4.",n.challenges)+qn("assist","\uC790\uC138 \uC548\uC815\uD654","\uC120\uD68C\uB97C \uC548\uC815\uC2DC\uD0A4\uACE0 \uC2A4\uD2F1\uC744 \uC704\uC544\uB798\uB85C \uBC00 \uB54C \uBBF8\uC138\uD55C \uC88C\uC6B0 \uD754\uB4E4\uB9BC\uC744 \uC904\uC5EC \uC90D\uB2C8\uB2E4.",n.assist)+qn("autoDeploy","\uB099\uD558\uC0B0 \uC790\uB3D9 \uC804\uAC1C","\uACC4\uACE1 \uC544\uB798 \uD3C9\uC9C0\uC5D0 \uC811\uADFC\uD558\uBA74 \uC790\uB3D9\uC73C\uB85C \uD3BC\uCE69\uB2C8\uB2E4.",n.autoDeploy)+qn("reverse","\uC0C1\uD558 \uC870\uC791 \uBC18\uC804",n.reverse?"\uC704\uB85C \uBC00\uC5B4 \uC0C1\uC2B9\uD558\uACE0 \uC544\uB798\uB85C \uB2F9\uACA8 \uAE09\uAC15\uD558\uD569\uB2C8\uB2E4.":"\uC704\uB85C \uBC00\uC5B4 \uAE09\uAC15\uD558\uD558\uACE0 \uC544\uB798\uB85C \uB2F9\uACA8 \uC0C1\uC2B9\uD569\uB2C8\uB2E4.",n.reverse)+'<div class="sensitivity"><span>\uC870\uC885 \uAC10\uB3C4</span>'+j0("gain",[["\uB0AE\uAC8C",.65],["\uBCF4\uD1B5",1],["\uB192\uAC8C",1.35]],n.sensitivity)+"</div>"+qn("motion","\uCE74\uBA54\uB77C \uC6C0\uC9C1\uC784","\uAE30\uC6B8\uAE30\uC640 \uD48D\uC555\uC5D0 \uB530\uB978 \uC2DC\uC57C \uBCC0\uD654",n.motion)+qn("hud","\uBE44\uD589 \uACC4\uAE30","\uC18D\uB3C4\uC640 \uACE0\uB3C4, \uCC29\uB959\uC7A5 \uBC29\uD5A5",n.hud)+qn("fps","\uD504\uB808\uC784 \uCE21\uC815","FPS\uC640 \uCD5C\uADFC \uD504\uB808\uC784 \uC2DC\uAC04\uC758 95\uBC31\uBD84\uC704\uC218",n.fps)+qn("sound","\uBE44\uD589 \uD6A8\uACFC\uC74C","\uD48D\uC555, \uBC14\uB78C\uACFC \uC288\uD2B8 \uC18C\uB9AC",n.sound)+qn("music","\uBC30\uACBD \uC74C\uC545","\uBE44\uD589 \uC911\uC5D0\uB9CC \uC7AC\uC0DD\uD569\uB2C8\uB2E4.",n.music)+"</div>"+(e.mode==="title"?'<button id="bench">\uC2DC\uC810\uBCC4 \uC131\uB2A5 \uD14C\uC2A4\uD2B8 <span>\uC57D 18\uCD08</span>'+Me("right")+"</button>":""),Tl());break;case"scores":{let{rows:s,world:r}=e.check,a=e.stage.canvas,o=e.stage.engine==="webgl"?"WebGL 2":"\uC18C\uD504\uD2B8\uC6E8\uC5B4 \uB80C\uB354\uB9C1",c=f=>"<tr><td>"+(f.first?"1\uC778\uCE6D":"\uCFFC\uD130\uBDF0")+"</td><td>"+(f.count?f.hz.toFixed(1):"\u2014")+"</td><td>"+(f.count?f.p95.toFixed(1)+" ms":"\u2014")+"</td><td>"+(f.count?(100*f.long/f.count).toFixed(1)+"%":"\u2014")+"</td></tr>",l="<table><thead><tr><th>\uC2DC\uC810</th><th>\uD3C9\uADE0 FPS</th><th>P95</th><th>25 ms \uCD08\uACFC</th></tr></thead><tbody>"+s.map(c).join("")+"</tbody></table>",h="<p>"+r.site.name+" \xB7 "+o+" \xB7 "+a.width+" \xD7 "+a.height+"</p>";this.show(t,"\uC2DC\uC810\uBCC4 \uC131\uB2A5","FRAME TIMING",h+l+'<p class="fine">\uAC19\uC740 \uAD6C\uAC04\uC744 \uAC01 8\uCD08\uAC04 \uBE44\uD589\uD558\uBA70 \uBE0C\uB77C\uC6B0\uC800\uC5D0 \uC0C8 \uD504\uB808\uC784\uC774 \uC804\uB2EC\uB41C \uAC04\uACA9\uC744 \uC7C0\uC2B5\uB2C8\uB2E4. P95\uB294 \uCE21\uC815\uD55C \uAC04\uACA9\uC758 95%\uAC00 \uC774 \uC2DC\uAC04 \uC774\uB0B4\uC600\uB2E4\uB294 \uB73B\uC785\uB2C8\uB2E4. 60 FPS\uC758 \uD55C \uD504\uB808\uC784\uC740 \uC57D 16.7 ms\uC785\uB2C8\uB2E4.</p>',"<footer>"+cn("bench","\uB2E4\uC2DC \uCE21\uC815","retry")+cn("home","\uC2DC\uC791 \uD654\uBA74","","primary")+"</footer>");break}case"help":{let s=n.reverse?"\uC0C1\uC2B9":"\uAE09\uAC15\uD558",r=n.reverse?"\uAE09\uAC15\uD558":"\uC0C1\uC2B9",a=[["launch","\uC774\uB959","\uC808\uBCBD\uC5D0\uC11C \uB6F0\uC5B4\uB0B4\uB9AC\uBA74 \uC911\uB825\uC73C\uB85C \uAC00\uC18D\uD569\uB2C8\uB2E4. \uBC14\uB78C\uC744 \uBC1B\uC740 \uC288\uD2B8\uAC00 \uD3B4\uC9C0\uBA74\uC11C \uD65C\uACF5\uC774 \uC2DC\uC791\uB429\uB2C8\uB2E4."],["compass","\uC120\uD68C","\uC67C\uCABD \uC6D0\uD615 \uC2A4\uD2F1\uC744 \uC88C\uC6B0\uB85C \uC6C0\uC9C1\uC5EC \uBAB8\uC744 \uAE30\uC6B8\uC774\uC138\uC694. \uB193\uC73C\uBA74 \uB0A0\uAC1C\uAC00 \uC218\uD3C9\uC73C\uB85C \uB3CC\uC544\uC624\uACE0 \uC0C8 \uBC29\uD5A5\uC744 \uC720\uC9C0\uD569\uB2C8\uB2E4. \uC6D0\uB798 \uBC29\uD5A5\uC73C\uB85C \uB3CC\uC544\uAC00\uB824\uBA74 \uBC18\uB300\uB85C \uAE30\uC6B8\uC774\uC138\uC694."],["descend","\uC18D\uB3C4\uC640 \uB192\uC774","\uC704\uB85C \uBC00\uBA74 "+s+", \uC544\uB798\uB85C \uB2F9\uAE30\uBA74 "+r+"\uD569\uB2C8\uB2E4. \uAE09\uAC15\uD558\uB85C \uC5BB\uC740 \uC18D\uB3C4\uB97C \uC368\uC11C \uACE0\uB3C4\uB97C \uB418\uCC3E\uC73C\uC138\uC694. \uB108\uBB34 \uC624\uB798 "+(n.reverse?"\uBC00\uC5B4":"\uB2F9\uACA8")+" \uC2E4\uC18D\uD558\uBA74 \uC2A4\uD2F1\uC744 \uB193\uC73C\uC138\uC694."],["agl","\uBE44\uD589 \uACC4\uAE30","\u2195\uB294 \uBC14\uB85C \uC544\uB798 \uC9C0\uBA74\uAE4C\uC9C0\uC758 \uB192\uC774\uC785\uB2C8\uB2E4. \uD558\uAC15\uB960\uACFC \uD65C\uACF5\uBE44\uB97C \uBCF4\uBA70 \uB2A5\uC120\uC744 \uB118\uC744 \uC5EC\uC720\uB97C \uB450\uC138\uC694."],["chute","\uC804\uAC1C\uC640 \uCC29\uB959","\uD3C9\uC9C0\uAC00 \uAC00\uAE4C\uC6CC\uC9C0\uBA74 \uB099\uD558\uC0B0 \uBC84\uD2BC\uC73C\uB85C \uC804\uAC1C\uD558\uC138\uC694. \uC790\uB3D9 \uC804\uAC1C\uB294 \uC800\uC9C0\uB300\uC758 \uD3C9\uC9C0\uC5D0\uC11C\uB9CC \uC791\uB3D9\uD569\uB2C8\uB2E4. \uC791\uC740 \uC6D0\uC740 \uC9C0\uAE08 \uC190\uC744 \uB193\uC558\uC744 \uB54C\uC758 \uC608\uC0C1 \uCC29\uC9C0\uC810\uC785\uB2C8\uB2E4. \uC6D0\uC774 \uCC29\uB959\uC7A5 \uC911\uC2EC\uC5D0 \uAC00\uAE4C\uC6CC\uC9C0\uB3C4\uB85D \uC791\uAC8C \uC120\uD68C\uD558\uACE0, \uCC29\uC9C0 \uC9C1\uC804\uC5D0 "+(n.reverse?"\uC704\uB85C \uBC00\uC5B4":"\uC544\uB798\uB85C \uB2F9\uACA8")+" \uAC10\uC18D\uD558\uC138\uC694."],["mountain","\uADFC\uC811 \uBE44\uD589","\uD65C\uACF5 \uC911 \uC9C0\uD615\uACFC 10 m \uC774\uB0B4\uB85C \uC2A4\uCE5C \uAC70\uB9AC\uAC00 \uAE30\uB85D\uB429\uB2C8\uB2E4. \uC9C0\uC0C1\uACE0\uC640 \uB2EC\uB9AC \uC606 \uC808\uBCBD\uACFC\uC758 \uAC04\uACA9\uB3C4 \uACC4\uC0B0\uD569\uB2C8\uB2E4. \uACB0\uACFC\uC5D0\uC11C \uAC00\uC7A5 \uAC00\uAE4C\uC6E0\uB358 \uC21C\uAC04\uC744 \uB290\uB9AC\uAC8C \uB2E4\uC2DC \uBCFC \uC218 \uC788\uC2B5\uB2C8\uB2E4."],["vault","\uC544\uCE58 \uD1B5\uACFC","\uC2A4\uD2F1 \uC704\uC758 \uD654\uC0B4\uD45C \uBC29\uD5A5\uC73C\uB85C \uB05D\uAE4C\uC9C0 \uC6C0\uC9C1\uC774\uACE0, \uB193\uAE30\uC5D0\uC11C \uC190\uC744 \uB5BC\uC138\uC694. \uD770 \uC870\uC900\uC810\uC740 \uD604\uC7AC \uBE44\uD589 \uBC29\uD5A5\uC785\uB2C8\uB2E4. \uC544\uCE58 \uC544\uB798\uB85C \uD1B5\uACFC\uD558\uBA74 \uC18D\uB3C4\uAC00 \uD45C\uC2DC\uB429\uB2C8\uB2E4. \uC704\uB85C \uB118\uC5B4\uAC00\uBA74 \uC7A0\uC2DC \uBCF4\uC774\uB294 \uC544\uCE58 \uC7AC\uB3C4\uC804\uC744 \uB204\uB974\uAC70\uB098 \uADF8\uB300\uB85C \uB0A0\uC544\uAC00\uC138\uC694."],["formation","\uC120\uB3C4 \uBE44\uD589","\uC5F0\uB450\uC0C9 \uD30C\uC77C\uB7FF\uC774 \uC544\uCE58\uC640 \uC808\uBCBD\uC744 \uB530\uB77C \uB0A0\uC544\uAC11\uB2C8\uB2E4. \uC544\uCE58\uB97C \uBAA8\uB450 \uC9C0\uB09C \uB4A4 \uC9C4\uC785 \uAC01\uB3C4\uAC00 \uB9DE\uC73C\uBA74 \uC120\uD68C \uC548\uB0B4\uAC00 \uB098\uD0C0\uB0A9\uB2C8\uB2E4. \uC2A4\uD2F1\uC758 \uC791\uC740 \uC6D0\uAE4C\uC9C0 \uBC00\uC5C8\uB2E4\uAC00 \uB193\uAE30\uC5D0\uC11C \uC190\uC744 \uB5BC\uC138\uC694. \uD0A4\uBCF4\uB4DC\uB294 \uBC29\uD5A5\uD0A4\uB97C \uC9E7\uAC8C \uB204\uB974\uC138\uC694."],["watch","\uB0B4 \uAE30\uB85D \uB530\uB77C \uB0A0\uAE30","\uADFC\uC811 \uBE44\uD589 \uD6C4 \uCC29\uB959\uD558\uBA74 \uC9C0\uC810\uBCC4 \uCD5C\uACE0 \uAE30\uB85D\uC744 \uB530\uB77C \uB0A0 \uC218 \uC788\uC2B5\uB2C8\uB2E4. \uB179\uC0C9 \uD30C\uC77C\uB7FF\uC740 \uB099\uD558\uC0B0\uC744 \uD3B4\uAE30 \uC804\uAE4C\uC9C0 \uB0B4 \uBE44\uD589\uC744 \uC870\uAE08 \uC55E\uC11C \uBCF4\uC5EC\uC90D\uB2C8\uB2E4. \uAC70\uB9AC \uCC28\uC774\uB294 \uAC19\uC740 \uBE44\uD589 \uC2DC\uAC04\uC5D0 \uC313\uC740 \uADFC\uC811 \uAC70\uB9AC\uB97C \uBE44\uAD50\uD569\uB2C8\uB2E4."],["precision","\uBE44\uD589 \uB3C4\uC804","\uC544\uCE58 \uD1B5\uACFC, \uC9C0\uC810\uBCC4 \uADFC\uC811 \uAC70\uB9AC, \uC911\uC2EC\uC5D0\uC11C 25 m \uC774\uB0B4\uC5D0 \uD558\uAC15\uB960 4.5 m/s \uC774\uD558\uB85C \uCC29\uB959\uD558\uB294 \uC138 \uAC00\uC9C0 \uB3C4\uC804\uC774 \uC788\uC2B5\uB2C8\uB2E4. \uBB34\uC0AC\uD788 \uCC29\uC9C0\uD558\uBA74 \uC131\uACF5\uD55C \uB3C4\uC804\uC744 \uC800\uC7A5\uD569\uB2C8\uB2E4. \uD55C \uBC88\uC758 \uBE44\uD589\uC5D0\uC11C \uC14B\uC744 \uBAA8\uB450 \uD574\uB0B4\uBA74 \uAE08\uC0C9\uC73C\uB85C \uD45C\uC2DC\uB429\uB2C8\uB2E4."],["rewind","\uB2E4\uC2DC \uC2DC\uB3C4","\uCDA9\uB3CC\uD558\uAC70\uB098 \uC77C\uC2DC\uC815\uC9C0\uD588\uC744 \uB54C\uB294 \uB418\uAC10\uAE30\uB97C \uB204\uB974\uC138\uC694. \uB9AC\uD50C\uB808\uC774\uC5D0\uC11C\uB294 \uC6D0\uD558\uB294 \uC7A5\uBA74\uC5D0 \uB9DE\uCD98 \uB4A4 \uC5EC\uAE30\uC11C \uB2E4\uC2DC \uB0A0\uAE30\uB97C \uB204\uB974\uBA74 \uADF8\uB54C\uC758 \uC18D\uB3C4\uC640 \uC790\uC138\uB85C \uC870\uC885\uC744 \uC7AC\uAC1C\uD569\uB2C8\uB2E4. \uB099\uD558\uC0B0\uC744 \uD3BC\uCE5C \uB4A4\uC5D0\uB294 3\uBC30\uC18D\uC73C\uB85C \uCC29\uB959\uAE4C\uC9C0 \uAE30\uB2E4\uB9AC\uB294 \uC2DC\uAC04\uC744 \uC904\uC77C \uC218 \uC788\uC2B5\uB2C8\uB2E4."],["camera","\uC2DC\uC120\uACFC \uCE74\uBA54\uB77C","\uC624\uB978\uCABD \uD654\uBA74\uC744 \uB4DC\uB798\uADF8\uD574 \uB458\uB7EC\uBCF4\uC138\uC694. \uCE74\uBA54\uB77C \uBC84\uD2BC\uC73C\uB85C \uB450 \uC2DC\uC810\uC744 \uC624\uAC08 \uC218 \uC788\uC2B5\uB2C8\uB2E4."]];this.show(t,"\uC870\uC791\uBC95","FLIGHT MANUAL",a.map(([c,l,h])=>'<section class="lesson">'+Me(c)+"<div><h3>"+l+"</h3><p>"+h+"</p></div></section>").join("")+'<div class="hotkeys"><b>\uD0A4\uBCF4\uB4DC\uC640 \uB9C8\uC6B0\uC2A4</b><p>WASD \uB610\uB294 \uBC29\uD5A5\uD0A4\uB85C \uC870\uC885 \xB7 \uC67C\uCABD \uB4DC\uB798\uADF8\uB85C \uC2A4\uD2F1 \uC870\uC791 \xB7 \uC624\uB978\uCABD \uB4DC\uB798\uADF8\uB85C \uC2DC\uC120 \uC774\uB3D9</p><p>Space \uC774\uB959\xB7\uC804\uAC1C &nbsp; C \uC2DC\uC810 \uBCC0\uACBD &nbsp; H \uACC4\uAE30 \uD45C\uC2DC &nbsp; Z \uB418\uAC10\uAE30 &nbsp; T \uB099\uD558\uC0B0 \uBC30\uC18D &nbsp; R \uB2E4\uC2DC \uB6F0\uAE30 &nbsp; Esc \uC77C\uC2DC\uC815\uC9C0</p></div>'+'<p class="fine">\uAC00\uC0C1\uC758 \uC9C0\uD615\uACFC \uB2E8\uC21C\uD654\uD55C \uBB3C\uB9AC \uBAA8\uB378\uC744 \uC0AC\uC6A9\uD55C \uAC8C\uC784\uC785\uB2C8\uB2E4. \uC2E4\uC81C \uBE44\uD589 \uD6C8\uB828\uC774\uB098 \uC548\uC804 \uD310\uB2E8\uC5D0 \uC0AC\uC6A9\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.</p>',Tl());break}case"journal":{let s=Ze.map((h,u)=>Vs(u)),r=s.reduce((h,u)=>[h[0]+u.jumps,h[1]+u.landings,Math.max(h[2],u.peak)],[0,0,0]),a=Ze.map((h,u)=>is(u)),o=a.reduce((h,u)=>h+Dr(u.mask),0),c='<div class="stats">'+Ki("\uCD1D \uBE44\uD589",r[0],"\uD68C")+Ki("\uCC29\uB959",r[1],"\uD68C")+Ki("\uCD5C\uACE0 \uC18D\uB3C4",Math.round(r[2]*3.6),"km/h")+"</div>",l="<table><thead><tr><th>\uC9C0\uC810</th><th>\uCC29\uB959</th><th>\uCD5C\uC7A5 \uD65C\uACF5</th><th>\uADFC\uC811 \uBE44\uD589</th><th>\uCD5C\uC18C \uC624\uCC28</th></tr></thead><tbody>"+Ze.map((h,u)=>{let f=s[u];return"<tr><td>"+h.name+Pa(u,a[u].mask,!1,a[u].perfect)+"</td><td>"+f.landings+"</td><td>"+(f.landings?ri(f.duration):"\u2014")+"</td><td>"+(f.near>=.5?Ri(f.near):"\u2014")+"</td><td>"+(f.precision==null?"\u2014":f.precision.toFixed(1)+" m")+"</td></tr>"}).join("")+"</tbody></table>";this.show(t,"\uBE44\uD589 \uAE30\uB85D","LOGBOOK",c+'<div class="milestones"><span>\uBE44\uD589 \uB3C4\uC804 <b>'+o+" / 24</b></span><span>\uB3D9\uC2DC \uB2EC\uC131 <b>"+a.filter(h=>h.perfect).length+" / 8</b></span></div>"+l+'<p class="fine">\uC67C\uCABD\uBD80\uD130 \uC544\uCE58 \uD1B5\uACFC, \uADFC\uC811 \uAC70\uB9AC, \uC815\uBC00 \uCC29\uB959\uC785\uB2C8\uB2E4. \uD55C \uBC88\uC5D0 \uC138 \uBAA9\uD45C\uB97C \uB2EC\uC131\uD558\uBA74 \uAE08\uC0C9\uC73C\uB85C \uBE5B\uB0A9\uB2C8\uB2E4.</p><p class="fine">\uCC29\uB959\uD55C \uBE44\uD589\uC758 \uCD5C\uACE0 \uAE30\uB85D\uC744 \uC774 \uAE30\uAE30\uC5D0 \uC800\uC7A5\uD569\uB2C8\uB2E4. \uADFC\uC811 \uBE44\uD589\uC740 \uC9C0\uBA74, \uC554\uBCBD, \uC218\uBA74, \uC544\uCE58, \uB3C4\uC2EC \uAC74\uBB3C\uC5D0 10 m \uC774\uB0B4\uB85C \uC811\uADFC\uD574 \uD65C\uACF5\uD55C \uC218\uD3C9 \uAC70\uB9AC\uC758 \uD569\uC785\uB2C8\uB2E4.</p>',Tl());break}case"fault":this.show(t,"\uBE44\uD589\uC744 \uC900\uBE44\uD558\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4","WING DIVE","<p>\uB124\uD2B8\uC6CC\uD06C \uC5F0\uACB0\uACFC \uBE0C\uB77C\uC6B0\uC800\uC758 \uADF8\uB798\uD53D \uC9C0\uC6D0\uC744 \uD655\uC778\uD574 \uC8FC\uC138\uC694. \uB2E4\uC2DC \uC2DC\uB3C4\uD558\uBA74 \uC120\uD0DD\uD55C \uC9C0\uC810\uBD80\uD130 \uBD88\uB7EC\uC635\uB2C8\uB2E4.</p>","<footer>"+cn("home","\uC2DC\uC791 \uD654\uBA74","home")+cn("again","\uB2E4\uC2DC \uC2DC\uB3C4","retry","primary")+"</footer>",!1);break;case"pause":case"results":this.flights(t,e);break}}flights(t,e){let n=t==="results",s=e.flight,r=s.world.site,a=s.landing,o=s.impact,c="",l="\uC77C\uC2DC\uC815\uC9C0",h=r.name+" \xB7 "+r.origin;if(n)if(a)l=a.onTarget?Vl(s)?"\uC815\uBC00 \uCC29\uB959":"\uCC29\uB959 \uC131\uACF5":"\uCC29\uB959\uC7A5 \uBC16\uC5D0 \uCC29\uC9C0",a.hard&&(l="\uAC70\uCE5C \uCC29\uB959"),h="TOUCHDOWN \xB7 "+r.name,c='<div class="landing">'+Ki("\uC911\uC2EC \uC624\uCC28",a.error.toFixed(1),"m")+Ki("\uCC29\uC9C0 \uD558\uAC15\uB960",a.vertical.toFixed(1),"m/s")+"</div>",a.error<=25&&a.vertical>4.5?c+='<p class="note">\uCC29\uC9C0 \uC9C1\uC804 \uC2A4\uD2F1\uC744 '+(this.opt.reverse?"\uC704\uB85C \uBC00\uC5B4":"\uC544\uB798\uB85C \uB2F9\uACA8")+" \uD558\uAC15\uB960\uC744 4.5 m/s \uC774\uD558\uB85C \uB0AE\uCDB0 \uBCF4\uC138\uC694.</p>":e.record?.improved&&(c+='<p class="note">\uC774 \uC9C0\uC810\uC758 \uCD5C\uC18C \uCC29\uB959 \uC624\uCC28\uB97C \uAE30\uB85D\uD588\uC2B5\uB2C8\uB2E4.</p>');else{let z={ground:"\uC9C0\uBA74",water:"\uC218\uBA74",rock:"\uBC14\uC704",bridge:"\uAD50\uB7C9",arch:"\uC554\uC11D \uC544\uCE58",tree:"\uB098\uBB34",building:"\uAC74\uBB3C"}[o?.kind]||"\uC9C0\uD615";l=z+" \uCDA9\uB3CC",h="FLIGHT REPORT \xB7 "+r.name,c='<p class="incident">'+(o?.part==="canopy"?"\uB099\uD558\uC0B0\uC774 "+z+"\uC5D0 \uAC78\uB838\uC2B5\uB2C8\uB2E4.":s.opening>0&&s.opening<1?"\uB099\uD558\uC0B0\uC774 \uC644\uC804\uD788 \uD3B4\uC9C8 \uACE0\uB3C4\uAC00 \uBD80\uC871\uD588\uC2B5\uB2C8\uB2E4.":o?.stalled?"\uC2E4\uC18D\uC73C\uB85C \uC591\uB825\uC774 \uC904\uC5C8\uC2B5\uB2C8\uB2E4. \uB2E4\uC74C\uC5D4 \uC870\uAE08 \uC77C\uCC0D \uC2A4\uD2F1\uC744 \uB193\uC544 \uBCF4\uC138\uC694.":o?.kind==="bridge"||o?.kind==="arch"?o.ny<-.25?"\uC544\uCE58 \uCC9C\uC7A5\uC5D0 \uB2FF\uC558\uC2B5\uB2C8\uB2E4. \uC870\uAE08 \uB2A6\uAC8C \uB2F9\uACA8 \uBCF4\uC138\uC694.":o.ny>.5?"\uC717\uBA74\uC5D0 \uB2FF\uC558\uC2B5\uB2C8\uB2E4. \uB354 \uC77C\uCC0D \uB2F9\uACA8 \uC704\uB85C \uB118\uC5B4\uAC00 \uBCF4\uC138\uC694.":"\uC544\uCE58 \uC785\uAD6C\uC5D0 \uBD80\uB52A\uD614\uC2B5\uB2C8\uB2E4. \uC77C\uCC0D \uAE09\uAC15\uD558\uD558\uAC70\uB098 \uC704\uB85C \uB118\uC5B4\uAC00\uC138\uC694.":s.y<s.world.lz.y+45&&!s.opening?"\uD3C9\uC9C0\uC5D0 \uC811\uADFC\uD560 \uB54C \uC5EC\uC720\uB97C \uB450\uACE0 \uB099\uD558\uC0B0\uC744 \uD3BC\uCCD0 \uBCF4\uC138\uC694.":"\uB9AC\uD50C\uB808\uC774\uC5D0\uC11C \uCDA9\uB3CC \uC9C1\uC804\uC758 \uBE44\uD589 \uC790\uC138\uB97C \uD655\uC778\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4.")+"</p>"}let u='<div class="stats">'+Ki("\uCD5C\uACE0 \uC18D\uB3C4",Math.round(3.6*s.maxSpeed),"km/h")+Ki("\uBE44\uD589 \uAC70\uB9AC",Ri(s.distance))+Ki("\uD65C\uACF5 \uC2DC\uAC04",ri(s.airTime))+"</div>",f='<div class="chart-box"><canvas id="map" width="516" height="516" aria-label="\uC774\uB959 \uC9C0\uC810\uBD80\uD130 \uD604\uC7AC \uC704\uCE58\uAE4C\uC9C0 \uBE44\uD589 \uACBD\uB85C"></canvas></div>',d=n?c:$_(this.opt)+'<div class="inline-controls"><button data-action="help">'+Me("guide")+'\uC870\uC791\uBC95</button><button data-action="settings">'+Me("settings")+"\uC124\uC815</button></div>",g=e.recovery.find(s)>=0,x=(s.world.theme+1)%Ze.length,m=a&&n?'<button id="next-site" class="alternate"><img alt="" src="'+Hn(Pn[x].preview)+'"><span>\uB2E4\uC74C \uBE44\uD589</span><b>'+Ze[x].name+"</b>"+Me("arrow")+"</button>":"",p=n?cn("home","\uC2DC\uC791 \uD654\uBA74","home")+cn("replay","\uB9AC\uD50C\uB808\uC774","watch")+(g?cn("rewind","\uB418\uAC10\uAE30","rewind","primary"):cn("retry","\uB2E4\uC2DC \uB6F0\uAE30","retry","primary")):cn("home","\uC2DC\uC791 \uD654\uBA74","home")+(s.phase!=="ready"?cn("retry","\uB2E4\uC2DC \uB6F0\uAE30","retry"):"")+cn("resume","\uACC4\uC18D\uD558\uAE30","play","primary"),_=Number.isFinite(s.minClearance)&&s.minClearance<1e4?s.minClearance.toFixed(1)+" m":"\u2014",y=Number.isFinite(s.closestDistance),v=s.nearDistance>=.5?Ri(s.nearDistance):"0 m",w=n&&s.wallTime&&Math.abs(s.wallTime-s.closestTime)>2?'<button id="brush">'+Me("watch")+"<span>\uCE21\uBA74 \uC2A4\uCE58\uAE30</span><b>"+s.wallGap.toFixed(1)+" m</b><em>"+ri(s.wallTime)+" \xB7 0.5\xD7</em></button>":"",S='<div class="levels"><div class="field-note"><span>\uD65C\uACF5 \uC911 \uCD5C\uC800 \uC9C0\uC0C1\uACE0</span><b>'+_+'</b></div><div class="field-note"><span>\uADFC\uC811 \uBE44\uD589 \xB7 10 m \uC774\uB0B4</span><b>'+v+"</b></div>"+(n&&y?'<button id="closest">'+Me("watch")+"<span>\uCD5C\uADFC\uC811 \uC21C\uAC04</span><b>"+s.closestDistance.toFixed(1)+" m</b><em>"+ri(s.closestTime)+" \xB7 0.5\xD7</em></button>":"")+w+"</div>",A=this.opt.challenges?Pa(s.world.theme,Ur(s),!0,!!a&&Ur(s)===7):"",R=g?n?cn("retry",e.section?"\uC544\uCE58\uBD80\uD130 \uB2E4\uC2DC":"\uCC98\uC74C\uBD80\uD130 \uB2E4\uC2DC","retry","alternate"):cn("rewind","\uBA87 \uCD08 \uC804\uC73C\uB85C","rewind","alternate"):"",b=e.ghosts.get(s.world.theme),M=n&&a&&b?'<button class="alternate" id="pursue">'+Me("formation")+"\uB0B4 \uAE30\uB85D \uB530\uB77C \uB0A0\uAE30 <b>"+Ri(b.near)+"</b>"+Me("arrow")+"</button>":"",C=e.personalTrack&&s.nearDistance-e.personalTrack.near,L=a&&n&&e.chasing&&e.personalTrack?'<p class="note">'+(Math.abs(C)<.5?"\uB0B4 \uAE30\uB85D\uACFC \uAC19\uC740 \uAC70\uB9AC":"\uB0B4 \uAE30\uB85D\uBCF4\uB2E4 "+Ri(Math.abs(C))+(C>0?" \uB354 \uAE38\uAC8C":" \uB354 \uC9E7\uAC8C"))+"</p>":"",D=a&&this.opt.challenges&&Ur(s)===7?'<p class="note gold">\uD55C \uBC88\uC758 \uBE44\uD589\uC73C\uB85C \uBAA8\uB4E0 \uB3C4\uC804 \uB2EC\uC131</p>':this.opt.challenges&&e.awards?.added&&n?'<p class="note">\uC0C8\uB85C \uB2EC\uC131\uD55C \uB3C4\uC804 '+Dr(e.awards.added)+"\uAC1C</p>":"",U=s.passes?'<button id="crossing">'+Me("vault")+"\uC544\uCE58 \uD1B5\uACFC <b>"+Math.round(s.passSpeed*3.6)+" km/h</b><em>"+ri(s.passTime)+" \xB7 0.5\xD7</em></button>":"";this.show(t,l,h,'<div class="report">'+f+'<div class="brief">'+u+A+D+L+M+S+(n?U:"")+d+R+m+"</div></div>","<footer>"+p+"</footer>",!n);let F=this.chart=new Sl(s.world,et("map"));requestAnimationFrame(()=>{F===this.chart&&F.draw(e.trace.track,s)})}};var Ps=()=>{},Vu=[0,1,2,1,2,0,0,2];function ai(i,t,e=0){let n=i.createGain();return n.gain.value=e,n.connect(t),n}function La(i,t,e,n,s=.7){let r=i.createBiquadFilter();return r.type=e,r.frequency.value=n,r.Q.value=s,r.connect(t),r}function El(i,t,e=0){if(!i.createStereoPanner)return ai(i,t,1);let n=i.createStereoPanner();return n.pan.value=e,n.connect(t),n}function Ue(i,t,e,n=.055){i&&Number.isFinite(t)&&i.setTargetAtTime(t,e,n)}function Hu(i,t){let e=un(84215+t*14871),n=24e3,s=t===0?43411:t===1?83116:57916,r=1920,a=i.createBuffer(t===1?2:1,s,n);for(let o=0;o<a.numberOfChannels;o++){let c=a.getChannelData(o),l=0,h=0,u=0,f=0,d=0,g=0,x=0,m=0;for(let p=0;p<s+r;p++){let _=e()*2-1,y=_;if(t===1?(l+=(_-l)*.033,h+=(_-h)*.128,u+=(_-u)*.49,d+=(l-d)*.007,f+=(_-f)*8e-4,y=((l-d)*2.04+h*.38+u*.087+_*.024)*nt(.91+f*13,.38,1.55)):t===2&&(e()<72e-5&&(g=.4+e()*.59),g*=.9981,x+=(g-x)*.021,m+=(_-m)*.007,l+=(_-l)*.054,u+=(_-u)*.52,y=(l*1.32+(u-l)*.54)*(x+.064)*nt(.82+m*10,.1,1.65)),p<s)c[p]=y;else{let v=p-s,w=B(v/r);c[v]=c[v]*Math.sqrt(w)+y*Math.sqrt(1-w)}}}return a}function Gu(i,t,e,n,s){let r=i.createBufferSource();return r.loop=!0,r.buffer=t,r.playbackRate.value=n,r.connect(e),r.start(0,s),r}var Cl=class{constructor(){this.sound=!0,this.music=!1,this.site=0,this.active=!1,this.closed=!1,this.shots=new Set,this.random=un(15084),this.reset(),this.hidden=()=>{!this.ctx||this.closed||(globalThis.document.hidden?(this.player?.pause(),this.ctx.suspend?.()?.catch(Ps)):this.active&&this.sync())},globalThis.document?.addEventListener("visibilitychange",this.hidden)}reset(){this.finished&&this.active&&this.sound&&this.air&&Ue(this.air.gain,1,this.ctx.currentTime,.034),this.sinceMix=1,this.sinceScan=1,this.left=this.right=0,this.close=!1,this.flank=0,this.gap=32,this.closing=0,this.lastCue=-1/0,this.recorded=!1,this.filled=!1,this.opening=0,this.sinceFlap=1,this.sincePass=1,this.finished=!1,this.lastTime=-1}configure({sound:t=this.sound,music:e=this.music,site:n=this.site}={}){this.closed||(this.sound=!!t,this.music=!!e,this.site=Number.isInteger(n)&&Vu[n]!==void 0?n:0,this.sync())}unlock(){if(!(this.closed||!this.sound&&!this.music)){if(!this.ctx){let t=globalThis.AudioContext||globalThis.webkitAudioContext;if(!t)return;try{let e=this.ctx=new t({latencyHint:"interactive"});e.resume()?.catch(Ps);let n=e.createBufferSource();n.buffer=e.createBuffer(1,1,e.sampleRate),n.connect(e.destination),n.onended=()=>n.disconnect(),n.start();let s=e.createDynamicsCompressor();s.threshold.value=-7.5,s.knee.value=5,s.ratio.value=8,s.attack.value=.003,s.release.value=.17,s.connect(e.destination);let r=ai(e,s,.83);this.score=ai(e,r),this.effects=ai(e,r),this.air=ai(e,this.effects)}catch{this.ctx?.close?.()?.catch(Ps),this.ctx=null;return}}this.sync(!0)}}build(){let t=this.ctx;this.noise=Hu(t,0);let e=Hu(t,1),n=Hu(t,2),s=this.air,r=this.pressure=ai(t,s),a=this.cabin=La(t,r,"lowpass",2300,.26),o=this.slip=El(t,s),c=this.wash=ai(t,o),l=this.shell=La(t,c,"bandpass",700,.71),h=this.flutter=El(t,s),u=this.cloth=ai(t,h),f=La(t,u,"lowpass",4200,.45);this.bed=Gu(t,e,a,.8,.26),this.rush=Gu(t,this.noise,l,.8,.54),this.ripples=Gu(t,n,f,.8,.81),this.echo=[];for(let d of[-1,1]){let g=El(t,s,d*.72),x=ai(t,g),m=La(t,x,"lowpass",1800,.22),p=t.createDelay(.38);p.delayTime.value=.19,p.connect(m),this.rush.connect(p),this.echo.push({delay:p,amount:x,wall:m})}}setActive(t){if(this.closed)return;let e=!!t;e!==this.active&&(this.active=e,e?(this.sinceMix=this.sinceScan=1,this.finished&&this.reset()):this.release(),this.sync())}sync(t=!1){let e=this.ctx;if(!e||this.closed||e.state==="closed")return;let n=this.active&&!globalThis.document?.hidden;if(this.sound&&!this.noise&&!this.disabled)try{this.build()}catch{this.disabled=!0,this.noise=null}clearTimeout(this.sleep),(n&&(this.music||this.sound)||t)&&e.state!=="running"&&e.resume()?.catch(Ps);let s=e.currentTime;Ue(this.effects.gain,this.sound?1:0,s,.014),Ue(this.air.gain,this.sound&&n?1:0,s,.034),this.music&&(n||t)&&this.stream(t),this.mixMusic(n&&this.music),(!n||!this.music&&!this.sound)&&(this.sleep=setTimeout(()=>{this.ctx===e&&(!this.active||!this.music&&!this.sound)&&e.suspend?.()?.catch(Ps)},1100))}stream(t){let e=this.ctx;try{if(!this.player){let r=new Audio;r.preload="metadata",r.loop=!0,r.setAttribute("playsinline","");let a=e.createMediaElementSource(r);a.connect(this.score),this.player=r,this.media=a}let n=this.player,s=t0[Vu[this.site]];this.song!==s&&(this.song=s,n.src=Hn(s)),(t||n.paused)&&n.play()?.catch(Ps)}catch{}}mixMusic(t){clearTimeout(this.pauseMusic);let e=this.ctx.currentTime,n=Vu[this.site]===1?.164:.143;Ue(this.score.gain,t?n:0,e,t?.35:.025),!t&&this.player&&(this.pauseMusic=setTimeout(()=>this.player?.pause(),160))}burst(t,e,n,s,r,a,o,c=0,l=0,h="snap"){let u=this.ctx;if(!this.noise||this.shots.size>=(h==="impact"?22:18))return;let f=u.currentTime+l,d=c?El(u,this.effects,c):this.effects,g=La(u,d,t,e,s),x=ai(u,g),m=u.createBufferSource();m.buffer=this.noise,m.playbackRate.value=.95+.1*this.random(),m.connect(x);let p=h==="sweep";if(g.frequency.setValueAtTime(e,f),g.frequency.exponentialRampToValueAtTime(n,f+o*(p?.64:1)),x.gain.setValueAtTime(0,f),x.gain.linearRampToValueAtTime(r,f+a),p){let y=f+a+(o-a)*.36;x.gain.linearRampToValueAtTime(r*.38,y),c&&d.pan&&(d.pan.setValueAtTime(c,f+a),d.pan.linearRampToValueAtTime(c*.44,y))}x.gain.exponentialRampToValueAtTime(1e-4,f+o);let _={src:m,g:x,tail:h==="impact"};this.shots.add(_),m.onended=()=>{this.shots.delete(_),m.disconnect(),g.disconnect(),c&&d.disconnect(),x.disconnect()},m.start(f,this.random()*.44),m.stop(f+o+.01)}release(){if(!this.ctx)return;let t=this.ctx.currentTime;for(let e of this.shots){if(e.tail||e.released)continue;e.released=!0;let n=e.g.gain;if(n.cancelAndHoldAtTime)n.cancelAndHoldAtTime(t);else{let s=n.value;n.cancelScheduledValues(t),n.setValueAtTime(s,t)}n.setTargetAtTime(0,t,.009),e.src.stop(t+.045)}}event(t){if(!t||this.closed)return;let e=t.type;if(e==="exit"&&(this.reset(),this.active&&this.sound&&this.air&&Ue(this.air.gain,1,this.ctx.currentTime,.03)),!(!this.sound||!this.noise)){if(e==="exit")this.burst("lowpass",440,105,.63,1.08,.008,.38,-.17),this.burst("bandpass",1750,630,.68,.51,.015,.43,-.22,.024),this.burst("bandpass",3710,1460,.86,.16,.012,.41,.22,.113),this.burst("bandpass",260,1250,.57,.3,.16,.96,.08,.17);else if(e==="flight")this.burst("bandpass",2140,580,.79,.17,.12,.64,-.31);else if(e==="pass"){if(!this.active||this.finished)return;let n=nt(t.side||0,-1,1),s=n<0?-1:1;this.sincePass=0,this.burst("lowpass",540,112,.85,1.1,.02,.39,n*.26,0,"sweep"),this.burst("bandpass",3160,490,.82,.35,.026,.37,n*.77,.007,"sweep"),this.burst("bandpass",1810,377,.79,.28,.038,.49,-s*.69,.049,"sweep"),this.burst("bandpass",1170,280,.87,.23,.052,.61,s*.54,.13,"sweep")}else if(e==="line"||e==="record"){if(!this.active||this.finished)return;let n=e==="record";if(n&&this.recorded)return;let s=this.ctx.currentTime,r=nt(t.side||0,-1,1)*.35;s-this.lastCue>.32&&(this.burst("bandpass",1210,650,1.26,.63,.004,.13,r),this.burst("bandpass",1970,5600,2.2,.51,.045,.19,r,.01,"sweep"),this.lastCue=s),n&&(this.recorded=!0,this.burst("bandpass",4340,2600,1.62,.51,.004,.18,-r,.118),this.burst("bandpass",1970,3900,1.11,.33,.019,.31,-r,.132,"sweep"))}else if(e==="deploy")this.burst("bandpass",3890,1470,1.8,.42,.004,.165,.43),this.burst("bandpass",750,3520,.9,.52,.07,.5,.31,.035),this.burst("bandpass",1900,420,.68,.38,.18,.69,-.26,.096);else if(e==="canopy")this.burst("lowpass",354,127,.87,.79,.012,.47),this.burst("bandpass",1340,290,1.1,.39,.02,.69,.1,.012);else if(e==="stall")for(let n=0;n<3;n++)this.burst("lowpass",380+140*n,134,.44,.72,.005,.27,n%2?.54:-.43,n*.072);else if(e==="recover")this.burst("bandpass",610,1570,.71,.33,.05,.42,-.16);else if(e==="landed"||e==="crash"){if(this.finished)return;this.finished=!0;let n=e==="crash",s=t.kind==="water",r=n?1.26+.39*B(((t.speed??54)-9)/42):t.hard?1.23:1;Ue(this.air.gain,0,this.ctx.currentTime,.024),this.release(),this.burst("lowpass",n?539:379,86,.38,r*1.1,.005,.48,0,0,"impact"),n&&this.burst("bandpass",192,70,.72,.59*r,.017,.39,0,.032,"impact"),this.burst("bandpass",s?480:1980,s?3150:520,.68,.4*r,.019,.62,-.16,.012,"impact"),this.burst("bandpass",s?3610:1180,262,.46,.31*r,.057,.73,.25,.112,"impact"),n||this.burst("lowpass",435,105,.52,.72,.013,.26,.17,.13,"impact")}}}scan(t){let e=t.world;if(!e?.height)return;let n=Math.cos(t.yaw||0),s=Math.sin(t.yaw||0);for(let r of[-1,1]){let a=t.x+s*4,o=t.z-n*4,c=e.height(a+n*r*19,o+s*r*19),l=e.height(a+n*r*52,o+s*r*52),h=Math.max(B((c-t.y+21)/26),B((l-t.y+36)/46)*.51);r===-1?this.left=h:this.right=h}}update(t,e,n=!1){if(!this.active||!this.ctx||this.closed||!this.sound||!this.noise||!(e>0)||!t)return;let s=Number.isFinite(t.time)?t.time:0;if(this.lastTime>s+.2&&this.reset(),this.lastTime=s,t.landing||t.impact||t.phase==="landed"||t.phase==="crashed"){this.finished||this.event({...t.landing,...t.impact,type:t.landing||t.phase==="landed"?"landed":"crash"});return}if(this.sinceMix+=e,this.sinceScan+=e,this.sinceFlap+=e,this.sincePass+=e,this.sinceMix<1/32)return;let r=this.sinceMix;this.sinceMix=0;let a=this.ctx.currentTime,o=Math.max(0,t.v||0),c=nt(t.opening||0),l=nt(t.bank||0,-1,1),h=nt(t.pressure??B(((t.maxSpeed||o)-28)/10)),u=nt(((t.g??1)-.98)*.46),f=nt(Math.abs(t.rollRate||0)*.49),d=nt(t.separation||0),g=nt(t.tuck||0),x=4*c*(1-c),m=nt((o-3)/73),p=m*(1-c*.54),_=B((o-8)/34),y=nt(Math.min(t.terrainDistance??32,t.clearance??32),0,32),v=nt(t.terrainSide||0,-1,1),w=_*(1-c),S=B((21-y)/19)*w,A=B((11-y)/10)*w,R=Math.max(S,B((38-(t.clearance??38))/35)*w),b=r>.2?0:nt((this.gap-y)/(r*27),-1,1);this.gap=y,this.closing+=(b-this.closing)*(1-Math.exp(-r*14));let M=S*this.closing;this.sinceScan>=.125&&(this.sinceScan=0,this.scan(t));let C=n?1:0,L=1+.045*Math.sin(s*3.27)+.028*Math.sin(s*7.11),D=c*nt(t.brake||0),U=(.026+.219*p+.06*c+.04*f+.05*u+.027*g+.076*R+.085*A)*L;Ue(this.pressure.gain,U*(1+.12*C),a),Ue(this.cabin.frequency,(710+2300*m+710*f+1570*R+560*g)*(1-.41*C),a),Ue(this.bed.playbackRate,.74+.49*m+.08*f+.17*g,a,.14),Ue(this.slip.pan,S*v*.78+l*.16,a,.042),Ue(this.wash.gain,(.012+.082*p+.054*R+.065*A+.055*x+.044*g+.038*M)*(1-.29*C),a,.036),Ue(this.shell.frequency,348+830*m+710*R+950*A+480*g+310*f+820*M,a,.041),Ue(this.rush.playbackRate,.72+m*.36,a,.16),Ue(this.cloth.gain,.035+.085*h*(1-c)+.079*g+.09*R+.36*x+.145*c+.085*D+.21*f+.235*u+.32*d,a,.038),Ue(this.ripples.playbackRate,.65+.57*m+.39*d+.25*f-.15*c,a,.07),Ue(this.flutter.pan,l*.67+nt(t.rollRate||0,-1,1)*.23,a,.032);for(let W=0;W<2;W++){let N=this.echo[W],X=S*Math.max(0,(W?1:-1)*v),it=Math.max(X,W?this.right:this.left),vt=.062*it+.07*R+.137*X+.084*A*(.42+X);Ue(N.amount.gain,vt*_*(1-c*.6)*(1-C*.19),a,.049),Ue(N.wall.frequency,790+1650*it+800*R+1080*X,a,.13),Ue(N.delay.delayTime,.276-.21*it-.035*R,a,.22)}!this.filled&&h>.66&&(this.filled=!0,this.burst("lowpass",625,157,.55,.7,.024,.58),this.burst("bandpass",610,2100,.86,.27,.072,.42,-.23)),this.opening<.075&&c>=.075&&(this.burst("bandpass",2440,580,.88,.49,.019,.43,.28),this.burst("lowpass",738,168,.83,1.24,.012,.71)),this.opening<.46&&c>=.46&&(this.burst("lowpass",614,142,.57,1.29,.023,.89),this.burst("bandpass",1965,520,.62,.41,.056,.79,-.42)),this.opening=c;let F=Math.max(f,u,d,x,D*.45);F>.25&&this.sinceFlap>.54-.34*F&&(this.sinceFlap=-.12*this.random(),this.burst("bandpass",1100+690*this.random(),380,.76,.13+.12*F,.007,.27,l*.57));let z=this.close&&this.flank*v<-.45;if((!this.close||z)&&S>.77&&this.sincePass>.78){this.close=!0,this.sincePass=0,this.flank=v;let W=nt(v+(this.right-this.left)*.29,-.91,.91),N=.69+.28*m+.38*Math.max(0,M);this.burst("lowpass",490,130,.76,.69*N,.069,.44,W*.53,0,"sweep"),this.burst("bandpass",2700+940*m,411,1.05,.31*N,.079,.46,W,.036,"sweep")}S<.3&&(this.close=!1)}dispose(){if(this.closed)return;this.closed=!0,clearTimeout(this.sleep),clearTimeout(this.pauseMusic),globalThis.document?.removeEventListener("visibilitychange",this.hidden),this.player&&(this.player.pause(),this.player.removeAttribute("src"),this.player.load(),this.media.disconnect(),this.media=this.player=null);let t=this.ctx;if(this.ctx=null,!!t){for(let e of this.shots)e.src.onended=null,e.src.disconnect();this.shots.clear();for(let e of[this.bed,this.rush,this.ripples])e&&(e.stop(),e.disconnect());this.noise=this.bed=this.rush=this.ripples=this.echo=null,this.score=this.effects=this.air=this.pressure=this.cabin=this.wash=this.slip=this.shell=this.cloth=this.flutter=null,t.close?.()?.catch(Ps)}}};var Da=et("game"),Ua=["ready","flying","replay","benchmark"],K_=["choose","kits","help","settings","journal"];var Wu=[1,.5,.25,2],Xu=()=>{},j_=["bellua","copper","solvik","city","luma","coral","akane","nordal"],qu=class{constructor(){this.opt=gf(),this.sound=new Cl,this.sound.configure(this.opt),this.trace=new Wa,this.ghosts=new Map,this.recovery=new Ya,this.panel=new Al(this.opt),this.hud=new xl,this.stage=new yl(e=>this.offline(e)),this.input=new _l(Da,this.opt,()=>this.panel.kind?"modal":this.mode,e=>this.action(e)),this.view={guide:this.opt.guide,first:this.opt.first,motion:this.opt.motion,look:this.input.look},this.stateId=0,this.time=0,this.previous=0,this.paused=null,this.frame=this.frame.bind(this),this.progress=this.progress.bind(this),this.listen();let t=j_.indexOf(new URLSearchParams(location.search).get("arch"));t>=0&&(this.opt.site=t),this.title(),t>=0&&(this.approachSite=t,this.prepare(!1,!0))}listen(){X0(Da),et("expand").hidden=!document.fullscreenEnabled&&!document.webkitFullscreenEnabled,Da.addEventListener("click",s=>{let r=s.target.closest("button");if(!r){s.target===et("panel")&&this.action("escape");return}if(r.disabled||r.closest("[hidden]"))return;let a=r.dataset;if(a.site!==void 0){this.opt.site=Number(a.site),this.showOptions(),this.closePanel();return}if(a.kit!==void 0){this.opt.kit=Number(a.kit),this.showOptions(),this.panel.open("kits",this);return}if(a.view!==void 0){this.camera(a.view==="first");return}if(a.key){a.key==="track"?this.chase(!this.chasing):(this.opt[a.key]=!this.opt[a.key],this.showOptions()),this.sound.unlock(),this.panel.open("settings",this);return}if(a.gain!==void 0){this.opt.sensitivity=Number(a.gain),this.showOptions(),this.panel.open("settings",this);return}this.action(a.action||r.id)});let t=et("seek");t.addEventListener("input",()=>{this.cursor=nt(Number(t.value),0,this.trace.duration),this.stage.reset(),this.hud.stamp=0,this.paintReplay(0)}),t.addEventListener("pointerdown",()=>{this.seeking=!0,this.sound.setActive(!1)});let e=()=>{this.seeking&&(this.seeking=!1,this.sound.setActive(this.playing&&this.mode==="replay"))};addEventListener("pointerup",e),addEventListener("pointercancel",e),addEventListener("resize",()=>{this.mode==="benchmark"&&(innerWidth!==this.stage.w||innerHeight!==this.stage.h)&&this.cancelTest(),this.stage.resize(),this.previous=0,this.dirty=!0});let n=()=>{this.mode==="benchmark"&&this.cancelTest(),this.mode==="flying"&&this.pause(),this.mode==="replay"&&this.transport(!1),this.input.reset(),this.previous=0};addEventListener("blur",n),document.addEventListener("visibilitychange",()=>{document.hidden&&n(),this.previous=0}),addEventListener("pagehide",n),addEventListener("fullscreenchange",()=>{et("expand").innerHTML=Me(document.fullscreenElement?"collapse":"expand")}),addEventListener("keydown",s=>{if(s.key!=="Tab"||!this.panel.kind)return;let r=this.panel.el.querySelectorAll("button:not(:disabled)");if(!r.length)return;let a=r[0],o=r[r.length-1];this.panel.el.contains(document.activeElement)?s.shiftKey&&document.activeElement===a?(s.preventDefault(),o.focus()):!s.shiftKey&&document.activeElement===o&&(s.preventDefault(),a.focus()):(s.preventDefault(),a.focus())})}chase(t){this.chasing=!!t&&!!this.personalTrack,this.stage.setTrack(this.chasing?this.personalTrack.course:null),this.hud.showTrack(this.personalTrack,this.chasing),this.showOptions()}showOptions(){this.dirty=!0;let t=this.opt;this.sound.configure(t),this.view.guide=t.guide||this.chasing,this.view.first=t.first,this.view.motion=t.motion,xf(t),this.hud.sync(t);let e=Ze[t.site];et("origin").textContent=e.origin,et("summit").textContent=e.name,et("altitude").textContent=$i(e.altitude),et("thumbnail").style.backgroundImage='url("'+Hn(Pn[t.site].preview)+'")';for(let n of Da.querySelectorAll("[data-view]:not(#hud)"))n.setAttribute("aria-pressed",String(n.dataset.view===(t.first?"first":"quarter")));et("sound").innerHTML=Me(t.sound?"sound":"muted"),et("sound").setAttribute("aria-pressed",String(t.sound)),this.flight&&(this.flight.assist=t.assist,this.flight.autoDeploy=t.autoDeploy)}setMode(t){this.pace(!1),this.mode=t,Da.dataset.state=t,et("title").hidden=t!=="title"&&t!=="loading"&&t!=="fault",et("title").inert=t==="loading"||t==="fault",et("loading").hidden=t!=="loading",et("hud").hidden=!Ua.includes(t),this.previous=0,this.dirty=!0,this.input.reset(),this.sound.setActive(t==="flying"||t==="replay"||t==="benchmark"),Ua.includes(t)&&!this.frameId&&(this.frameId=requestAnimationFrame(this.frame))}title(){this.approachSite=null,this.chasing=!1,this.savedTrack=this.personalTrack=null,this.hud.showTrack(null,!1),this.stateId++,(this.mode==="loading"||this.mode==="fault")&&this.stage.dispose(),this.panel.close(),this.setMode("title"),this.flight=null,this.recovery.reset(),this.replayFrame=null,this.check=null,this.paused=null,this.record=null,this.trace.reset(),this.showOptions()}async prepare(t=!1,e=!1,n=!1){if(this.mode==="loading")return;e||this.sound.unlock(),this.panel.close(),this.setMode("loading");let s=++this.stateId,r=this.opt;et("launch-actions").classList.toggle("approach",this.approachSite===r.site&&!t),this.progress(3,"\uC7A5\uBE44 \uC900\uBE44 \uC911"),et("place").textContent=Ze[r.site].name;try{if(!this.stage.engine&&(await new Promise(o=>requestAnimationFrame(()=>setTimeout(o,0))),s!==this.stateId))return;let a=await this.stage.load(r,this.progress);if(s!==this.stateId||!a||(this.ghosts.has(r.site)||this.ghosts.set(r.site,bf(r.site)),this.personalTrack=this.ghosts.get(r.site),this.chasing=!1,this.savedTrack=null,this.stage.setTrack(null),this.view.guide=r.guide,this.hud.showTrack(this.personalTrack,!1),this.flight=new ss(a,r),this.section=!1,this.trace.reset(),this.time=0,this.stage.reset(),await this.stage.prime(this.flight,this.view),s!==this.stateId))return;if(this.progress(100,"\uC774\uB959 \uC900\uBE44 \uC644\uB8CC"),t){this.check=new so(a,r),this.beginPass();return}this.setMode("ready"),this.hud.reset(a,r,this.mode,this.input),this.stage.resetMetrics(),n&&!document.hidden&&a.spans?.length&&this.start(!0)}catch(a){s===this.stateId&&this.offline(a)}}beginPass(){let t=this.check;this.flight=t.start(),this.time=this.flight.time,this.view.first=t.first,this.stage.reset(),this.sound.reset(),this.setMode("benchmark"),this.hud.reset(this.flight.world,{...this.opt,first:t.first},"benchmark",this.input),et("sample-bar").value=0,et("sample-label").textContent=(t.first?"1\uC778\uCE6D":"\uCFFC\uD130\uBDF0")+" \xB7 \uC900\uBE44 \uC911"}cancelTest(){this.title(),this.panel.open("settings",this)}checkFrame(t,e){let n=this.check;if(n.tick(t,this.stage.received)){if(n.rows.length===1){this.beginPass();return}this.view.first=this.opt.first,this.setMode("scores"),this.panel.open("scores",this);return}if(this.time=n.flight.time,n.elapsedMs>=Li){let s=(n.elapsedMs-Li)/Or,r=(n.first?"1\uC778\uCE6D \xB7 1 / 2":"\uCFFC\uD130\uBDF0 \xB7 2 / 2")+" \xB7 "+Math.ceil((1-s)*Or/1e3)+"\uCD08";et("sample-label").textContent!==r&&(et("sample-label").textContent=r),et("sample-bar").value=s}this.render(n.flight,e)}progress(t,e){et("progress").value=t,et("stage").textContent=e,et("percent").textContent=t+"%"}offline(t){this.stateId++,this.setMode("fault"),this.stage.dispose(),this.panel.open("fault",this)}start(t=!1){if(this.mode!=="ready")return;this.sound.unlock(),this.trace.reset(),this.time=0,this.setMode("flying");let e=this.flight;if(e.start(),this.savedTrack=null,this.record=null,this.awards=null,this.counted=!1,this.recovery.reset(),e.previousNear=Vs(this.opt.site).near,e._line=e._lineStart=e._latest=e._edge=0,e._reached=e._record=!1,this.recovery.capture(e),this.trace.push(e,!0),this.section=t,t){e.popEvents();let n=e.world.spans[0];for(;e.z>n.z+355&&e.time<36&&!e.impact;)e.update(1/12),this.trace.push(e),Hl(e),this.recovery.capture(e);this.time=e.time,this.sound.reset(),e.popEvents()}this.hud.reset(e.world,this.opt,this.mode,this.input),this.events(),this.stage.resetMetrics()}events(){this.flight.phase==="flight"&&Hl(this.flight);for(let t of this.flight.popEvents())(t.type==="line"||t.type==="record"||t.type==="goal")&&!this.opt.challenges||(this.sound.event(t),this.hud.event(t,this.opt))}pace(t){this.fast=!!t,et("pace").setAttribute("aria-pressed",String(this.fast)),et("factor").textContent=this.fast?"1\xD7":"3\xD7"}rewind(t,e=!1){let n=this.flight,s=!!n.landing,r=this.recovery.restore(n,this.trace,t,e);r&&(e&&(this.playing=this.seeking=!1,this.replayFrame=this.savedTrack=null,s&&(this.counted=!1,n.previousNear=Vs(this.opt.site).near,n._record=!1)),this.panel.close(),this.record=null,this.awards=null,this.paused=null,this.stage.reset(),this.time=n.time,this.setMode("flying"),this.sound.unlock(),this.sound.reset(),this.hud.reset(n.world,this.opt,this.mode,this.input),this.hud.notify(e?"\uC9C1\uC811 \uC870\uC885":Math.round(r)+"\uCD08 \uC804\uC73C\uB85C",.85,"calm"),this.render(n,0))}retry(){!this.flight||!this.stage.world||(this.panel.close(),this.paused=null,this.flight=new ss(this.stage.world,this.opt),this.stage.reset(),this.personalTrack=this.ghosts.get(this.opt.site),this.chase(this.chasing),this.setMode("ready"),this.start(this.section??!1))}camera(t){let e=this.opt.first;if(this.opt.first=t,this.showOptions(),t!==e&&(this.input.yaw=this.input.pitch=this.input.look.x=this.input.look.y=0,this.input.look.zoom=1,this.stage.reset(),this.dirty=!0,this.mode!=="title")){if(this.mode==="paused"){this.render(this.flight,0);return}this.hud.notify(t?"1\uC778\uCE6D":"\uCFFC\uD130\uBDF0",1.1)}}pause(){this.mode!=="flying"&&this.mode!=="ready"||(this.paused=this.mode,this.setMode("paused"),this.panel.open("pause",this))}resume(){this.mode==="paused"&&(this.panel.close(),this.sound.unlock(),this.setMode(this.paused||"flying"),this.paused=null,this.hud.reset(this.flight.world,this.opt,this.mode,this.input),this.stage.resetMetrics())}closePanel(){this.panel.kind&&(this.panel.kind==="pause"?this.resume():["scores","results","fault"].includes(this.panel.kind)?this.title():this.mode==="paused"?this.panel.open("pause",this):this.panel.close())}finish(){this.trace.push(this.flight,!0);let t=this.flight.world.theme;this.savedTrack=Mf(this.flight,this.trace,this.ghosts.get(t)),this.savedTrack&&this.ghosts.set(t,this.savedTrack),this.record=yf(this.opt.site,this.flight,this.counted),this.counted=!0,this.awards=Cf(this.flight),this.results()}results(){this.setMode("results"),this.panel.open("results",this)}replay(t=!1){if(!this.trace.length||!this.flight)return;this.panel.close(),this.stage.reset(),this.sound.unlock(),this.setMode("replay"),this.replayFrame={world:this.flight.world,wind:{}},this.hud.reset(this.flight.world,this.opt,this.mode,this.input),this.rate=t?.5:1;let e=t==="pass"?this.flight.passTime:t==="side"?this.flight.wallTime:this.flight.closestTime;this.cursor=t?Math.max(0,e-1.7):0,this.seeking=!1,et("rate").textContent=this.rate+"\xD7",et("duration").textContent=ri(this.trace.duration),et("seek").max=this.trace.duration,et("seek").value="0",this.transport(!0),this.paintReplay(0)}transport(t){this.mode==="replay"&&(t&&this.cursor>=this.trace.duration-.001&&(this.cursor=0,this.stage.reset()),t&&this.stage.resetMetrics(),this.playing=t,this.sound.setActive(t),et("transport").innerHTML=Me(t?"pause":"play"),et("transport").setAttribute("aria-label",t?"\uC77C\uC2DC\uC815\uC9C0":"\uACC4\uC18D \uC7AC\uC0DD"))}paintReplay(t){let e=this.replayFrame.passes,n=this.trace.sample(this.cursor,this.replayFrame);this.playing&&t>0&&n.passes>e&&this.sound.event({type:"pass",side:n.terrainSide}),et("seek").value=String(this.cursor);let s=et("take-controls"),r=(n.phase==="flight"||n.phase==="canopy")&&this.recovery.at(this.flight,this.cursor)>=0;s.disabled===r&&(s.disabled=!r);let a=et("seek-time"),o=ri(this.cursor);a.textContent!==o&&(a.textContent=o),this.time=this.cursor,this.render(n,t),this.cursor>=this.trace.duration&&this.playing&&this.transport(!1)}expand(){let t=document.documentElement;document.fullscreenElement||document.webkitFullscreenElement?(document.exitFullscreen||document.webkitExitFullscreen)?.call(document)?.catch(Xu):(t.requestFullscreen||t.webkitRequestFullscreen)?.call(t)?.catch(Xu)}action(t){let e=this.mode;if(e==="benchmark"){["stop","pause","escape"].includes(t)&&this.cancelTest();return}if(t==="bench"&&(e==="title"||e==="scores"))return this.prepare(!0);if(t==="expand")return this.expand();if(t==="close"||t==="ok"||t==="escape"&&this.panel.kind)return this.closePanel();if(t==="home"||t==="cancel")return this.title();if(t==="next-site"&&e==="results"&&this.flight.landing)return this.opt.site=(this.flight.world.theme+1)%Ze.length,this.showOptions(),this.prepare();if(t==="dive-in"&&e==="title")return this.prepare(!1,!1,!0);if(t==="again"||t==="play")return this.prepare();if(t==="resume")return this.resume();if(t==="section"&&e==="ready")return this.start(!0);if((t==="space"||t==="enter")&&e==="ready"&&this.approachSite===this.opt.site)return this.start(!0);if(t==="another"&&e==="flying"&&!this.panel.kind&&!et("another").hidden)return this.rewind(this.hud.redoTime);if(t==="rewind"&&["paused","flying","results"].includes(e)&&!["settings","help"].includes(this.panel.kind)&&this.flight)return this.rewind();if(t==="pursue"&&e==="results"&&this.flight?.landing&&this.ghosts.get(this.opt.site))return this.chasing=!0,this.retry();if(t==="ghost"&&e==="ready"&&this.personalTrack)return this.chase(!this.chasing);if(t==="guide"&&e==="ready"){if(this.chasing)return this.opt.guide=!0,this.chase(!1);this.opt.guide=!this.opt.guide,this.showOptions();return}if(t==="pace"&&e==="flying"&&this.flight.phase==="canopy"&&this.flight.clearance>24){this.pace(!this.fast);return}if(t==="retry"&&["flying","results","paused","replay"].includes(e)&&!["settings","help"].includes(this.panel.kind))return this.retry();if(K_.includes(t)&&(e==="title"||e==="paused"))return this.panel.open(t,this);if(t==="replay"&&e==="results")return this.replay();if(t==="closest"&&e==="results")return this.replay(!0);if(t==="crossing"&&e==="results")return this.replay("pass");if(t==="brush"&&e==="results"&&this.flight.wallTime)return this.replay("side");if(!(this.panel.kind&&t!=="pause")){if(t==="sound"||t==="mute"){this.opt.sound=!this.opt.sound,this.showOptions(),this.sound.unlock(),Ua.includes(e)&&this.hud.notify(this.opt.sound?"\uD6A8\uACFC\uC74C \uCF1C\uC9D0":"\uD6A8\uACFC\uC74C \uAEBC\uC9D0");return}if(["camera","quarter","first"].includes(t))return this.camera(t==="first"||t==="camera"&&!this.opt.first);if(t==="toggle"||t==="hud"){this.opt.hud=!this.opt.hud,this.showOptions();return}if(e==="paused"&&t==="pause"&&this.panel.kind==="pause")return this.resume();if(t==="pause"||t==="escape"){e==="loading"&&this.title(),e==="replay"?this.results():this.pause();return}if(t==="take-controls"&&e==="replay"&&!et("take-controls").disabled)return this.rewind(this.cursor,!0);if(t==="transport"||t==="space"&&e==="replay")return this.transport(!this.playing);if(t==="rate"){this.rate=Wu[(Wu.indexOf(this.rate)+1)%Wu.length],et("rate").textContent=this.rate+"\xD7";return}if(t==="enter"||t==="space"||t==="jump"||t==="deploy"){if(e==="title")return this.prepare();if(e==="ready")return this.start();e==="flying"&&t!=="enter"&&this.flight.deploy()&&(this.events(),this.trace.push(this.flight,!0))}}}changed(){let{x:t,y:e,zoom:n}=this.view.look;return this.dirty||this.hud.time>0||this.lastX!==t||this.lastY!==e||this.lastZoom!==n}render(t,e){let n=performance.now(),s=this.opt.motion?this.time:0,r=this.mode==="flying"?t.display():this.mode==="benchmark"?t.display(this.check.elapsedMs/(oe*1e3)-this.check.steps):t,a=this.stage.draw(r,e,this.view,s);this.hud.update(t,a,this.opt,e,this.stage.clock,this.mode,n),this.hud.stats(this.stage.clock,n),(this.mode==="flying"||this.mode==="benchmark"||this.mode==="replay"&&this.playing)&&this.sound.update(t,e,this.view.first),this.lastX=this.view.look.x,this.lastY=this.view.look.y,this.lastZoom=this.view.look.zoom,this.dirty=!1}frame(t){if(this.frameId=0,!Ua.includes(this.mode)||!this.flight)return;let e=this.previous?nt((t-this.previous)*.001,0,.15):0;this.previous=t;let n=this.flight;if(this.input.poll(e),this.time+=e,this.mode==="flying"){this.fast&&(n.phase!=="canopy"||n.clearance<=24||this.input.x||this.input.y)&&this.pace(!1);let s=this.fast?3:1;for(let r=0;r<s;r++)if(n.update(e,this.input.x,this.input.y),this.trace.push(n),this.events(),this.recovery.capture(n),r>0&&(this.time+=e),this.fast&&n.clearance<=24){this.pace(!1);break}this.render(n,e),(n.landing&&n.phaseTime>=1.94||n.impact&&n.phaseTime>=.65)&&this.finish()}else this.mode==="benchmark"?this.checkFrame(t,e):this.mode==="replay"?this.playing&&!this.seeking?(this.cursor=Math.min(this.trace.duration,this.cursor+e*this.rate),this.paintReplay(e)):this.changed()&&this.paintReplay(e):(this.opt.motion||this.changed())&&this.render(n,e);Ua.includes(this.mode)&&!this.frameId&&(this.frameId=requestAnimationFrame(this.frame))}},i4=new qu;"serviceWorker"in navigator&&window.addEventListener("load",()=>{let i=()=>navigator.serviceWorker.register("../sw.js").catch(Xu);"requestIdleCallback"in window?window.requestIdleCallback(i,{timeout:3e3}):setTimeout(i,500)},{once:!0});})();
