import * as THREE from 'three';
import { YEAR_TEXT, yearsKept } from '../data/forest-year.js';
import { rulesOf } from '../data/campaigns.js';

// 3.7.0 숲의 한 해: from the first 숲지기 festival (endless wave 145) a plank on the barn's mushroom roof, on the south slope the default camera sees,
// says how many years the forest has been kept: '숲지기 1년', from k265 '숲지기 2년'. It reads the wave being played (s.endless.current), so a load
// shows it as well. One plane and one small canvas, painted again only when the count changes, in Jua (its glyphs are in the HUD's subset:
// scripts/subset-font.py reads this file's words through data/forest-year.js). Nothing is made before k145 or off the endless forest.
//   w, h  the plank in m     y, z  its centre over the barn's centre: art/village.js mushroomRoof's dome (cap at y 4.19, radius 3.16, rise 2.12)
//   at latitude 0.42, 0.2 m out along its normal (under the eaves, y 3.4, the cap's rim hid it from the camera; 0.2 m clears the dome's curve
//   under the plank's ends, and 2 m reads at play zoom on a phone)     tilt  the dome's slope there (rad)     px  the canvas's width
export const SIGN = Object.freeze({ w: 2, h: 0.56, y: 5.17, z: 3.05, tilt: -0.59, px: 384 });
const FACE = '"Jua", "Malgun Gothic", sans-serif';

export class BarnSign {
  constructor(scene, makeCanvas = () => globalThis.document?.createElement('canvas')) {
    this.scene = scene;
    this.makeCanvas = makeCanvas;
    this.n = 0;
    this.mesh = null;
  }
  update(s) {
    // The trial's barn wears its stock.
    if (rulesOf(s).hoard) { this.stock(s); return; }
    const n = s.mode === 'endless' ? yearsKept(s.endless?.current) : 0;
    if (n === this.n) return;
    this.n = n;
    if (n && !this.mesh) this.make();
    if (!this.mesh) return;
    this.mesh.visible = n > 0;
    if (!n) return;
    this.mesh.position.set(s.barn.x, SIGN.y, s.barn.z + SIGN.z);
    const text = YEAR_TEXT.sign(n);
    this.paint(text);
    // A first paint before the face has loaded falls back to a system font: paint again once it has.
    globalThis.document?.fonts?.load?.('48px ' + FACE, text).then(() => { if (this.n === n) this.paint(text); }, () => {});
  }
  stock(s) {
    const n = Math.floor(s.money);
    if (n === this.n) return;
    this.n = n;
    if (!this.mesh) { this.make(); if (!this.mesh) return; this.mesh.visible = true; this.mesh.position.set(s.barn.x, SIGN.y, s.barn.z + SIGN.z); }
    this.paint(String(n));
  }
  make() {
    const canvas = this.makeCanvas();
    if (!canvas?.getContext) return;
    canvas.width = SIGN.px; canvas.height = Math.round(SIGN.px * SIGN.h / SIGN.w);
    this.canvas = canvas;
    this.texture = new THREE.CanvasTexture(canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(SIGN.w, SIGN.h), new THREE.MeshLambertMaterial({ map: this.texture, transparent: true }));
    this.mesh.rotation.x = SIGN.tilt;
    this.mesh.visible = false;
    this.scene.add(this.mesh);
  }
  // A rounded honey-wood plank with a dark rim and the words in cream with a brown outline.
  paint(text) {
    const pen = this.canvas.getContext('2d'), w = this.canvas.width, h = this.canvas.height, r = h * 0.28, edge = h * 0.07;
    if (!pen) return;
    pen.clearRect(0, 0, w, h);
    const plank = (inset, fill) => {
      pen.beginPath();
      pen.roundRect ? pen.roundRect(inset, inset, w - 2 * inset, h - 2 * inset, r - inset) : pen.rect(inset, inset, w - 2 * inset, h - 2 * inset);
      pen.fillStyle = fill; pen.fill();
    };
    plank(0, '#5b3a24');
    plank(edge, '#c98a4b');
    pen.fillStyle = 'rgba(255,236,190,0.35)';
    pen.fillRect(edge * 2, edge * 1.4, w - edge * 4, h * 0.12);
    pen.font = Math.round(h * 0.56) + 'px ' + FACE;
    pen.textAlign = 'center'; pen.textBaseline = 'middle';
    pen.lineJoin = 'round'; pen.lineWidth = h * 0.1; pen.strokeStyle = '#4a2c18';
    pen.strokeText(text, w / 2, h * 0.54);
    pen.fillStyle = '#fff4d6';
    pen.fillText(text, w / 2, h * 0.54);
    this.texture.needsUpdate = true;
  }
  dispose() {
    if (!this.mesh) return;
    this.scene.remove(this.mesh);
    this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.texture.dispose();
    this.mesh = null; this.n = 0;
  }
}
