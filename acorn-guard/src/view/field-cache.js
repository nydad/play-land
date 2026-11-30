import * as THREE from 'three';

// In the settled overview the ground and tree line occupy the same pixels
// between frames. Keep their depth so a passing animal still goes behind a tree.
export class FieldCache {
  constructor(scene, hdr) {
    this.target=new THREE.WebGLRenderTarget(1,1,{
      type:hdr ? THREE.HalfFloatType : THREE.UnsignedByteType,
      depthTexture:new THREE.DepthTexture(1,1,THREE.UnsignedIntType),
    });
    this.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
      uniforms:{field:{value:this.target.texture},depth:{value:this.target.depthTexture}},
      vertexShader:`varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader:`uniform sampler2D field,depth;varying vec2 v;
        void main(){gl_FragDepth=texture2D(depth,v).r;gl_FragColor=texture2D(field,v);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      depthFunc:THREE.AlwaysDepth,
    }));
    this.quad.visible=false;
    this.quad.frustumCulled=false;
    this.quad.renderOrder=-100;
    scene.add(this.quad);
    this.view=new THREE.Matrix4();
    this.size=new THREE.Vector2();
    this.hidden=[];
    this.age=Infinity;
  }
  isolate(scene, backdrop) {
    for (const o of scene.children) {
      if (!o.visible || o.isLight || !!o.userData.backdrop===backdrop) continue;
      o.visible=false;
      this.hidden.push(o);
    }
  }
  restore() {
    for (const o of this.hidden) o.visible=true;
    this.hidden.length=0;
  }
  render(renderer,scene,camera,dt) {
    const size=renderer.getDrawingBufferSize(this.size);
    this.age+=dt;
    if (this.target.width!==size.x || this.target.height!==size.y) {
      this.target.setSize(size.x,size.y);
      this.age=Infinity;
    }
    // During camera travel, use a direct draw. Capture only once the view settles.
    const a=this.view.elements,b=camera.matrixWorld.elements;
    // Allow less than half a drawing-buffer pixel of drift in the distant
    // overview. Compare to the saved pose so successive small steps accumulate.
    const worldPixel=2*camera.position.y / (size.y*camera.projectionMatrix.elements[5]);
    const moved=Math.abs(a[12]-b[12])+Math.abs(a[13]-b[13])+Math.abs(a[14]-b[14])>worldPixel*.35;
    const rotated=Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2])+
      Math.abs(a[8]-b[8])+Math.abs(a[9]-b[9])+Math.abs(a[10]-b[10])>.5/size.y;
    if (moved || rotated || this.fov!==camera.projectionMatrix.elements[0]) {
      this.view.copy(camera.matrixWorld);
      this.fov=camera.projectionMatrix.elements[0];
      this.age=Infinity;
      renderer.render(scene,camera);
      return;
    }
    if (this.age>=.5) {
      this.isolate(scene,true);
      renderer.setRenderTarget(this.target);
      renderer.render(scene,camera);
      renderer.setRenderTarget(null);
      this.restore();
      this.age=0;
    }
    this.isolate(scene,false);
    this.quad.visible=true;
    renderer.render(scene,camera);
    this.quad.visible=false;
    this.restore();
  }
  dispose() {
    this.target.dispose();
    this.quad.geometry.dispose();
    this.quad.material.dispose();
    this.quad.removeFromParent();
  }
}
