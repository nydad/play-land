// 5.0.0 the look every lit surface shares ('가을 해질녘의 공성전', docs/V5.md §5). Imported by lighting.js before any material compiles, it adds a few terms in front of
// three's own opaque_fragment for the standard materials: no texture, no pass, no draw call, so the phone tier gets the same picture as a desktop.
//   underside   a face that looks down goes dim and violet, one that looks up keeps its light: a form reads as heavy
//   rim         the low sun catches the upper-left edge of a silhouette, so towers and animals stand off the ground;
//               it takes the sun's own colour, so a night cools and dims it with the rest
//   AG_SCENERY  the trees, bushes, fences and huts (scenery-fade.js patch): greyer and darker, one step behind what the player acts on
//   AG_GROUND   the ground keeps its own values (terrain.js)
import * as THREE from 'three';

export const SCENERY_TONE = Object.freeze({ keep: 0.80, r: 0.58, g: 0.56, b: 0.46 });

const MARK = '/* AG shading */';
const chunk = /* glsl */ `${MARK}
#if defined( STANDARD ) && ! defined( AG_GROUND )
{
  vec3 agN = normalize( normal ), agUp = normalize( ( viewMatrix * vec4( 0., 1., 0., 0. ) ).xyz );
  outgoingLight *= mix( vec3( .56, .53, .74 ), vec3( 1.05, 1.03, 1. ), smoothstep( -.6, .6, dot( agN, agUp ) ) );
  #ifdef AG_SCENERY
    float agY = dot( outgoingLight, vec3( .3, .59, .11 ) );
    outgoingLight = mix( vec3( agY ), outgoingLight, ${SCENERY_TONE.keep} ) * vec3( ${SCENERY_TONE.r}, ${SCENERY_TONE.g}, ${SCENERY_TONE.b} );
  #else
    float agF = 1. - clamp( dot( agN, normalize( vViewPosition ) ), 0., 1. );
    #if NUM_DIR_LIGHTS > 0
      outgoingLight += directionalLights[ 0 ].color * .27 * agF * agF * agF * smoothstep( -.1, .7, agN.y * .8 - agN.x * .55 );
    #endif
  #endif
}
#endif
`;
if (!THREE.ShaderChunk.opaque_fragment.includes(MARK)) THREE.ShaderChunk.opaque_fragment = chunk + THREE.ShaderChunk.opaque_fragment;

// Marks a material as scenery (a step back) or as ground (left alone). Call it before the material's first compile.
export function sceneryTone(material) {
  material.defines = { ...material.defines, AG_SCENERY: 1 };
  return material;
}
export function groundTone(material) {
  material.defines = { ...material.defines, AG_GROUND: 1 };
  return material;
}
