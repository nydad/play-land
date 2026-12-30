import * as T from 'three';
import { clamp, lerp, TAU } from '../math.js';
import { exitRing, Plume } from './effects.js';
import { regions } from './regions.js';
const rgb = (c) => new T.Color(c).convertLinearToSRGB();
const fullScreen = 'varying vec2 coords; void main(){coords=position.xy;gl_Position=vec4(position.xy,1.,1.);}';
export function horizon(world, img, light) {
  const region = regions[world.theme];
  const tex = new T.Texture(img);
  tex.needsUpdate = true;
  const uniforms = {
    panorama: { value: tex },
    haze: { value: rgb(light.fog) },
    zenith: { value: rgb(region.zenith) },
    sun: { value: new T.Vector3(...light.sun) },
    eye: { value: new T.Matrix3() },
    horizon: { value: region.horizon },
    scale: { value: new T.Vector2() },
    travel: { value: 0 },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: fullScreen,
    fragmentShader: `
      varying vec2 coords;uniform sampler2D panorama;
      uniform vec3 haze,zenith,sun;
      uniform mat3 eye;uniform vec2 scale;uniform float horizon,travel;
      void main(){
        vec3 ray=normalize(eye*vec3(coords*scale,1.));
        float theta=atan(ray.x,-ray.z);
        float x=.5+theta*.318;
        float h=asin(clamp(ray.y,-1.,1.));
        float y=h*.788 + horizon + travel*.041;
        vec3 col=texture2D(panorama,vec2(1.-abs(1.-abs(x)),clamp(y,.001,.998))).rgb;
        col=mix(col,zenith,smoothstep(.86,1.26,y));
        col=mix(col,haze,1.-smoothstep(.00,.37,y));
        float sunCos=max(0.,dot(ray,sun));
        col+=vec3(.34,.24,.12)*pow(sunCos,28.)+vec3(.29,.28,.23)*pow(sunCos,250.);
        gl_FragColor=vec4(col,1.);
      }`,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  mesh.renderOrder = -100;
  mesh.frustumCulled = false;
  mesh.onBeforeRender = () => {};
  return {
    mesh,
    update(f) {
      const c = f.cam;
      uniforms.scale.value.set((c.aspect * 0.5) / c.focal, 0.5 / c.focal);
      uniforms.eye.value.set(c.rx, c.ux, c.fx, c.ry, c.uy, c.fy, c.rz, c.uz, c.fz);
      uniforms.travel.value = clamp(f.me.s / world.length);
    },
    dispose() {
      mesh.geometry.dispose();
      tex.dispose();
      material.dispose();
    },
  };
}

export class Portals {
  constructor(scene, w) {
    const points = [],
      attrs = [],
      indices = [];
    const gates = (w.portals || w.gates).concat(exitRing(w));
    this.offsets = [];
    this.main = w.gates.concat(gates[gates.length - 1]);
    gates.forEach((q, i) => {
      if (!q.alternate) this.offsets.push(i);
    });
    for (const q of gates) {
      const count = 80;
      for (let i = 0; i <= count; i++) {
        const a = (i * TAU) / count;
        for (const d of [-1, 1]) {
          const r = q.r * (1 + d * 0.27);
          const v = points.length / 3;
          points.push(q.x + r * Math.cos(a), q.y + r * Math.sin(a), -q.s);
          attrs.push(i / count, d, q.finish ? 2 : +q.bonus, q.s);
          if (i && d === -1) indices.push(v - 2, v - 1, v, v, v - 1, v + 1);
        }
      }
    }
    this.world = w;
    const geo = (this.geo = new T.BufferGeometry());
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
    geo.setAttribute('data', new T.Float32BufferAttribute(attrs, 4));
    geo.setIndex(indices);
    const uniforms = (this.uniforms = { clock: { value: 0 }, at: { value: 0 }, target: { value: 0 } });
    this.material = new T.ShaderMaterial({
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      uniforms,
      vertexShader: `
      attribute vec4 data;varying vec4 frag;
      void main(){frag=data;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader: `
      uniform float target,clock,at;varying vec4 frag;
      void main(){
        float ring=frag.z;bool gold=ring>.5;
        float d=frag.w-at;
        if(d< -4.8||d>615.)discard;
        float now=abs(frag.w-target)<1.?1.:0.;
        float r=frag.y;
        float angle=frag.x;
        float falloff=(1.-smoothstep(280.,597.,d))*smoothstep(-4.8,-2.,d);
        float dd=min(.34,fwidth(r))*.63;
        float girth=.109+dd*.77;
        float delta=abs(r)-girth;
        float face=1.-smoothstep(-dd,dd+.001,delta);
        float middle=1.-smoothstep(-dd,dd+.001,abs(r)-girth*.45);
        float bright=pow(max(0.,1.-abs(r)),4.);
        float edge=1.-smoothstep(-dd,dd+.001,abs(r)-girth*1.75);
        vec3 led=gold?vec3(1.,.705,.031):vec3(.05,.97,1.);
        vec3 ink=gold?vec3(.66,.21,.014):vec3(0.,.29,.56);
        vec3 c=mix(led,mix(ink,led,face),edge);
        c=mix(c,vec3(1.),middle);
        float run=fract(angle*8.-clock*.33);
        float block=(1.-smoothstep(.31,.35,run))*smoothstep(.02,.045,run);
        float dash=block*(1.-smoothstep(.068,.105,abs(r-.31)));
        float boost=smoothstep(.8,1.,sin(angle*50.265-clock*2.4))*.65;
        c=mix(c,vec3(1.),dash*.94+bright*boost*.58);
        float a=max(max(.55*bright,edge),dash);
        if(ring>1.5){
          float tile=mod(floor(angle*42.)+floor((r+.34)*5.),2.);
          float flag=1.-smoothstep(.295,.33,abs(r));
          c=mix(led,mix(vec3(.03,.08,.15),vec3(1.),tile),flag);
          a=max(a,1.-smoothstep(.39,.45,abs(r)));
        }
        gl_FragColor=vec4(c,a*falloff*(.58+now*.42));
      }`,
    });
    this.material.forceSinglePass = true;
    this.rings = new T.Mesh(geo, this.material);
    this.rings.frustumCulled = false;
    this.rings.renderOrder = 2;
    scene.add(this.rings);
    this.core = new T.Mesh(
      new T.OctahedronGeometry(1),
      new T.MeshBasicMaterial({ color: 0xeaffff, transparent: true, opacity: 0.85 }),
    );
    this.core.renderOrder = 3;
    scene.add(this.core);
    this.aux = this.core.clone();
    this.aux.material = this.core.material.clone();
    scene.add(this.aux);
    this.gates = gates;
  }
  update(f) {
    const a = this.main[f.next];
    this.uniforms.clock.value = f.motion ? f.time : 0;
    this.uniforms.at.value = f.me.s;
    this.uniforms.target.value = a?.s ?? 1e6;
    const size = 80 * 6,
      first = Math.max(0, (this.offsets[f.next] || 0) - 2);
    this.geo.setDrawRange(first * size, Math.min(9, this.gates.length - first) * size);
    this.updateCore(this.core, a, f);
    this.updateCore(this.aux, a?.low, f);
  }
  updateCore(core, a, f) {
    core.visible = false;
    if (a && !a.finish && a.s - f.me.s > 3) {
      const d = a.s - f.me.s;
      core.visible = true;
      core.position.set(a.x, a.y, -a.s);
      core.rotation.y = f.motion ? f.time : 1;
      core.material.color.setHex(a.bonus ? 0xffbc15 : 0xf1ffff);
      core.material.opacity = clamp((d - 10) / 16) * 0.94;
      const k = Math.max(0.48, Math.min(a.r * 0.101, d * 0.011));
      core.scale.set(k, k * 1.26, k);
    }
  }
  dispose() {
    this.geo.dispose();
    this.material.dispose();
    this.core.geometry.dispose();
    this.core.material.dispose();
    this.aux.material.dispose();
  }
}

export class Air {
  constructor(scene, kit) {
    this.plume = new Plume();
    this.uniforms = { power: { value: new T.Vector4() }, burst: { value: new T.Vector4() }, clock: { value: 0 } };
    this.material = new T.ShaderMaterial({
      uniforms: this.uniforms,
      depthWrite: false,
      depthTest: false,
      transparent: true,
      vertexShader: fullScreen,
      fragmentShader: `
      varying vec2 coords; uniform vec4 power;uniform vec4 burst; uniform float clock;
      void main(){
        vec2 p=coords-vec2(0.,.024);
        float d=length(p);
        float edge=smoothstep(.46,1.45,d);
        float angle=atan(p.y,p.x);
        float key=floor(angle*46.);
        float k=fract(sin(key*78.233)*4375.545);
        float ray=fract(angle*46.)-.49;
        float t=fract(clock*(1.7+1.64*k)+k*43.);
        float streak=clamp(1.-abs(ray)*59./(.52+k),0.,1.)*smoothstep(.28,.44,d)*smoothstep(.1,.2,t)*pow(max(0.,1.-abs(d-t*1.56)*3.),4.);
        float dash=power.z;
        float flash=power.w;
        float effect=max(max(power.y,power.x),max(burst.y,flash));
        float haze=edge*(.24*dash+.25*flash+burst.y*.12+burst.w*.15+power.y*.065);
        float pulse=smoothstep(.7,1.1,1.-abs(d-(1.-flash)*1.4)*4.)*flash*.58;
        float a=(streak*(k+.47)*effect*.98+haze+pulse)*burst.z;
        vec3 c=mix(vec3(.06,.67,1.),vec3(1.,.61,.023),max(dash,burst.x*flash));
        gl_FragColor=vec4(mix(c,vec3(1.),clamp(streak*3.1+pulse,0.,1.)),a);
      }`,
    });
    this.speed = new T.Mesh(new T.PlaneGeometry(2, 2), this.material);
    this.speed.frustumCulled = false;
    this.speed.renderOrder = 5;
    scene.add(this.speed);
    const n = 22,
      indices = [];
    this.tail = new T.BufferGeometry();
    this.xy = new T.Float32BufferAttribute(new Float32Array(2 * n * 2 * 3), 3).setUsage(T.DynamicDrawUsage);
    this.data = new T.Float32BufferAttribute(new Float32Array(2 * n * 2 * 2), 2).setUsage(T.DynamicDrawUsage);
    for (let side = 0; side < 2; side++) {
      for (let k = 0; k < n - 1; k++) {
        const i = side * n * 2 + k * 2;
        indices.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
      }
    }
    this.tail.setAttribute('position', this.xy);
    this.tail.setAttribute('uv', this.data);
    this.tail.setIndex(indices);
    this.film = new T.ShaderMaterial({
      depthWrite: false,
      side: T.DoubleSide,
      transparent: true,
      uniforms: { dash: { value: 0 } },
      vertexShader:
        'varying vec2 alpha;void main(){alpha=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader: `
      uniform float dash;varying vec2 alpha; void main(){
        float hot=1.-abs(alpha.x);
        vec3 c=mix(vec3(.38,.91,1.),vec3(1.,.69,.1),dash);
        gl_FragColor=vec4(mix(c,vec3(1.),pow(hot,2.)),alpha.y*hot*(.30+.85*pow(hot,3.)));
      }`,
    });
    this.film.forceSinglePass = true;
    this.trails = new T.Mesh(this.tail, this.film);
    this.trails.frustumCulled = false;
    this.trails.renderOrder = 4;
    scene.add(this.trails);
  }
  update(f, quality) {
    this.plume.emit(f);
    const u = this.uniforms;
    u.power.value.set(f.speed, f.near, f.dash, f.flash);
    u.burst.value.set(+f.gold, f.wave, f.motion ? 1 : 0, f.thread);
    u.clock.value = this.plume.phase;
    this.speed.visible =
      f.motion && !f.cool && !f.recover && !!f.sim && (quality < 3 || f.dash > 0.32 || f.flash > 0.37);
    const lines = this.plume.lines;
    const n = lines[0].length;
    this.trails.visible = f.motion && n > 1 && !f.pilot.head;
    if (!this.trails.visible) return;
    for (let side = 0; side < 2; side++) {
      const l = lines[side];
      for (let k = 0; k < 22; k++) {
        const p = l[Math.min(n - 1, k)],
          age = f.time - p.birth;
        const len = age * f.me.v;
        const r = (0.063 + len * 0.023) * (0.81 + f.speed * 0.34 + f.dash * 0.61);
        const z = p.z + p.vz * age;
        const alpha = clamp(0.55 + f.speed * 0.46 + f.dash * 0.3) * clamp(1 - age / 0.44);
        for (let j = 0; j < 2; j++) {
          const dir = j * 2 - 1,
            i = (side * 22 + k) * 2 + j;
          this.xy.setXYZ(
            i,
            p.x + p.vx * age + dir * r * f.cam.rx,
            p.y + p.vy * age + dir * r * f.cam.ry + age * 0.24,
            z + dir * r * f.cam.rz,
          );
          this.data.setXY(i, dir, alpha);
        }
      }
    }
    this.xy.needsUpdate = this.data.needsUpdate = true;
    this.film.uniforms.dash.value = f.dash;
  }
  dispose() {
    this.speed.geometry.dispose();
    this.material.dispose();
    this.tail.dispose();
    this.film.dispose();
  }
}
