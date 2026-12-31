import * as T from 'three';
import { Spindrift, colors } from './spindrift.js';

// Keep depth testing against the scenery and both pilots. Only the
// visible capsules are sent to the GPU, all in one draw call.
export class DriftGL extends Spindrift {
  constructor(scene, id) {
    super(id);
    const g = new T.InstancedBufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3));
    g.setIndex([0, 1, 2, 2, 1, 3]);
    const a = (this.buffer = new T.InstancedInterleavedBuffer(this.points, 7).setUsage(T.DynamicDrawUsage));
    g.setAttribute('centre', new T.InterleavedBufferAttribute(a, 3, 0));
    g.setAttribute('trace', new T.InterleavedBufferAttribute(a, 4, 3));
    const m = new T.ShaderMaterial({
      name: 'Spindrift',
      depthWrite: false,
      transparent: true,
      toneMapped: false,
      uniforms: {
        screenSize: { value: new T.Vector2() },
        tint: { value: new T.Color(colors[id]).convertLinearToSRGB() },
      },
      vertexShader: `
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
        }`,
      fragmentShader: `
        uniform vec3 tint;
        varying vec3 q;
        void main(){
          float soft=max(0.,1.-dot(q.xy,q.xy));
          gl_FragColor=vec4(tint,q.z*soft*soft);
        }`,
    });
    this.obj = new T.Mesh(g, m);
    this.obj.frustumCulled = false;
    this.obj.renderOrder = 124;
    scene.add(this.obj);
  }
  draw(f, c, t, w, h) {
    const obj = this.obj,
      n = this.sample(f, c, t, h, w);
    obj.visible = n > 0;
    if (!n) return;
    obj.geometry.instanceCount = n / 7;
    obj.material.uniforms.screenSize.value.set(w, h);
    this.buffer.clearUpdateRanges();
    this.buffer.addUpdateRange(0, n);
    this.buffer.needsUpdate = true;
  }
}
