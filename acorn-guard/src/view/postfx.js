// 후처리: 앰비언트 오클루전(n8ao) + 잉크 외곽선 + 블룸 + 톤매핑 + 색보정 + 비네트 + SMAA.
// 프레임이 버거우면 단계적으로 끈다.
import * as THREE from 'three';
import {
  EffectComposer,
  RenderPass,
  EffectPass,
  BloomEffect,
  SMAAEffect,
  SMAAPreset,
  VignetteEffect,
  ToneMappingEffect,
  ToneMappingMode,
  BrightnessContrastEffect,
  HueSaturationEffect,
  Effect,
  EffectAttribute,
} from 'postprocessing';
import { N8AOPostPass } from 'n8ao';

// n8ao의 투명 물체 처리.
// true: 투명 물체만 골라 장면을 두 번 더 그려(그림자 맵까지 매 프레임) 그 자리의 AO를 지운다 → 바다·바닥·패드·길 위에 AO가 안 진다.
// false: 장면을 한 번만 그린다 → AO가 투명 바닥·장식 위와 물 너머 해저에도 진다.
// n8ao는 생성자에서 투명 재질을 보면 스스로 켜 두므로(autoDetectTransparency) 만든 직후에 덮어쓴다.
const AO_TRANSPARENCY_AWARE = false;

// 잉크 외곽선: 모든 물체 가장자리에 가는 짙은 선을 긋는다.
// 평면 위에서는 1/z(깊이의 역수)가 화면에서 직선으로 변하니, 그 2차 차분은 0이다.
// 깊이가 끊기는 실루엣과 면이 꺾이는 모서리에서만 값이 남아 선이 된다.
const INK_FRAG = /* glsl */ `
uniform float thickness;
uniform vec3 lineColor;
uniform float strength;
uniform vec4 heroFocus, bossFocus;
uniform vec2 inverseRadii;
float invZ(const in vec2 p) { return 1.0 / max(1e-4, -getViewZ(readDepth(p))); }
bool nearFocus(vec2 screen, vec4 focus) {
  vec2 delta = (screen - focus.xy) * inverseRadii;
  return dot(delta, delta) < focus.w * focus.w;
}
void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  if (depth >= 0.9999) { outputColor = inputColor; return; }
  vec2 o = texelSize * thickness;
  float z = -getViewZ(depth);
  float c = 1.0 / z;
  float hx = invZ(uv - vec2(o.x, 0.0)) + invZ(uv + vec2(o.x, 0.0)) - 2.0 * c;
  float hy = invZ(uv - vec2(0.0, o.y)) + invZ(uv + vec2(0.0, o.y)) - 2.0 * c;
  // A Bayer hole has a depth edge at every remaining pixel. Confirm ink edges
  // against samples in the same Bayer cell of adjacent tiles on the same axis.
  vec2 screen = uv * 2.0 - 1.0;
  if (nearFocus(screen, heroFocus) || nearFocus(screen, bossFocus)) {
    vec2 tile = texelSize * (4.0 * ceil(thickness * 0.25));
    float tx = invZ(uv - vec2(tile.x, 0.0)) + invZ(uv + vec2(tile.x, 0.0)) - 2.0 * c;
    float ty = invZ(uv - vec2(0.0, tile.y)) + invZ(uv + vec2(0.0, tile.y)) - 2.0 * c;
    hx = sign(hx) * min(abs(hx), max(0.0, sign(hx) * tx));
    hy = sign(hy) * min(abs(hy), max(0.0, sign(hy) * ty));
  }
  float farEdge = max(hx, 0.0) + max(hy, 0.0);   // 뒤쪽 면·오목한 모서리
  float nearEdge = max(-hx, 0.0) + max(-hy, 0.0); // 앞쪽 면·볼록한 모서리
  float k = z / o.y;
  float e = max(smoothstep(0.55, 1.5, farEdge * k), 0.7 * smoothstep(0.8, 2.2, nearEdge * k));
  e *= 1.0 - smoothstep(42.0, 70.0, z);
  outputColor = vec4(mix(inputColor.rgb, lineColor, e * strength), inputColor.a);
}
`;

class InkEffect extends Effect {
  constructor({ thickness = 1, color = '#2a1a14', strength = 0.8, sceneryUniforms }) {
    super('InkEffect', INK_FRAG, {
      attributes: EffectAttribute.DEPTH,
      uniforms: new Map([
        ['thickness', new THREE.Uniform(thickness)],
        ['lineColor', new THREE.Uniform(new THREE.Color(color))],
        ['strength', new THREE.Uniform(strength)],
        ...Object.entries(sceneryUniforms),
      ]),
    });
  }
}

export class PostFX {
  // The low-memory path keeps depth ink and SMAA using ordinary RGBA8 targets.
  constructor(renderer, scene, camera, { mobile = false, floatTargets = true, sceneryUniforms }) {
    this.renderer = renderer;
    this.floatTargets = floatTargets;
    this.composer = new EffectComposer(renderer, {
      frameBufferType: floatTargets ? THREE.HalfFloatType : THREE.UnsignedByteType,
      multisampling: 0,
    });
    this.composer.addPass(new RenderPass(scene, camera));
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    if (floatTargets) {
      this.ao = new N8AOPostPass(scene, camera, size.x, size.y);
      // 자동 감지를 끄고 값을 직접 정한다(바꾸면 n8ao가 투명용 타깃을 만들거나 치운다)
      this.ao.autoDetectTransparency = false;
      const c = this.ao.configuration;
      c.transparencyAware = AO_TRANSPARENCY_AWARE;
      c.aoRadius = 0.9;
      c.distanceFalloff = 0.9;
      c.intensity = 2.7;
      c.color = new THREE.Color('#3a2233');
      // 처음 값은 적어 둔다(시험 삼아 내린 단계를 restore()로 되돌릴 때 쓴다)
      this.baseHalfRes = mobile && floatTargets;
      this.baseQuality = mobile ? 'Medium' : 'High';
      c.halfRes = this.baseHalfRes;
      this.ao.setQualityMode(this.baseQuality);
      this.composer.addPass(this.ao);
      this.bloom = new BloomEffect({
        intensity: 0.21,
        luminanceThreshold: 0.92,
        luminanceSmoothing: 0.15,
        mipmapBlur: true,
        radius: 0.6,
      });
    }
    const tone = new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL });
    const bc = new BrightnessContrastEffect({ brightness: 0.005, contrast: 0.055 });
    const color = new HueSaturationEffect({ saturation: 0.075 });
    this.vignette = new VignetteEffect({ offset: 0.42, darkness: 0.2 });
    // 선 굵기는 화면 해상도에 맞춘다(세로 640px당 1px쯤)
    this.ink = new InkEffect({ thickness: Math.max(1, size.y / 640), strength: 0.69, sceneryUniforms });
    this.fxList = [this.ink, this.bloom, tone, bc, color, this.vignette].filter(Boolean);
    this.fxPass = new EffectPass(camera, ...this.fxList);
    this.composer.addPass(this.fxPass);
    this.smaa = new EffectPass(camera, new SMAAEffect({ preset: mobile ? SMAAPreset.HIGH : SMAAPreset.ULTRA }));
    this.composer.addPass(this.smaa);
    this.level = floatTargets ? 0 : 3;
  }

  setSize(w, h) {
    this.composer.setSize(w, h, false);
    const size = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    this.ink.uniforms.get('thickness').value = Math.max(1, size.y / 640);
  }

  // 블룸을 효과 목록에서 빼거나(on false) 처음 차례 그대로 다시 넣는다. 버퍼는 놓지 않는다(되돌릴 때 다시 짓지 않게)
  setBloom(on) {
    const fx = this.fxPass;
    if (on === fx.effects.includes(this.bloom)) return;
    if (on) {
      // 빠져 있는 동안은 composer가 크기를 알리지 않는다(효과 목록 밖): 지금 버퍼 크기로 맞춘다(composer.setSize와 같은 값)
      const s = this.renderer.getDrawingBufferSize(new THREE.Vector2());
      this.bloom.setSize(s.x, s.y);
    }
    fx.setEffects(this.fxList.filter((e) => on || e !== this.bloom));
    fx.recompile();
  }

  render(dt) {
    this.composer.render(dt);
  }

  dispose() {
    if (this.bloom && !this.fxPass.effects.includes(this.bloom)) this.bloom.dispose();
    // N8AO's Pass disposal sees render targets, but its fullscreen materials
    // live one level deeper. Leave the library's shared triangle geometry alone.
    if (this.ao)
      for (const k of [
        'copyQuad',
        'accumulationQuad',
        'depthDownsampleQuad',
        'depthCopyPass',
        'effectShaderQuad',
        'effectCompositerQuad',
      ]) {
        this.ao[k]?.material?.dispose();
      }
    this.composer.dispose();
  }

  // 0: 전부, 1: AO 반해상도(R32F를 못 그리는 기기는 표본만 줄인다), 2: AO 끔, 3: 블룸까지 끔
  degrade() {
    this.level++;
    if (this.level === 1) {
      if (this.floatTargets) this.ao.configuration.halfRes = true;
      this.ao.setQualityMode('Performance');
    } else if (this.level === 2) {
      this.ao.enabled = false;
    } else if (this.level === 3) {
      // 세기만 0으로 두면 휘도 추출과 밉 블러가 매 프레임 그대로 돈다: 효과 목록에서 빼고 셰이더를 다시 짠다.
      // SCREEN 합성이라 효과 목록에 둔 채 세기를 0으로 한 그림과 같다. 버퍼는 남겨 되돌릴 수 있다(restore).
      this.setBloom(false);
    }
    return this.level;
  }

  // 내렸던 단계를 level까지 되돌린다: 화면이 30Hz에 묶인 기기에서 시험 삼아 내려 본 것을 원래대로, 또는 넉넉한 창이 오래 이어졌을 때
  // 한 계단씩(game.js watchPerf). 3단계에서 내려오면 블룸을 처음 차례 그대로 다시 넣는다
  restore(level) {
    level = Math.max(0, level);
    if (level >= this.level) return this.level;
    if (this.level >= 3 && level < 3) this.setBloom(true);
    if (level < 2) this.ao.enabled = true;
    if (level < 1) {
      this.ao.configuration.halfRes = this.baseHalfRes;
      this.ao.setQualityMode(this.baseQuality);
    }
    this.level = level;
    return this.level;
  }
}
