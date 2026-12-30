// A single indexed draw contains both skins of a 7-cell ram-air wing,
// open intake ribs, the fan of suspension lines, risers and pilot chute.
// All vertices are carried by the same inflation and banking functions:
// a folded wing still keeps its lines attached to the bottom skin.
import * as T from 'three';
import { canopyFrame } from './aviator-canopy-frame.js';

function sew(lean) {
  const coords = [],
    tags = [],
    ids = [];
  // U: signed span; V: chord, W: depth. The fourth component of a tag
  // distinguishes the leading, rear and control line attachment points.
  const point = (x, y, z, a, b = 0, c = 0, d = 0) => {
    coords.push(x, y, z);
    tags.push(a, b, c, d);
  };
  const patch = (nx, ny, put) => {
    const first = coords.length / 3;
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        put(i / nx, j / ny, i, j);
        if (i < nx && j < ny) {
          const a = first + j * (nx + 1) + i,
            b = a + nx + 1;
          ids.push(a, b, a + 1, a + 1, b, b + 1);
        }
      }
  };
  const width = lean ? 28 : 42,
    depth = lean ? 8 : 13;
  for (const s of [1, -1]) {
    // Denser rings around the rounded nose.
    patch(width, depth, (u, v) => point(u * 2 - 1, v * v, s, 1));
  }
  for (let i = 0; i <= 7; i++) {
    const x = (2 * i) / 7 - 1;
    patch(depth, 1, (v, w) => point(x, v * v, w * 2 - 1, 2));
  }
  patch(width, 1, (u, w) => point(u * 2 - 1, 0.047, w * 2 - 1, 3));
  patch(width, 1, (u, w) => point(u * 2 - 1, 1, w * 2 - 1, 1));
  for (const s of [-1, 1]) {
    // Dark reinforcement tape from the shoulder yoke to the free ends.
    for (const rear of [-1, 1]) patch(1, 3, (u, v) => point(s, 0, 0, 4, v, u * 2 - 1, rear));
    for (const rear of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const x = ((1 + 2 * i) * s) / 7;
        for (const v of rear < 0 ? [0.11, 0.29] : [0.55, 0.75]) {
          patch(1, lean ? 2 : 3, (u, t) => point(x, v, -1, 5, t, u * 2 - 1, rear));
        }
      }
    }
    // The control cascade meets the glove at the brake toggle.
    for (let i = 0; i < 4; i++) {
      patch(1, 3, (u, t) => point(((1 + 2 * i) * s) / 7, 0.99, -1, 6, t, u * 2 - 1, s));
    }
    patch(1, 3, (u, t) => point(s, 0, 0, 7, t, u * 2 - 1, s));
  }
  // Once the wing is loaded the extractor collapses. Keep this optional
  // section at the end of the index buffer so it can be skipped entirely.
  const canopyIndices = ids.length;
  patch(lean ? 16 : 24, lean ? 4 : 6, (u, v) => point(u, v, 0, 8));
  for (let i = 0; i < 4; i++) patch(1, 2, (u, t) => point(0.25 * i, 1, 0, 9, t, u * 2 - 1));
  patch(1, 5, (u, t) => point(0, 0, 1, 10, t, u * 2 - 1));
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
  g.setAttribute('sail', new T.Float32BufferAttribute(tags, 4));
  g.setIndex(ids);
  g.userData.loadedCount = canopyIndices;
  g.boundingSphere = new T.Sphere(new T.Vector3(0, 3, 2.5), 7.2);
  return g;
}

const vertex = /*glsl*/ `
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
`;

const fragment = /*glsl*/ `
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
`;
function vectorArray() {
  return [new T.Vector3(), new T.Vector3()];
}
export class Parachute {
  constructor(pilot, lean) {
    const { dye, band, shadow, sun, sky } = pilot;
    this.frame = {};
    this.q = new T.Quaternion();
    this.angles = new T.Euler();
    this.u = {
      dye,
      band,
      shadow,
      sun,
      sky,
      size: { value: new T.Vector4() },
      state: { value: new T.Vector4() },
      roll: { value: new T.Vector4() },
      centre: { value: new T.Vector3() },
      mount: { value: vectorArray() },
      hand: { value: vectorArray() },
    };
    const mat = new T.ShaderMaterial({
      uniforms: this.u,
      vertexShader: vertex,
      fragmentShader: fragment,
      side: T.DoubleSide,
      toneMapped: false,
    });
    this.group = new T.Mesh(sew(lean), mat);
    this.group.name = 'Ram-air · 7-cell';
    this.group.visible = false;
  }
  update(f, p, t) {
    const q = this.frame,
      u = this.u;
    this.group.visible = p.open > 0 || (f.phase === 'opening' && p.age > 0.087);
    if (!this.group.visible) return;
    canopyFrame(f, q);
    u.centre.value.set(q.x, q.y, q.z);
    u.size.value.set(q.half, q.chord, q.arc, q.air);
    u.state.value.set(q.line, q.fold, f.flare || 0, f.bank || 0);
    const drogue = Math.min(1, q.line * 3) * Math.max(0, 1 - q.air * 1.6) * (1 - q.fold);
    u.roll.value.set(q.sin, q.cos, drogue, t);
    const geometry = this.group.geometry;
    geometry.setDrawRange(0, drogue > 0.005 ? geometry.index.count : geometry.userData.loadedCount);
    this.q.setFromEuler(this.angles.set(p.pitch, 0, -p.bank, 'YXZ'));
    for (let i = 0; i < 2; i++) {
      const s = i * 2 - 1;
      const mount = u.mount.value[i],
        hand = u.hand.value[i];
      mount.set(s * 0.16, 0.081, -0.526).applyQuaternion(this.q);
      mount.y += p.y - f.y;
      const brake = 0.5 * (f.flare || 0) + Math.min(1, Math.max(0, s * p.turn * 1.3)) * 0.6;
      const upper = 0.22 + brake * 0.96,
        fore = -1.91 + brake * 0.23;
      const beta = 0.11 + 0.42 * brake;
      const a = 0.33 * Math.cos(0.5),
        b = 0.397 * Math.cos(beta);
      const x = 0.225 + a * Math.cos(upper) + b * Math.cos(fore);
      const y = 0.044 - 0.33 * Math.sin(0.5) - 0.397 * Math.sin(beta);
      const z = -0.455 + a * Math.sin(upper) + b * Math.sin(fore);
      hand.set(s * x, y, z).applyQuaternion(this.q);
      hand.y += p.y - f.y;
      hand.lerp(mount, 1 - p.grip);
      // Release the risers after landing. Slack lines settle into a fan.
      const slack = q.fold * q.fold;
      mount.y += slack * (-0.957 - mount.y);
      mount.z += slack * (0.73 - mount.z);
      hand.lerp(mount, slack);
    }
  }
  dispose() {
    this.group.geometry.dispose();
    this.group.material.dispose();
  }
}
