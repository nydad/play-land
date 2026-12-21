// A small WebGL2 sprite batcher: one atlas, one draw call, eight lights. World units; y grows down.
const VS = `#version 300 es
layout(location=0) in vec2 q; layout(location=1) in vec4 a; layout(location=2) in vec4 b; layout(location=3) in vec4 c; layout(location=4) in vec2 d;
uniform vec4 cam; uniform vec4 L[8]; uniform vec3 amb; uniform vec3 fire; out vec2 uv; out vec4 col; out float add;
void main(){ float s=sin(d.x),k=cos(d.x); vec2 p=q*a.zw; p=vec2(p.x*k-p.y*s,p.x*s+p.y*k)+a.xy; gl_Position=vec4((p-cam.xy)*cam.zw,0.,1.); uv=mix(b.xy,b.zw,q+.5); col=c; add=d.y==1.?1.:0.;
 if(d.y==0.){ vec3 l=amb; for(int i=0;i<8;i++){ float r=distance(a.xy,L[i].xy)/L[i].z; l+=fire*L[i].w*max(0.,1.-r)*max(0.,1.-r); } col.rgb*=l; } }`;
const FS = `#version 300 es
precision mediump float; in vec2 uv; in vec4 col; in float add; uniform sampler2D T; out vec4 o;
void main(){ vec4 t=texture(T,uv); o=vec4(t.rgb*col.rgb*col.a,t.a*col.a*(1.-add)); }`;
const GVS = `#version 300 es
layout(location=0) in vec2 q; uniform vec4 cam; uniform vec4 box; out vec2 uv; out vec2 w; void main(){ w=box.xy+(q+.5)*box.zw; uv=q+.5; gl_Position=vec4((w-cam.xy)*cam.zw,0.,1.); }`;
const GFS = `#version 300 es
precision highp float; in vec2 uv; in vec2 w; uniform sampler2D T; uniform vec4 L[8]; uniform vec3 amb; uniform vec3 fire; uniform float time; out vec4 o;
void main(){ vec3 g=texture(T,uv).rgb; vec3 l=amb; for(int i=0;i<8;i++){ float r=max(0.,1.-distance(w,L[i].xy)/L[i].z); l+=fire*L[i].w*r*r; }
 g*=l; float m=smoothstep(1.6,-2.4,w.y); m*=.72+.28*sin(w.x*1.1+time*.25+sin(w.x*.53-time*.17)*2.); g=mix(g,vec3(.115,.135,.16),m*.86); float e=smoothstep(0.,.13,uv.x)*smoothstep(1.,.87,uv.x); o=vec4(g*e+vec3(.045,.052,.063)*(1.-e),1.); }`;

export function createGL(canvas, max = 5200) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); if (!gl) return null;
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
  const S = prog(VS, FS), G = prog(GVS, GFS), quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-.5, -.5, .5, -.5, -.5, .5, .5, .5]), gl.STATIC_DRAW);
  const gvao = gl.createVertexArray(); gl.bindVertexArray(gvao); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const F = 14, data = new Float32Array(max * F), buf = gl.createBuffer(), vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW); [[1, 4, 0], [2, 4, 16], [3, 4, 32], [4, 2, 48]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, F * 4, o); gl.vertexAttribDivisor(l, 1); });
  const texture = (src, mip) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mip) gl.generateMipmap(gl.TEXTURE_2D); return t; };
  let atlas = null, ground = null, n = 0; const lights = new Float32Array(32), cam = new Float32Array(4); const amb = [0.62, 0.66, 0.74], fire = [1.9, 1.05, 0.5];
  return {
    gl, amb, setAtlas(c) { if (atlas) gl.deleteTexture(atlas); atlas = texture(c, true); }, setGround(c) { if (ground) gl.deleteTexture(ground); ground = texture(c, false); },
    begin(cx, cy, sx, sy, list) { cam.set([cx, cy, sx, sy]); lights.fill(0); for (let i = 0; i < 8; i++) lights[i * 4 + 2] = 1; list.slice(0, 8).forEach((l, i) => lights.set([l.x, l.y, l.r, l.p], i * 4)); n = 0; },
    // u: [u0, v0, u1, v1]; mode 0 lit, 1 glowing (adds), 2 flat
    put(u, x, y, w, h, rot = 0, r = 1, g = 1, b = 1, a = 1, mode = 0) { if (n >= max) return; const o = n++ * F; data[o] = x; data[o + 1] = y; data[o + 2] = w; data[o + 3] = h; data[o + 4] = u[0]; data[o + 5] = u[1]; data[o + 6] = u[2]; data[o + 7] = u[3]; data[o + 8] = r; data[o + 9] = g; data[o + 10] = b; data[o + 11] = a; data[o + 12] = rot; data[o + 13] = mode; },
    end(box, time) {
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0.045, 0.052, 0.063, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.activeTexture(gl.TEXTURE0);
      const common = P => { gl.useProgram(P.p); gl.uniform4fv(P.u.cam, cam); gl.uniform4fv(P.u.L, lights); gl.uniform3fv(P.u.amb, amb); gl.uniform3fv(P.u.fire, fire); };
      gl.disable(gl.BLEND); common(G); gl.uniform4fv(G.u.box, box); gl.uniform1f(G.u.time, time); gl.bindTexture(gl.TEXTURE_2D, ground); gl.bindVertexArray(gvao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); common(S); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.subarray(0, n * F)); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    },
    count: () => n,
  };
}
