import { SUITS } from './pilot-canvas.js';
import { foldWing, wristFlutter } from './spatial.js';

const hex = (value) => '#' + value.toString(16).padStart(6, '0');

// The four fingertips lie on a shallow, asymmetric arc. Each phalanx has
// separate reinforcements so the seams follow the foreshortened knuckles.
function finger(x, y, angle, width, length) {
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${width} ${length})">
    <path fill="url(#finger)" d="M-14 93L-13 54Q-15 46-13 40L-12 21Q-12 2-3 0Q10-2 12 15L14 41Q16 46 14 53L15 93Z"/>
    <path fill="url(#leather)" d="M-11 21Q-10 3-3 2Q5 1 8 14L9 24Q-1 19-11 24Z M-11 28Q1 23 10 28L12 46Q3 40-12 46Z M-11 52Q0 46 11 51L11 75L-9 74Z"/>
    <path fill="none" stroke="#bcd3e9" stroke-opacity=".51" stroke-width="1.5" d="M-11 20Q-10 3-3 2 Q3 1 6 8M-10 29Q-1 24 8 28 M-11 53Q-3 48 10 51"/>
    <path fill="#090e17" d="M-12 43Q2 38 12 44L13 49Q2 45-13 49ZM-10 65Q2 62 10 67L10 69Q0 65-10 69Z"/>
    <path fill="var(--v-ink)" d="M-9 33L-4 31L-5 39L-10 40Z"/>
  </g>`;
}

function glove(right) {
  const prefix = right ? 'v-starboard-' : 'v-port-';
  return `<svg viewBox="0 0 300 300" class="v-suit">
    <defs>
      <linearGradient id="finger">
        <stop stop-color="#1e2534"/><stop offset=".26" stop-color="#4e617a"/><stop offset=".68" stop-color="#172435"/><stop offset="1" stop-color="#030914"/>
      </linearGradient>
      <linearGradient id="leather" x2=".35" y2="1">
        <stop stop-color="#8496aa"/><stop offset=".28" stop-color="#44516a"/><stop offset=".73" stop-color="#1a2940"/><stop offset="1" stop-color="#0b1324"/>
      </linearGradient>
      <linearGradient id="cloth">
        <stop stop-color="#080d20" stop-opacity=".73"/><stop offset=".19" stop-color="#1e0e29" stop-opacity=".42"/>
        <stop offset=".27" stop-color="#fff4cf" stop-opacity=".27"/><stop offset=".45" stop-color="#fff0cd" stop-opacity="0"/>
        <stop offset=".77" stop-color="#150720" stop-opacity=".27"/><stop offset="1" stop-color="#060d1e" stop-opacity=".88"/>
      </linearGradient>
      <linearGradient id="carbon" x2="1" y2=".3">
        <stop stop-color="#060d1a"/><stop offset=".19" stop-color="#354359"/><stop offset=".23" stop-color="#68788e"/>
        <stop offset=".36" stop-color="#27364c"/><stop offset=".86" stop-color="#0c1627"/><stop offset="1" stop-color="#030911"/>
      </linearGradient>
      <linearGradient id="web" x2=".6" y2="1">
        <stop stop-color="#0b192e" stop-opacity=".35"/><stop offset=".22" stop-color="#fbffff" stop-opacity=".24"/>
        <stop offset=".27" stop-color="#0b132a" stop-opacity=".48"/><stop offset=".39" stop-color="#fff9fa" stop-opacity=".09"/>
        <stop offset=".42" stop-color="#17263c" stop-opacity=".21"/><stop offset="1" stop-color="#00071a" stop-opacity=".8"/>
      </linearGradient>
      <pattern id="weave" width="8" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-16)">
        <path d="M0 1H4M4 4H8" stroke="#040a18" stroke-width="2"/>
      </pattern>
      <path id="wing" d="M145 201Q208 259 241 365L333 707L79 730Z"/>
      <path id="palm" d="M58 139Q70 113 90 106Q134 86 172 102Q181 105 177 125L173 146L193 169Q182 172 176 195L167 226L89 229Q87 200 72 180Q61 165 58 139Z"/>
      <path id="sleeve" d="M75 225L181 220L196 262L194 273Q218 325 221 433L240 603L0 603L1 432L61 279L57 262Z"/>
    </defs>
    <use href="#wing" fill="var(--v-ink)"/>
    <path fill="var(--v-edge)" d="M176 239L259 447L205 342Z"/>
    <path fill="#192132" d="M167 243L238 481L220 457L181 274Z"/>
    <use href="#wing" fill="url(#web)" stroke="#0b1227" stroke-width="4"/>
    <path fill="none" stroke="#fff" stroke-opacity=".41" stroke-width="3" d="M166 219Q212 266 241 365"/>
    <path d="M181 261Q206 310 225 386M178 272Q216 355 230 416" fill="none" stroke="#03112b" stroke-width="2.5" opacity=".48"/>
    <use href="#sleeve" fill="var(--v-ink)"/>
    <path fill="var(--v-edge)" d="M87 233L109 236L83 394L43 397ZM172 232L177 240L206 385H188Z"/>
    <use href="#sleeve" fill="url(#cloth)"/>
    <use href="#sleeve" fill="url(#weave)" opacity=".09"/>
    <path fill="#2e0c29" opacity=".39" d="M84 258L134 253L96 250L154 244L183 249L96 283L118 266ZM179 284L138 306L160 284Z"/>
    <path fill="#fff" opacity=".22" d="M83 285L129 277L105 273L144 268L87 278ZM143 300L132 311L177 285Z"/>
    <path fill="#0b1424" d="M75 242L180 233L188 257Q129 246 61 276ZM193 269L188 295L156 267L187 278ZM65 276L98 267L57 287Z"/>
    <path fill="url(#carbon)" d="M56 267Q65 256 91 257L83 267L31 422L0 430Z"/>
    <path fill="url(#finger)" d="M134 156Q173 140 189 124L206 111Q227 107 224 123L219 133L203 148Q198 155 193 170L168 193Z"/>
    <path fill="url(#leather)" d="M185 133L208 114Q219 109 222 121L199 143L193 163L173 157Z"/>
    <path fill="none" stroke="#8893a5" stroke-width="2" d="M186 134L208 114Q216 110 220 116M196 125L208 137"/>
    ${finger(77, 70, -15, 0.86, 0.89)}
    ${finger(94, 41, -6, 0.98, 1)}
    ${finger(121, 22, -1, 1.1, 1.14)}
    ${finger(154, 30, 4, 1.08, 0.99)}
    <use href="#palm" fill="var(--v-ink)"/>
    <use href="#palm" fill="url(#cloth)"/>
    <use href="#palm" fill="url(#weave)" opacity=".22"/>
    <path fill="url(#carbon)" d="M58 138L73 119L92 139L91 161L120 208L87 214L79 190Q66 168 58 138ZM140 215L174 154L187 165L176 204L166 223Z"/>
    <path fill="var(--v-edge)" d="M103 146L145 136L163 143L151 151L130 147L114 157ZM113 160L131 151L146 154L143 160L130 158L118 166Z"/>
    <path fill="none" stroke="#eee8ea" stroke-width="1.8" stroke-dasharray="3 3" opacity=".65" d="M69 142L82 156L83 169L106 202M165 128L162 162L149 189"/>
    <path fill="#090f1c" d="M62 122L73 109L90 111L100 98L115 98L128 91L142 95L155 91L173 98L177 116L161 126L149 124L137 131L123 129L106 138L93 133L77 140L66 135Z"/>
    <path fill="url(#leather)" d="M66 123L74 113L88 115L90 128L77 136L69 132ZM93 114L100 102L115 101L120 123L105 133L97 128ZM120 101L130 95L141 98L145 119L136 126L126 124ZM146 99L156 95L169 100L173 113L161 121L151 119Z"/>
    <path fill="none" stroke="#e7f4ff" stroke-width="2" opacity=".6" d="M66 124L75 113L85 114 M94 113L101 102L113 101 M121 102L130 95L140 98 M147 100L156 95L168 100"/>
    <path fill="url(#carbon)" stroke="#0c1220" stroke-width="4" d="M72 201Q108 186 177 193L185 206L183 238Q105 236 72 251L66 238Z"/>
    <path fill="#030917" d="M72 212Q119 198 180 202L181 230Q113 229 69 241Z"/>
    <path fill="url(#weave)" opacity=".55" d="M72 215L180 205L181 229L70 239Z"/>
    <path fill="none" stroke="var(--v-ink)" stroke-width="4" d="M76 208Q117 197 174 199"/>
    ${
      right
        ? '<path fill="url(#leather)" d="M91 213L158 205L170 213L167 228L98 234L88 228Z"/><path fill="var(--v-edge)" d="M122 214L133 213L126 225L116 226ZM137 212L143 212L136 224L130 225Z"/>'
        : `
    <g transform="translate(128 216) rotate(-6)">
      <circle r="37" fill="#071120"/><circle r="33" fill="url(#carbon)" stroke="#798596" stroke-width="2"/>
      <circle r="27" fill="#050f1e" stroke="#02050a" stroke-width="4"/>
      <circle r="22" fill="none" stroke="#a0fff6" stroke-width="3" stroke-dasharray="2 4.9"/>
      <path fill="#45efff" d="M0 4L-18-11L3-2L7 6Z"/>
      <path fill="#fff" opacity=".1" d="M-25 3A25 25 0 0 1 24 -6Q-6 -9-25 3Z"/>
      <path fill="none" stroke="#fff" opacity=".8" stroke-width="2.5" d="M-26 -9A28 28 0 0 1 -9 -26"/>
    </g>`
    }
  </svg>`
    .replaceAll('id="', 'id="' + prefix)
    .replaceAll('href="#', 'href="#' + prefix)
    .replaceAll('url(#', 'url(#' + prefix);
}

function rim(right) {
  const id = right ? 'vr' : 'vl';
  return `<svg class="v-rim" viewBox="0 0 260 90" preserveAspectRatio="none">
  <defs>
   <linearGradient id="${id}-lip" x1=".35" y1="0" x2=".48" y2=".52">
    <stop stop-color="#324461"/><stop offset=".22" stop-color="#050e20"/><stop offset=".28" stop-color="#718597"/><stop offset=".33" stop-color="#263144"/><stop offset=".44" stop-color="#060d19"/><stop offset="1" stop-color="#132337"/>
   </linearGradient>
   <linearGradient id="${id}-shine">
    <stop stop-color="#78c9ff" stop-opacity=".1"/><stop offset=".3" stop-color="${right ? '#fff5bc' : '#b9fbff'}"/><stop offset=".6" stop-color="#c9ffff" stop-opacity=".19"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
   </linearGradient>
  </defs>
  <path d="M0 86Q0 7 221 0H0Z" fill="url(#${id}-lip)"/>
  <path d="M0 83Q0 17 183 2Q8 22 0 83" fill="#020811"/>
  <path d="M0 86Q0 7 221 0Q4 14 0 86M3 87Q4 13 260 3Q5 18 3 87" fill="url(#${id}-shine)"/>
  <path d="M18 78Q26 24 181 13Q44 30 18 78" opacity="${right ? 0.38 : 0.2}" fill="url(#${id}-shine)"/>
  </svg><span class="v-fastener"></span>
  <svg class="v-lens" viewBox="0 0 280 130" preserveAspectRatio="none">
    <defs>
      <linearGradient id="${id}-glass" x2="1" y2=".2">
        <stop stop-color="#5efbff" stop-opacity=".15"/><stop offset=".22" stop-color="#ddfbff" stop-opacity=".8"/><stop offset=".51" stop-color="#d0fbff" stop-opacity=".16"/><stop offset="1" stop-color="#cbffff" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <path fill="#060d1c" d="M0 53Q5 129 224 130H0Z"/>
    <path fill="#1e2e43" d="M0 64Q9 128 214 130H81Q28 126 0 100Z"/>
    <path fill="url(#${id}-glass)" d="M1 50Q2 122 251 130Q1 124 1 50 M0 69Q12 122 224 130Q15 124 0 69Z"/>
    <path fill="url(#${id}-glass)" opacity=".35" d="M12 37Q32 100 273 113Q23 109 12 37 M38 79Q71 103 185 114Q65 104 38 79"/>
  </svg>`;
}

// Both views use the same pose, in percentages of the wrist's 300-unit box.
export function animateWrists(f, out) {
  const p = f.me;
  const q = foldWing(p, out);
  const spin = f.motion ? Math.sin(p.spin) : 0;
  for (let i = 0; i < 2; i++) {
    const a = i ? out.right : out.left;
    const side = i * 2 - 1;
    const lift = q.cy + q.hy * side + (f.motion ? wristFlutter(0.017, side, f.time) : 0);
    a.x = (q.hx - 0.946) * 67 + side * 2.25 + 1;
    a.y = 2 * side - 64 * lift + 21 * p.tuck + spin * side * 8 + 5 * f.dash;
    a.angle = 46 + 3 * side - p.tuck * 5 + p.flare * 5 - 35 * side * q.hy;
    a.reach = 1 + q.hz * 1.2 * side - p.tuck * 0.16 + spin * side * 0.1;
  }
}

// Rasterize the active suit once. A non-square crop includes the sleeve
// extending beyond the SVG's normal viewport. Painting the image once here
// also lets WebKit transfer a conventional RGBA bitmap to an OffscreenCanvas.
export async function bakeGloves(kit) {
  const suit = SUITS[kit] || SUITS[0];
  const source = [false, true].map(async (right) => {
    const svg = glove(right)
      .replace(
        'viewBox="0 0 300 300"',
        'xmlns="http://www.w3.org/2000/svg" viewBox="-3 -3 339 738" width="226" height="492"',
      )
      .replaceAll('var(--v-ink)', hex(suit.color))
      .replaceAll('var(--v-edge)', hex(suit.accent));
    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
    const buf = document.createElement('canvas');
    buf.width = img.width;
    buf.height = img.height;
    buf.getContext('2d').drawImage(img, 0, 0);
    return buf;
  });
  const [leftHand, rightHand] = await Promise.all(source);
  return { leftHand, rightHand };
}

export class Visor {
  constructor(el) {
    this.el = el;
    this.kit = -1;
    this.fold = { left: {}, right: {} };
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = [false, true]
      .map((r) => `<div class="v-side ${r ? 'v-right' : ''}">${rim(r)}<div class="v-arm">${glove(r)}</div></div>`)
      .join('');
    this.arms = el.querySelectorAll('.v-arm');
  }
  draw(f, kit) {
    if (kit !== this.kit) {
      this.kit = kit;
      const suit = SUITS[kit] || SUITS[0];
      this.el.style.setProperty('--v-ink', hex(suit.color));
      this.el.style.setProperty('--v-edge', hex(suit.accent));
    }
    animateWrists(f, this.fold);
    for (let i = 0; i < 2; i++) {
      const { x, y, angle, reach } = i ? this.fold.right : this.fold.left;
      this.arms[i].style.transform =
        `translate3d(${x.toFixed(2)}%,${y.toFixed(2)}%,0) rotate(${angle.toFixed(2)}deg) scaleY(${reach.toFixed(3)})`;
    }
  }
}
