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
