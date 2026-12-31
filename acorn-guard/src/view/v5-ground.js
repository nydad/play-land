// 5.2.0 다섯 판의 땅 (docs/V5-DIRECTION.md E10): 결 그림 한 장과 그것으로 땅을 칠하는 셈. 땅의 그리기는 그대로 한 번이고 새 패스도 없다. 옛 판의 땅은 안 읽는다.
// groundTile()  512² RGBA, 이음매 없음. r 풀잎의 붓질 (0.5가 바탕), g 낙엽·돌조각 하나하나 (0은 없음, 밝기가 색을 고른다), b 갈라진 금 (0이 금), a 뭉게뭉게 큰 얼룩.
// V5_GROUND     terrain.js makeGround의 셰이더 안에서 돈다. 받는 것: p 자리, road 길, late1·late2 아직 안 열린 길, lane, dirt, breeze, openLand, moodA. 내는 것: low 색, relief 높이 (해를 받아 도드라진다).
// V5_RELIEF     법선을 relief의 기울기만큼 눕힌다.
export const TILE = 512;
function seeded(seed) { return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296; }
export function groundTile(n = TILE) {
  const out = new Uint8Array(n * n * 4), rand = seeded(5207), wrap = v => ((v % n) + n) % n, blade = new Float32Array(n * n).fill(0.5), speck = new Float32Array(n * n);
  // a 큰 얼룩: 네 겹의 값 잡음.
  const lattice = [4, 8, 16, 32].map(k => ({ k, v: Float32Array.from({ length: k * k }, rand) })), soft = new Float32Array(n * n), s = t => t * t * (3 - 2 * t);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let sum = 0, w = 0.5;
    for (const { k, v } of lattice) {
      const fx = x * k / n, fy = y * k / n, x0 = fx | 0, y0 = fy | 0, u = s(fx - x0), t = s(fy - y0), x1 = (x0 + 1) % k, y1 = (y0 + 1) % k;
      sum += w * ((v[y0 * k + x0] * (1 - u) + v[y0 * k + x1] * u) * (1 - t) + (v[y1 * k + x0] * (1 - u) + v[y1 * k + x1] * u) * t); w *= 0.55;
    }
    soft[y * n + x] = sum / 1.01;
  }
  // r 풀잎: 한쪽으로 누운 짧은 붓질. 뿌리는 어둡고 끝은 밝다. 얼룩이 짙은 데에 촘촘하다.
  for (let i = 0; i < 2600; i++) {
    const x = rand() * n, y = rand() * n, thick = soft[(y | 0) * n + (x | 0)];
    if (rand() > 0.15 + 1.3 * thick) continue;
    const a = -1.25 + 1.1 * (rand() - 0.5) + 1.2 * (thick - 0.5), len = 9 + 15 * rand(), tone = 0.35 + 0.65 * rand(), bend = 0.05 * (rand() - 0.5);
    let px = x, py = y;
    for (let k = 0; k < len; k++) {
      const u = k / len, r = 1.9 * (1 - 0.75 * u), goal = u < 0.35 ? 0.5 - 0.34 * tone * (1 - u) : 0.5 + 0.5 * tone * u;
      px += Math.cos(a + bend * k); py += Math.sin(a + bend * k);
      for (let q = -2; q <= 2; q++) for (let w = -1; w <= 1; w++) { const c = Math.max(0, Math.min(1, r + 0.5 - Math.hypot(q, w))); if (c > 0) { const at = wrap((py + w) | 0) * n + wrap((px + q) | 0); blade[at] += (goal - blade[at]) * c * 0.8; } }
    }
  }
  // g 낙엽과 돌조각: 뾰족한 타원 하나하나. 값(0.35에서 1)이 그 조각의 색이다. 아래쪽 테두리는 그늘이다.
  for (let i = 0; i < 190; i++) {
    const x = rand() * n, y = rand() * n, a = rand() * 6.283, r = 3.4 + 3.6 * rand(), tone = 0.42 + 0.58 * rand(), c = Math.cos(a), d = Math.sin(a), big = Math.ceil(r * 1.5);
    for (let oy = -big; oy <= big; oy++) for (let ox = -big; ox <= big; ox++) {
      const u = (ox * c + oy * d) / (r * 1.45), v = (oy * c - ox * d) / (r * 0.72);
      const k = Math.abs(v) + u * u * 0.95;
      if (k < 1) speck[wrap((y + oy) | 0) * n + wrap((x + ox) | 0)] = Math.abs(v) < 0.14 ? tone * 0.8 : tone;
    }
  }
  // b 금: 흩은 점들의 두 가까운 거리의 차.
  const g = 11, pts = Array.from({ length: g * g }, (_, i) => [(i % g + 0.12 + 0.76 * rand()) / g, ((i / g | 0) + 0.12 + 0.76 * rand()) / g]);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const at = y * n + x, u = x / n + 0.018 * (soft[at] - 0.5), v = y / n + 0.018 * (soft[wrap(x + 91) * n + y] - 0.5), cx = Math.floor(u * g), cy = Math.floor(v * g);
    let a = 9, b = 9;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const q = pts[((cy + j + g) % g) * g + (cx + i + g) % g], dx = q[0] + Math.floor((cx + i) / g) - u, dy = q[1] + Math.floor((cy + j) / g) - v, d = Math.sqrt(dx * dx + dy * dy);
      if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    out[at * 4] = 255 * Math.min(1, Math.max(0, blade[at])); out[at * 4 + 1] = 255 * speck[at]; out[at * 4 + 2] = 255 * Math.min(1, (b - a) * g * 1.9); out[at * 4 + 3] = 255 * Math.min(1, Math.max(0, soft[at] * 1.7 - 0.35));
  }
  return out;
}

export const V5_GROUND = `
        vec4 near5=texture2D(tile5,p/9.5), mid5=texture2D(tile5,vec2(p.y,-p.x)/21.+.31), far5=texture2D(tile5,p/67.+.13);
        float blade=near5.r*2.-1., big=.6*mid5.a+.4*far5.a;
        // 길의 가장자리는 풀잎에 뜯겨 있다.
        float way=smoothstep(.34,.60,road+.20*(near5.a-.5)-.16*blade*(1.-road)), dry=1.-smoothstep(.02,.4,road);
        float isle=smoothstep(.455,.53,big+.10*blade*near5.a+.16*(near5.a-.5)), high=smoothstep(.60,.68,big+.12*(near5.a-.5));
        float leafy=step(.2,near5.g);
        relief=.022*blade+.14*isle;
        vec3 land;
        if(face.x<1.5) {
          // 1 갈림목: 마른 금빛 풀에 짙은 풀섬, 낙엽이 한 장씩 보인다.
          land=mix(faceGround*vec3(1.08,1.0,.74),faceGround*vec3(.62,.76,.60),isle)*(1.+.24*blade);
          land=mix(land,faceRim*vec3(.62,.78,.9)*(1.+.18*blade),.46*high*dry);
          float pile=leafy*smoothstep(.42,.60,mid5.a+.45*high)*dry; vec3 leaf=mix(vec3(.25,.075,.035),vec3(.44,.25,.07),smoothstep(.45,.95,near5.g));
          land=mix(land,leaf*(.72+.5*near5.g),.88*pile); relief+=.08*pile;
        } else if(face.x<2.5) {
          // 2 능선: 드러난 바위판과 금, 사이의 마른 풀.
          float slab=smoothstep(.50,.56,big+.10*(near5.a-.5)), seam=1.-smoothstep(.03,.13,mid5.b);
          land=mix(faceGround*vec3(1.10,1.0,.80),faceGround*vec3(.78,.78,.66),isle)*(1.+.26*blade*(1.-slab));
          vec3 rock=mix(vec3(.155,.150,.168),vec3(.215,.200,.205),smoothstep(.35,.65,mid5.a))*(.80+.36*near5.a);
          land=mix(land,rock*(1.-.55*seam),slab*dry*.94); relief=mix(relief,.26-.24*seam+.05*near5.a,slab*dry);
          land=mix(land,vec3(.26,.21,.15)*(.6+.6*near5.g),leafy*.7*dry*(1.-slab)*step(.45,mid5.a)); relief+=.08*leafy*dry;
        } else if(face.x<3.5) {
          // 3 늪길: 검은 물웅덩이에 진흙 테. 물에는 하늘이 비친다.
          float wet=big+.05*(near5.a-.5), pool=smoothstep(.615,.630,wet)*dry, shore=smoothstep(.545,.60,wet)*(1.-pool)*dry;
          land=mix(faceGround*vec3(1.12,1.16,.86),faceGround*vec3(.62,.80,.74),isle)*(1.+.24*blade);
          land=mix(land,vec3(.085,.072,.058)*(.7+.7*near5.a),.86*shore); relief-=.32*shore;
          float shine=smoothstep(.54,.80,texture2D(tile5,p/13.+vec2(.011,.004)*breeze).a);
          land=mix(land,mix(vec3(.016,.026,.030),vec3(.115,.165,.165),.75*shine),pool); relief=mix(relief,-.4,pool);
          land=mix(land,vec3(.20,.21,.10)*(.6+.6*near5.g),leafy*.7*smoothstep(.50,.56,wet)*(1.-shore)*dry);
        } else if(face.x<4.5) {
          // 4 솔밭: 짙은 솔잎 바닥에 서리섬.
          float frost=smoothstep(.50,.57,big+.13*blade)*dry*face.z;
          land=mix(faceGround*vec3(.86,.90,.86),faceGround*vec3(.52,.62,.72),isle)*(1.+.24*blade);
          land=mix(land,vec3(.135,.195,.27)*(1.+.24*blade),.80*frost); land+=vec3(.14,.18,.22)*step(.86,near5.g)*frost; relief+=.10*frost;
          land=mix(land,vec3(.15,.085,.05)*(.5+.7*near5.g),leafy*.8*dry*(1.-frost));
        } else {
          // 5 마지막 곳간: 재와 숯. 갈라진 금 속에 아직 불이 있다.
          float coal=smoothstep(.49,.55,big+.10*(near5.a-.5))*dry, vein=1.-smoothstep(.0,.13,mid5.b), hot=smoothstep(.66,.80,big+.1*sin(breeze*.6+p.x*.4+p.y*.3));
          land=mix(faceGround*vec3(1.05,.98,.94),faceGround*vec3(.66,.58,.60),isle)*(1.+.24*blade);
          land=mix(land,vec3(.040,.030,.031)*(.7+.8*near5.a),.90*coal); relief=mix(relief,.16-.26*vein,coal);
          land+=vec3(.95,.23,.035)*vein*vein*coal*hot*(.75+.25*sin(breeze*1.7+p.x+p.y))*face.z;
          land=mix(land,vec3(.24,.20,.19)*(.5+.6*near5.g),leafy*.6*dry*(1.-coal)*step(.5,mid5.a));
        }
        // 5.2.0 더 버티기의 첫눈: 풀 위에 푸르스름하게 앉고 길에는 거의 안 남는다. 동물보다 밝아지지 않는다.
        float snowy=moodA.y*smoothstep(.30,.44,1.-big+.12*blade+.25*moodA.y-.1)*mix(.4,.9,dry);
        land=mix(land,vec3(.33,.39,.48)*(1.+.12*blade),snowy); relief+=.22*snowy;
        // 길: 밟혀서 밝고 매끈하다. 바퀴 자국 둘, 박힌 자갈, 턱 밑의 그늘.
        float worn2=smoothstep(.25,.95,lane.a), rut=smoothstep(.13,.0,abs(lane.a-.56)), pebble=dot(dirt,vec3(.3,.59,.11));
        vec3 trod=faceRoad*mix(.80,1.20,worn2)*(.70+.62*pebble)*(.90+.22*mid5.a)*(1.-.17*rut);
        float lip=smoothstep(.10,.5,road)*(1.-smoothstep(.52,.86,road));
        // 아직 안 열린 길: 풀 밑에 흐릿하고 끊긴 자국으로 보인다.
        float ghost=step(.01,max(late1,late2))*smoothstep(.07,.21,road)*(1.-way)*smoothstep(.0,.30,near5.a+.10*blade);
        land=mix(land,trod*.50,.80*ghost); relief-=.16*ghost;
        low=mix(land,trod*(1.-.34*lip),way);
        relief=mix(relief,-.42+.10*pebble-.05*rut,way);
        low*=mix(.70,1.,openLand)*(1.-.22*smoothstep(.15,1.1,sin(p.x*.11+breeze*.12)+sin(p.y*.13-p.x*.05+breeze*.07)));`;
// 땅은 평평한 판이라 화면 미분으로 기울기를 잰다. 멀면 잔 기울기는 눕힌다.
export const V5_RELIEF = `
      if(face.x>.5) {
        vec2 ax=dFdx(vLand), ay=dFdy(vLand); float area=ax.x*ay.y-ax.y*ay.x, hx=dFdx(relief), hy=dFdy(relief);
        vec2 slope=vec2(hx*ay.y-hy*ax.y,hy*ax.x-hx*ay.x)/(abs(area)<1e-9 ? 1e-9 : area);
        slope*=1./(1.+.55*length(slope)); slope*=clamp(1.35-24.*length(ax),.25,1.);
        normal=normalize((viewMatrix*vec4(normalize(vec3(-slope.x,1.,-slope.y)),0.)).xyz);
      }`;
