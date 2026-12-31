import * as T from 'three';
import { shade } from './projection.js';
import { buildBridges } from './bridge-art.js';

const vertexShader = /*glsl*/ `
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
`;
const fragmentShader =
  /*glsl*/ `
uniform sampler2D rockMap,earthMap,veinMap;
uniform vec3 sun,skyTop,haze;
uniform float climate;
uniform vec4 pilot;
varying vec3 loc;
varying vec4 mat;
varying vec2 st;
` +
  shade +
  /*glsl*/ `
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
`;

export function addBridges(scene, data, fx) {
  const material = new T.ShaderMaterial({
    name: 'Viaduct',
    uniforms: fx.uniforms,
    vertexShader,
    fragmentShader,
    toneMapped: false,
  });
  for (const model of buildBridges(data)) {
    const geometry = new T.BufferGeometry();
    const stream = new T.InterleavedBuffer(model.vertices, 9);
    geometry.setAttribute('position', new T.InterleavedBufferAttribute(stream, 3, 0));
    geometry.setAttribute('uv', new T.InterleavedBufferAttribute(stream, 2, 3));
    geometry.setAttribute('tint', new T.InterleavedBufferAttribute(stream, 4, 5));
    geometry.setIndex(new T.BufferAttribute(model.indices, 1));
    geometry.computeBoundingSphere();
    // Reject hidden terrain fragments under and behind the span.
    const mesh = new T.Mesh(geometry, material);
    mesh.renderOrder = -1;
    scene.add(mesh);
  }
  return material;
}
