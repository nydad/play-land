// Tailoring and dye are evaluated in rest space, so the stripe follows the
// creases as the pilot changes attack angle. No external material library.
export const cutVertex = /* glsl */ `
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
`;

export const cutFragment = /* glsl */ `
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
 lit=mix(lit,c*(1.2+pose.w*.46),light);
 gl_FragColor=vec4(lit,1.);
}
`;
