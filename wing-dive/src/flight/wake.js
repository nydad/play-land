import * as T from 'three';
// Pilot foot shadow and wavelets are one depth-tested patch following
// the local tangent plane. Water spray is emitted in world coordinates.
export class Wake {
  constructor(scene) {
    const patch = new T.PlaneGeometry(8, 9);
    this.uniforms = { shade: { value: 0 }, wet: { value: 0 }, phase: { value: 0 }, size: { value: 1 } };
    const ink = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: this.uniforms,
      vertexShader:
        'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `
        varying vec2 p;
        uniform float shade,wet,phase,size;
        void main(){
          vec2 q=vec2(abs(p.x),p.y);
          vec2 a=q/size;
          float core=length((a-vec2(0.,-.08))*vec2(1.87,.92));
          float arm=length((a-vec2(.25,.14-a.x*.14))*vec2(1.2,2.06));
          float shadow=(1.-smoothstep(.16,1.42,min(core,arm)))*shade;
          float radius=.38-q.y*.087;
          float dx=abs(q.x-.85+q.y*.51+.033*sin(q.y*8.+phase*20.));
          float tick=.5+.5*sin(q.y*17.+phase*41.+sin(q.x*50.));
          float spray=smoothstep(-4.44,-2.,q.y)*(1.-smoothstep(-.32,.87,q.y))*wet;
          float jet=(1.-smoothstep(.12*radius,radius*(.77+tick*.6),dx))*spray;
          gl_FragColor=vec4(mix(vec3(.008,.042,.128),vec3(.76,.98,1.),min(1.,jet*2.6)),max(shadow*.57,jet*.91));
        }`,
    });
    ink.forceSinglePass = true;
    this.patch = new T.Mesh(patch, ink);
    this.patch.renderOrder = 1;
    this.pivot = new T.Group();
    this.pivot.add(this.patch);
    this.patch.rotation.x = -Math.PI / 2;
    scene.add(this.pivot);
    const pos = new Float32Array(124 * 3);
    for (let i = 0; i < pos.length; i++) pos[i] = ((i * 317 + 195) % 683) / 683;
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    this.droplets = new T.Points(
      geo,
      new T.ShaderMaterial({
        uniforms: this.uniforms,
        transparent: true,
        depthWrite: false,
        vertexShader: `
        uniform float phase,wet;
        varying float opacity;
        void main(){
          float t=fract(position.x+phase*(3.0+position.z*2.));
          float x=(.8+t*(1.64+position.y*3.4))*(position.z>.5?-1.:1.);
          float y=(.14+t*(2.4+4.*position.z)-t*t*3.96)*wet;
          vec4 view=modelViewMatrix*vec4(x,y,.60+t*5.26,1.);
          opacity=wet*(1.-t)*.76;
          gl_PointSize=clamp((9.+position.z*12.)/max(1.,-view.z),1.,9.);
          gl_Position=projectionMatrix*view;
        }`,
        fragmentShader: `
        varying float opacity;
        void main(){
          float r=length(gl_PointCoord-vec2(.5));
          gl_FragColor=vec4(.85,1.,1.,opacity*(1.-smoothstep(.1,.5,r)));
        }`,
      }),
    );
    this.droplets.frustumCulled = false;
    this.pivot.add(this.droplets);
  }
  update(f) {
    const q = f.shade;
    this.pivot.visible = !!(q && q.strength > 0.001);
    if (!this.pivot.visible) return;
    this.pivot.position.set(q.x, q.ground + q.lift, -q.s);
    this.pivot.rotation.set(q.pitch, -q.yaw, -q.bank, 'YXZ');
    this.uniforms.wet.value = q.water;
    this.uniforms.size.value = q.spread;
    this.uniforms.shade.value = q.strength;
    this.uniforms.phase.value = f.time;
    this.droplets.visible = q.water > 0.055;
  }
  dispose() {
    for (const obj of [this.patch, this.droplets]) {
      obj.geometry.dispose();
      obj.material.dispose();
    }
  }
}
