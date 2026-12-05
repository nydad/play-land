import * as THREE from 'three';

export const sways = key => /^prop\/(maple\w*|pine|bush|flowers|(?:bigM|m)ushroom)\//.test(key);

// Both batching paths have already transformed the vertex into the scene
// mesh's local space here. Root vertices stay fixed while the tips bend east.
export function windMaterial(material, clock, grass = false) {
  const previous = material.onBeforeCompile;
  const key = material.customProgramCacheKey() + (grass ? '/grass' : '/canopy');
  material.customProgramCacheKey = () => key;
  const project = THREE.ShaderChunk.project_vertex.replace('mvPosition = modelViewMatrix', `
    float phase = dot(mvPosition.xz,vec2(.51,.32));
    float gust = sin(windClock*2.8-phase) + .38*sin(windClock*4.3+phase*1.7);
    float bend = ${grass ? 'min(.48, max(0., position.y)*.83)' : 'min(.42, max(0.,mvPosition.y)*.105)'};
    mvPosition.x += bend*gust;
    mvPosition.z += bend*(.33*gust+.24*sin(phase+windClock*2.));
    mvPosition = modelViewMatrix`);
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material, shader, renderer);
    shader.uniforms.windClock = clock;
    shader.vertexShader = 'uniform float windClock;\n' +
      shader.vertexShader.replace('#include <project_vertex>', project);
  };
  return material;
}

// 3.3.0 flags that wave: the cloth material (art/geo.js MAT.cloth, `userData.cloth`) moves each vertex by its own `aFlutter` (metres, 0 at the pole)
// in a travelling wave. The phase comes from the vertex's place in the scene (so a row of flags does not beat in step) and the swing goes sideways
// both ways and droops a little at its crest, which reads as cloth from any side. Colours and geometry are untouched, so the cost is one more
// sine pair in the vertex shader of the cloth's one draw call. `clock` is the same uniform the trees' wind uses (scenery.wind).
export function clothMaterial(material, clock) {
  const previous = material.onBeforeCompile;
  const key = material.customProgramCacheKey() + '/cloth';
  material.customProgramCacheKey = () => key;
  const project = THREE.ShaderChunk.project_vertex.replace('mvPosition = modelViewMatrix', `
    float clothPhase = dot(mvPosition.xz,vec2(1.7,1.3)) + aFlutter*7.;
    float clothWave = sin(windClock*4.6-clothPhase) + .5*sin(windClock*8.3-clothPhase*1.9);
    mvPosition.x += aFlutter*clothWave;
    mvPosition.z += aFlutter*.8*sin(windClock*5.1-clothPhase*1.3+1.2);
    mvPosition.y -= aFlutter*.2*clothWave*clothWave;
    mvPosition = modelViewMatrix`);
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material, shader, renderer);
    shader.uniforms.windClock = clock ?? { value: 0 };
    shader.vertexShader = 'uniform float windClock;\nattribute float aFlutter;\n' +
      shader.vertexShader.replace('#include <project_vertex>', project);
  };
  return material;
}
