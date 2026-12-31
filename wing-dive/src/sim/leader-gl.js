import * as T from 'three';
import { Aviator } from './aviator.js';
import { guideAt, SMOKE_COUNT, smokeBank, smokePoints } from './formation.js';

// A single instanced strip of soft billboards. All particles participate
// in scene depth testing. Early depth rejection keeps the fill cost low.
function plume() {
  const g = new T.InstancedBufferGeometry();
  const attributes = new T.InstancedInterleavedBuffer(new Float32Array(5 * SMOKE_COUNT), 5).setUsage(
    T.DynamicDrawUsage,
  );
  g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3));
  g.setIndex([0, 1, 2, 2, 1, 3]);
  g.setAttribute('puff', new T.InterleavedBufferAttribute(attributes, 4, 0));
  g.setAttribute('strength', new T.InterleavedBufferAttribute(attributes, 1, 4));
  g.instanceCount = SMOKE_COUNT;
  const m = new T.ShaderMaterial({
    name: 'Smoke marker',
    vertexShader: `
      attribute vec4 puff;attribute float strength;
      varying vec2 q; varying float alpha;
      void main(){
        q=position.xy;
        vec4 p=modelViewMatrix*vec4(puff.xyz,1.);
        alpha=strength*smoothstep(2.,8.,-p.z);
        p.xy+=puff.w*q;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      varying vec2 q; varying float alpha;
      void main(){
        float r=dot(q,q);
        float a=clamp(1.-r,0.,1.);
        gl_FragColor=vec4(mix(vec3(.97,.6,.27),vec3(1.,.9,.66),a*a),alpha*a*a);
      }`,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  const mesh = new T.Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 120;
  return mesh;
}
function dissolve(mat, opacity) {
  // Screen-door fade maintains opaque depth for the many layers of cloth.
  mat.uniforms.followAmount = opacity;
  mat.fragmentShader =
    'uniform float followAmount;\n' +
    mat.fragmentShader.replace(
      /void\s+main\s*\(\s*\)\s*\{/,
      'void main(){ if(followAmount<.999 && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))>followAmount) discard;',
    );
}

export class LeadPilot {
  constructor(scene, data) {
    this.p = {};
    this.course = data.world.guide;
    const model = (this.model = new Aviator(1, true));
    model.light(data.info.sun, data.info.haze);
    this.opacity = { value: 1 };
    dissolve(model.pilot.material, this.opacity);
    dissolve(model.canopy.group.material, this.opacity);
    this.smoke = plume();
    this.points = smokeBank();
    scene.add(model.group, this.smoke);
  }
  draw(f, opt, t) {
    const { model, smoke } = this;
    const course = this.track || this.course;
    const lead = guideAt(course, f, opt.guide, this.p);
    model.group.visible = !!lead;
    smoke.visible = false;
    if (!lead) return;
    this.opacity.value = lead.opacity;
    model.update(lead, false, t, opt.motion);
    if (!smokePoints(course, lead, this.points)) return;
    const a = smoke.geometry.attributes.puff.data;
    for (let i = 0; i < SMOKE_COUNT; i++) {
      const s = this.points[i],
        k = i * 5;
      a.array[k] = s.x;
      a.array[k + 1] = s.y;
      a.array[k + 2] = s.z;
      a.array[k + 3] = s.size;
      a.array[k + 4] = s.alpha;
    }
    smoke.visible = true;
    a.needsUpdate = true;
  }
  dispose() {
    this.model.dispose();
    this.smoke.material.dispose();
    this.points = null;
  }
}
