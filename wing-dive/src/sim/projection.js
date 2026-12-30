import * as T from 'three';
import { foldWing } from '../flight/spatial.js';
import { canopyAt } from './aviator-canopy-frame.js';

// Shadows are continuous in world metres. Project the animated pilot and
// parachute onto two axes perpendicular to the sun. A receiver can be a
// vertical wall as well as a meadow. No shadow camera, framebuffer or blur.
export function shadowBasis(uniforms) {
  const sun = uniforms.sun.value;
  const horizontal = new T.Vector3(sun.z, 0, -sun.x).normalize();
  const vertical = new T.Vector3().crossVectors(horizontal, sun);
  const point = new T.Vector3();
  const wing = {},
    tip = {};
  const outline = Array.from({ length: 9 }, () => new T.Vector2());
  uniforms.sunX = { value: horizontal };
  uniforms.sunY = { value: vertical };
  uniforms.outline = { value: outline };
  function project(i, x, y, z) {
    point.set(x, y, z);
    outline[i].set(point.dot(horizontal), point.dot(vertical));
  }
  return (f, p, canopy) => {
    foldWing(f, wing);
    const dy = p.y - f.y;
    function joint(index, x, y, n) {
      project(
        index,
        p.rx * x + p.ux * y + p.fx * n,
        dy + p.ry * x + p.uy * y + p.fy * n,
        p.rz * x + p.uz * y + p.fz * n,
      );
    }
    joint(0, 0, 0.071 - 0.21 * p.up, 0.757);
    joint(1, 0, 0.02 - 0.13 * p.seat, -0.83);
    for (let side = -1; side <= 1; side += 2) {
      const h = wing.cx + side * wing.hx,
        up = wing.cy + side * wing.hy,
        fore = -(wing.cz + side * wing.hz);
      const stand = p.up;
      joint(
        side < 0 ? 2 : 3,
        h * (1 - 0.668 * stand),
        up * (1 - stand) - 0.22 * stand,
        fore * (1 - stand) + stand * (p.grip * 1.01 - 0.21),
      );
    }
    uniforms.pilot.value.set(f.x, f.y, f.z, p.open);
    if (p.open <= 0) return;
    for (let i = 0; i < 3; i++) {
      canopyAt(f, i - 1, tip);
      project(4 + i, tip.x - f.x, tip.y - f.y, tip.z - f.z);
    }
    const depth = canopy.chord * 0.5;
    project(7, -Math.sin(f.yaw) * depth, depth * 0.109, Math.cos(f.yaw) * depth);
    outline[8].set(canopy.air, canopy.fold);
  };
}

export const shade = /*glsl*/ `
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
`;
