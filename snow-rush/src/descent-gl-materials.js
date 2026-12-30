import * as T from 'three';
import { rng, lerp } from './course.js';
import { sheet, rgb } from './gfx.js';
import { createHouseMaterials } from './village-houses.js';
import { samplePanorama } from './village-panorama.js';

// Match the distance fade to the direction of the panorama. A flat cut
// or a single fog colour is conspicuous on a long downhill sight line.
function atmosphere(mat, sky, sight) {
  const { image, horizon } = sky.material.uniforms;
  mat.uniforms.photo = image;
  mat.uniforms.horizon = horizon;
  mat.uniforms.sight = sight;
  mat.vertexShader =
    'varying vec3 weatherRay;\n' +
    mat.vertexShader.replace('#include <fog_vertex>', 'weatherRay = position-cameraPosition;\n#include <fog_vertex>');
  mat.fragmentShader =
    `
    varying vec3 weatherRay;
    uniform sampler2D photo;
    uniform float horizon;
    uniform vec4 sight;
    ${samplePanorama}
  ` +
    mat.fragmentShader.replace(
      '#include <fog_fragment>',
      `
    // Lift the cutaway above the local grade to spare the snow directly
    // under the bowl. A rear wall crossing the lens dissolves completely.
    float airDistance=-weatherRay.z;
    float behind=weatherRay.z-sight.z*sight.w;
    if(behind>.012 && weatherRay.y>sight.y*sight.w-.53+.36*behind) {
      float along=dot(weatherRay,sight.xyz);
      if(along<sight.w-.15) {
        vec3 across=weatherRay-sight.xyz*along;
        float radius=max(.47,along/sight.w);
        float edge=dot(across,across)/(radius*radius);
        float nearCamera=1.-smoothstep(3.25,7.4,along);
        float mask=1.-smoothstep(1.18,4.32,edge);
        float speckle=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
        if(speckle<max(mask*.987,nearCamera))discard;
      }
    }
    float haze=smoothstep(fogNear,fogFar,airDistance);
    if(haze>.001) {
      vec2 farUv=skyUv(normalize(weatherRay),horizon);
      vec3 air=texture2D(photo,clamp(farUv,vec2(.004),vec2(.996)),2.6).rgb;
      float blur=1.-smoothstep(.44,1.,haze);
      gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(air,fogColor,.75*blur),haze);
    }
  `,
    );
  return mat;
}

// Contact shade, eave shadows and light spill are painted once. X is
// measured from the moving street centre to reserve the most detail for
// the alleys. Neither a dynamic shadow map nor point lights are needed.
function contactMap(v, blocks, lean) {
  const start = -78,
    length = v.length + 220,
    span = 148;
  const map = sheet(
    lean ? 192 : 384,
    lean ? 2048 : 4096,
    (g, w, h) => {
      g.scale(w / span, h / length);
      g.translate(span * 0.5, -start);
      g.fillStyle = '#ff0000';
      g.fillRect(-span / 2, start, span, length);
      const night = [0, 1, 3, 5].includes(v.theme);
      const contact = (a, b, left, right, reach, side) => {
        function edge(gap, dx = 0, dz = 0) {
          g.beginPath();
          const n = 4;
          for (let i = 0; i <= n; i++) {
            const s = lerp(a, b, i / n);
            g.lineTo(left(s) - gap + dx, s + ((2 * i) / n - 1) * gap + dz);
          }
          for (let i = n; i >= 0; i--) {
            const s = lerp(a, b, i / n);
            g.lineTo(right(s) + gap + dx, s + ((2 * i) / n - 1) * gap + dz);
          }
          g.closePath();
        }
        g.fillStyle = 'rgba(63,0,0,.48)';
        edge(0.14, reach * 0.68, reach * 0.48);
        g.fill();
        for (let i = 5; i > 0; i--) {
          g.fillStyle = 'rgba(36,0,0,.14)';
          edge(i * 0.41);
          g.fill();
        }
        edge(0);
        g.fillStyle = '#560000';
        g.fill();
        if (!night || side === 0) return;
        g.globalCompositeOperation = 'lighter';
        for (let s = a + 1; s < b; s += 3.3) {
          const x = side < 0 ? right(s) : left(s);
          const gradient = g.createRadialGradient(x, s, 0, x, s, 3.9);
          gradient.addColorStop(0, '#00a000');
          gradient.addColorStop(1, '#00000000');
          g.fillStyle = gradient;
          g.fillRect(x - 4, s - 4, 8, 8);
        }
        g.globalCompositeOperation = 'source-over';
      };
      for (const q of blocks)
        if (q.row === 0)
          contact(
            q.a,
            q.b,
            (s) => q.x - q.w / 2 - v.center(s),
            (s) => q.x + q.w / 2 - v.center(s),
            Math.min(10, q.eave - q.base),
            q.side,
          );
      for (const q of v.houses)
        contact(
          q.a,
          q.b,
          (s) => v.deckX(q, s) - q.w / 2 - v.center(s),
          (s) => v.deckX(q, s) + q.w / 2 - v.center(s),
          q.base,
          0,
        );
      const r = rng(37 + v.theme);
      g.globalCompositeOperation = 'lighter';
      for (let s = start; s < length; s += 8 + r() * 14) {
        const x = (r() - 0.5) * 45;
        g.strokeStyle = 'rgba(0,0,255,.29)';
        g.lineWidth = 0.85;
        g.beginPath();
        g.moveTo(x, s);
        g.quadraticCurveTo(x + r() * 6 - 3, s + 20, x + r() * 14 - 7, s + 39);
        g.stroke();
      }
    },
    false,
  );
  map.flipY = false;
  return { map, start, length, span };
}

const surfVertex = `
  varying vec2 point;
  varying vec3 dye;
  varying vec4 shape;
  attribute vec4 limits;
  #include <fog_pars_vertex>
  void main(){
    vec4 mvPosition=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*mvPosition;
    point=uv;
    dye=color;
    shape=limits;
    #include <fog_vertex>
  }
`;
const frag = `
  uniform sampler2D flakes;
  uniform vec3 powder, blue;
  varying vec2 point;
  varying vec3 dye;
  varying vec4 shape;
  #include <fog_pars_fragment>
  float stripe(float x,float r,float fw){
    return 1.-smoothstep(r-fw,r+fw,abs(x));
  }
  float gridLine(float x,float r,float scale){
    float fw=max(fwidth(x)*.61,.001);
    return stripe((fract(x+.5)-.5),r,fw)*(1.-smoothstep(.34,.75,fw))*scale;
  }
`;
const streetShader =
  frag +
  `
  uniform sampler2D contact,photoSky;
  uniform vec3 footprint;
  uniform float clock;
  void main(){
    vec2 p=point;
    vec2 uv=vec2(.5+p.x/footprint.x,(p.y-footprint.y)/footprint.z);
    vec3 shade=texture2D(contact,uv).rgb;
    vec4 fr=texture2D(flakes,p*.378);
    vec4 bank=texture2D(flakes,p*.079);
    float breeze=(fr.r-.5)*.29+(bank.r-.5)*.5;
    float close=1.-smoothstep(14.,68.,vFogDepth);
    float shine=fr.b*.27;
    float edge=abs(p.x)-shape.x;
    vec2 tile=p*vec2(2.5,3.);
    tile.x+=.5*mod(floor(tile.y),2.);
    float seams=gridLine(tile.x,.025,1.)+gridLine(tile.y,.032,1.);
    float bare=1.-smoothstep(-.33,.06,breeze+.1+.19*shade.b-.14*step(.4,edge));
    float depth=clamp(.62+breeze+.16*shape.y+shade.b,0.,1.);
    vec3 col=mix(blue,powder,depth);
    col=mix(col,dye*(.91-.18*seams),bare*.86);
    col+=.087*(fr.a-.5)+close*(shine+(fr.g-.54)*.081);
    // Patchy snow over the stone gutter, paving course and short
    // crossings. The curb follows the bank through each turn.
    float verge=edge+2.13;
    float gutter=1.-smoothstep(.18,.26,abs(verge+.32));
    float brick=smoothstep(-.21,.12,verge);
    vec3 paved=dye*vec3(1.,.95,.98)*(.94-.23*seams-.35*gutter);
    col=mix(col,paved,(.37+brick*.21+gutter*.31)*smoothstep(-.61,.17,.12-breeze)*smoothstep(-.61,.09,verge+.39));
    float curb=stripe(verge-.01,.092,.037)+stripe(verge-1.84,.13,.063);
    float cross=abs(mod(p.y+19.,72.)-36.);
    float marking=stripe(fract(p.x*.755)-.5,.221,.049)*stripe(cross,1.74,.09);
    col+=.116*curb+.153*marking*max(0.,1.-brick);
    col*=mix(vec3(.52,.54,.67),vec3(1.),shade.r);
    col+=vec3(.43,.23,.075)*shade.g;
    #ifdef WATER
      float shore=smoothstep(.03,.13,shape.z);
      if(shore>.0) {
        vec2 current=vec2(.26*p.x+.06*p.y,.17*p.y)+vec2(.09,.15)*clock;
        float ripple=texture2D(flakes,current*.22).r-.5;
        vec3 sky=texture2D(photoSky,vec2(.48+.011*sin(p.y*.1),.8+.1*ripple),2.).rgb;
        vec3 sea=mix(vec3(.04,.45,.57),sky,.34+.2*ripple+.26*fr.r);
        sea+=.36*smoothstep(.53,.93,bank.r+.21*ripple)*fr.r;
        sea+=.38*(1.-smoothstep(.04,.19,shape.z+.051*ripple));
        col=mix(col,sea,shore);
      }
    #endif
    gl_FragColor=vec4(col,1.);
    #include <fog_fragment>
  }`;

// (Signed transverse metres, longitudinal metres) keep the hardware,
// rivets, planks and fabric the same physical size across every span.
const panelShader =
  frag +
  `
  void main(){
    float type=shape.x;
    vec2 halfSpan=shape.yz;
    vec2 p=point;
    vec2 uv=p/halfSpan;
    vec2 edges=halfSpan-abs(p);
    float edge=min(edges.x,edges.y);
    float nearFactor=1.-smoothstep(17.,66.,vFogDepth);
    vec4 grain=texture2D(flakes,p*.394);
    vec4 broad=texture2D(flakes,p*.081);
    float frost=(grain.r-.5)*.35+(broad.r-.5)*.67+(grain.g-.5)*.096;
    float side=smoothstep(.0,.32,abs(uv.x));
    float glint=nearFactor*grain.b*.44;
    vec3 snow=mix(blue,powder,.58+frost*.64-.153*uv.x);
    vec3 surface=dye;
    float deposit=.33;
    vec2 tiles=vec2(p.x*1.14,p.y*.92);
    if(type<1.5){
      // Canvas stripes fade toward narrow welded hems at the selvedge.
      float panels=floor(halfSpan.x*.92+.5);
      float u=uv.x*panels*3.14159;
      float wave=cos(u);
      float strength=1.-smoothstep(1.2,3.4,fwidth(u));
      float seam=.5+.5*wave*strength;
      surface=mix(dye,vec3(1.,.95,.79),smoothstep(.36,.64,seam));
      surface*=.875+.123*seam+.033*sin(u*2.);
      if(type>.5) {
        float panel=gridLine(p.x*.45,.015,1.)+gridLine(p.y*.29,.006,1.);
        surface=mix(dye,vec3(.84,1.,.99),smoothstep(.67,.69,abs(uv.x-uv.y*.18)));
        surface+=.12*panel;
      }
      surface=mix(surface,vec3(1.,.86,.44),stripe(edge-.38,.047,.031));
      deposit=.126+side*.092;
    } else if(type<2.5) {
      // A glazed station canopy. Blue panes pick up broad, oblique
      // reflections as the camera crosses the changing slope.
      vec2 pane=uv*floor(halfSpan/vec2(1.5,2.1)+.5);
      float reflection=dot(normalize(weatherRay),normalize(vec3(.64*uv.x,1.,-.24)));
      float glare=sin((p.y+p.x*.67)*.69+reflection*8.);
      vec3 glass=mix(dye*.77,powder,.29+.23*glare+.07*grain.a);
      glass+=.091*max(0.,cos(glare*3.4));
      float rib=gridLine(pane.x,.028,1.)+gridLine(pane.y,.032,1.);
      float highlight=gridLine(pane.x+.033,.011,1.)+gridLine(pane.y+.04,.015,1.);
      surface=mix(glass,vec3(.10,.24,.33),min(1.,rib));
      surface+=.42*highlight;
      deposit=.062+side*.14+.11*rib;
    } else if(type<3.5) {
      float cars=shape.w;
      float lane=uv.y*.5*cars+.5*cars;
      float joint=gridLine(lane,.008,1.);
      surface=mix(dye,vec3(.28,.38,.52),1.-smoothstep(.1,.37,abs(uv.x)));
      surface*=.82+.12*cos(uv.x*1.35);
      float band=1.-smoothstep(.72,.81,abs(uv.x));
      float guide=gridLine(uv.x*9.,.043,.29);
      surface=mix(vec3(.94,.14,.1),surface,band);
      surface-=.08*gridLine(p.y*.52,.035,1.)+.11*guide;
      surface=mix(surface,vec3(.12,.14,.19),joint);
      deposit=.35-.27*joint-.24*(1.-band);
      float vents=step(.28,abs(uv.x))*step(abs(uv.x),.42)*step(.37,fract(lane))*step(fract(lane),.64);
      surface-=vents*(.11+.26*gridLine(p.y*4.5,.24,1.));
      deposit-=vents*.25;
    } else if(type<4.5) {
      // Boards laid over a trussed footbridge.
      vec2 wood=vec2(p.x*.039,p.y*.49);
      float beam=gridLine(uv.x*3.,.011,1.);
      float joint=gridLine(p.y*2.3,.04,1.);
      float fiber=texture2D(flakes,wood).r-.5;
      surface*=.95+.37*fiber+.078*cos(floor(p.y*2.3)*1.96);
      surface-=.17*beam+.34*joint;
      deposit=.29+side*.12-.14*joint;
    } else if(type<5.5) {
      // Lift ramp. The painted arrows are part of its timber deck.
      float board=gridLine(p.y*1.51,.023,1.);
      float dark=smoothstep(.74,.75,abs(uv.x));
      surface=mix(vec3(.99,.8,.55),dye,dark)-.13*board;
      float crest=(uv.y+1.)*1.55+abs(uv.x)*.74;
      float arrow=stripe(fract(crest)-.5,.126,.024)*step(abs(uv.x),.64);
      surface=mix(surface,vec3(1.,.46,.043),arrow);
      deposit=.37-.26*dark-.48*arrow;
    } else {
      vec2 stone=tiles;
      stone.x+=mod(floor(stone.y),2.)*.5;
      float crack=gridLine(stone.x,.017,1.)+gridLine(stone.y,.017,1.);
      surface*=.87+.19*grain.r-.21*crack;
      surface=mix(surface,surface*.57,stripe(abs(uv.x)-.83,.033,.01));
      deposit=.36+.14*abs(uv.x)-.064*crack;
    }
    float cover=smoothstep(.20,.68,deposit+frost+.57*(1.-smoothstep(.02,.32,edge)));
    vec3 col=mix(surface,snow,cover);
    col+=.12*frost+cover*glint;
    float lamp=step(.5,shape.w)*stripe(edges.x-.14,.041,.017);
    col+=lamp*vec3(.08,.15,.21);
    gl_FragColor=vec4(col,1.);
    #include <fog_fragment>
  }`;

export function paintTown(v, houses, sky, lean) {
  const base = createHouseMaterials(v.theme, lean);
  const sight = (base.sight = { value: new T.Vector4() });
  atmosphere(base.wall, sky, sight);
  atmosphere(base.roof, sky, sight);
  const shade = contactMap(v, houses, lean);
  const { flakes, powder, blue } = base.roof.uniforms;
  const water = v.theme === 2 || v.theme === 6;
  const surface = (fragmentShader, uniforms = {}, defines = {}) =>
    atmosphere(
      new T.ShaderMaterial({
        fog: true,
        side: T.DoubleSide,
        vertexColors: true,
        uniforms: {
          ...T.UniformsUtils.clone(T.UniformsLib.fog),
          flakes,
          powder,
          blue,
          clock: base.seconds,
          ...uniforms,
        },
        defines,
        vertexShader: surfVertex,
        fragmentShader,
      }),
      sky,
      sight,
    );
  base.ground = surface(
    streetShader,
    {
      contact: { value: shade.map },
      footprint: { value: new T.Vector3(shade.span, shade.start, shade.length) },
      photoSky: sky.material.uniforms.image,
    },
    water ? { WATER: 1 } : {},
  );
  base.panel = surface(panelShader);
  return base;
}

export function lightCity(scene, theme) {
  const fog = [0x939fda, 0xe7b8c6, 0x8ebce3, 0xbc8ac1, 0xa8c8f3, 0xcb91b8, 0x8acedf, 0xb6d0f2][theme];
  scene.fog = new T.Fog(fog, 47, 225);
  scene.fog.color.copy(rgb(fog));
  const sun = new T.DirectionalLight(
    [0xffdbc7, 0xffe2be, 0xfff9e6, 0xffcfd8, 0xfff1d9, 0xffd7c9, 0xfff4d7, 0xffe2c8][theme],
    2.45,
  );
  sun.position.set(-19, 17, 8);
  const rim = new T.DirectionalLight(
    [0x9dcaff, 0xfab3da, 0x95e5ff, 0xffa4fa, 0x92dcff, 0xfa90b9, 0xb6f8ff, 0x81c3ff][theme],
    1.21,
  );
  rim.position.set(11, 9, -12);
  scene.add(sun, rim, new T.HemisphereLight(0xecf8ff, 0xa6b9ed, 1.94));
}
