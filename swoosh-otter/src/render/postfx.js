// 후처리: 앰비언트 오클루전(n8ao, 푸른 그늘) + 블룸 + 톤매핑 + 색보정 + 비네트 + SMAA. (참치랜드 것을 줄여 가져왔다)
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
} from 'postprocessing';
import { N8AOPostPass } from 'n8ao';

// n8ao의 투명 물체 처리.
// true: 투명 물체만 골라 장면을 두 번 더 그려(그림자 맵까지 매 프레임) 그 자리의 AO를 지운다 → 바다·바닥·패드·길 위에 AO가 안 진다.
// false: 장면을 한 번만 그린다 → AO가 투명 바닥·장식 위와 물 너머 해저에도 진다.
// n8ao는 생성자에서 투명 재질을 보면 스스로 켜 두므로(autoDetectTransparency) 만든 직후에 덮어쓴다.
const AO_TRANSPARENCY_AWARE = false;

export class PostFX {
  // floatTargets: 32비트 부동소수 텍스처에 그릴 수 있나(EXT_color_buffer_float). 없으면 AO 반해상도를 쓰지 않는다
  // (반해상도 깊이 타깃이 R32F다). 16비트(RGBA16F) 타깃은 부르는 쪽이 이미 확인했다
  constructor(renderer, scene, camera, { mobile = false, floatTargets = true } = {}) {
    this.renderer = renderer;
    this.floatTargets = floatTargets;
    this.composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 0 });
    this.composer.addPass(new RenderPass(scene, camera));
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    this.ao = new N8AOPostPass(scene, camera, size.x, size.y);
    // 자동 감지를 끄고 값을 직접 정한다(바꾸면 n8ao가 투명용 타깃을 만들거나 치운다)
    this.ao.autoDetectTransparency = false;
    const c = this.ao.configuration;
    c.transparencyAware = AO_TRANSPARENCY_AWARE;
    c.aoRadius = 1.6;
    c.distanceFalloff = 1.2;
    c.intensity = 3.2;
    c.color = new THREE.Color('#2a3f7a');
    // 처음 값은 적어 둔다(시험 삼아 내린 단계를 restore()로 되돌릴 때 쓴다)
    this.baseHalfRes = mobile && floatTargets;
    this.baseQuality = mobile ? 'Medium' : 'High';
    c.halfRes = this.baseHalfRes;
    this.ao.setQualityMode(this.baseQuality);
    this.composer.addPass(this.ao);
    this.bloom = new BloomEffect({ intensity: 0.55, luminanceThreshold: 0.88, luminanceSmoothing: 0.15, mipmapBlur: true, radius: 0.6 });
    const tone = new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL });
    const bc = new BrightnessContrastEffect({ brightness: 0.0, contrast: 0.06 });
    this.sat = new HueSaturationEffect({ saturation: 0.12 });
    this.vignette = new VignetteEffect({ offset: 0.45, darkness: 0.25 });
    // 블룸을 빼고 다시 넣을 때 효과 차례를 지킨다
    this.fxList = [this.bloom, tone, bc, this.sat, this.vignette];
    this.fxPass = new EffectPass(camera, ...this.fxList);
    this.composer.addPass(this.fxPass);
    this.smaa = new EffectPass(camera, new SMAAEffect({ preset: mobile ? SMAAPreset.HIGH : SMAAPreset.ULTRA }));
    this.composer.addPass(this.smaa);
    this.level = 0;
  }

  setSize(w, h) {
    this.composer.setSize(w, h);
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
  // 한 계단씩(view.js). 3단계에서 내려오면 블룸을 처음 차례 그대로 다시 넣는다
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
