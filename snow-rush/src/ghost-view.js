import * as T from 'three';
import { RiderModel } from './rider.js';
import { sheet } from './gfx.js';
import { paintPB } from './ghost.js';

// Same moving rig as a rival. One unlit, translucent material with a bright
// Fresnel edge makes it legible on snow and keeps the track visible through it.
export class GhostView {
  constructor(scene) {
    this.model = new RiderModel(scene, 1, null, true);
    this.model.id = 0;
    const light = (this.light = { value: 1 });
    const scan = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { light },
      vertexShader: `varying float facing;varying float scanY;
       void main(){
         vec4 mv=modelViewMatrix*vec4(position,1.);
         facing=dot(normalize(normalMatrix*normal),normalize(-mv.xyz));
         scanY=mv.y;
         gl_Position=projectionMatrix*mv;
       }`,
      fragmentShader: `varying float facing;varying float scanY;uniform float light;
       void main(){
         float edge=pow(1.-abs(facing),2.);
         float line=smoothstep(.62,1.,sin(scanY*38.));
         vec3 c=mix(vec3(.0,.35,.78),vec3(.31,1.,1.),edge);
         gl_FragColor=vec4(c+line*.12,light*(.36+.54*edge+.07*line));
       }`,
    });
    this.model.root.traverse((part) => {
      if (part.isMesh) {
        part.material = scan;
        part.renderOrder = 5;
      }
    });
    this.badge = new T.Sprite(
      new T.SpriteMaterial({ map: sheet(128, 56, paintPB), transparent: true, depthWrite: false })
    );
    this.badge.renderOrder = 6;
    scene.add(this.badge);
    this.hide();
  }
  hide() {
    this.model.root.visible = this.badge.visible = false;
  }
  update(c, p, t, me) {
    if (!p || p.alpha < 0.05) {
      this.hide();
      return;
    }
    this.model.update(c, p, t, me);
    this.light.value = p.alpha;
    this.badge.visible = true;
    this.badge.position.copy(this.model.root.position);
    this.badge.position.y += 2.43;
    const size = 0.89 + Math.max(0, p.s - me.s) * 0.019;
    this.badge.scale.set(size, (size * 7) / 16, 1);
    this.badge.material.opacity = p.alpha;
  }
}
