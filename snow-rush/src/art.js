// Inline symbols keep buttons, course signs and gamepad hints consistent.
const shapes = {
  play: '<path fill="currentColor" stroke="none" d="M5.3 3.4a1.9 1.9 0 0 1 2.9-1.64l13.1 8.57a2 2 0 0 1 0 3.34L8.2 22.24a1.9 1.9 0 0 1-2.9-1.64z"/>',
  rush: '<path d="M0 0h6l7 12-7 12H0l7-12Zm10 0h6l7 12-7 12h-6l7-12Z" fill="currentColor" stroke="none"/>',
  mountain:
    '<path d="M1.8 19.5 10.3 4l4.3 7.4 2.7-4.1 5.2 12.2Z"/><path d="m6.4 11.5 2.2.6 1.7-1.9 1.9 1.9 1.8-.9m.5.2 2.7 4.6"/>',
  gamepad:
    '<path d="M7 5h10c2.5 0 3.6 2.4 4.4 5.7l1.1 5.5c.5 3.4-2.6 4.6-4.6 2.5l-2.7-2.9H8.8l-2.7 2.9c-2 2.1-5.1.9-4.6-2.5l1.1-5.5C3.4 7.4 4.5 5 7 5z"/><path d="M5.7 10.6h4.5M8 8.35v4.5m7-1.25h.15m2.4-2.4h.15"/>',
  settings:
    '<path d="M10 2h4l.7 2.2 1.8.8 2.2-1 2.7 3-1.1 2 .7 1.6 2 .7v3.2l-2.5.7-.7 1.5.8 2-2.9 2.5-2-1.2-1.7.5-.8 1.9H9.6l-.7-2.3-1.7-.8-2 .9-2.7-2.9 1.2-2-.7-1.7-1.9-.7V9.7L3.6 9l.7-1.6-.9-2.1 2.9-2.5 2.2 1.1L10 3.4Z" transform="translate(1.3 1.3) scale(.89)" fill="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="3.85" stroke="none" fill="var(--hole,#143664)"/>',
  audio:
    '<path fill="currentColor" d="m2.8 9 3.4-.1L11 4.5v15L6.2 15H2.8Z"/><path d="M15.2 8a5.7 5.7 0 0 1 0 8m3.1-11.2a10 10 0 0 1 0 14.4"/>',
  mute: '<path fill="currentColor" d="m2.8 9 3.4-.1L11 4.5v15L6.2 15H2.8Z"/><path d="m15.8 9.2 5.6 5.6m0-5.6-5.6 5.6"/>',
  expand: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5" stroke-width="2.8"/>',
  shrink: '<path d="M9 4v5H4m16 0h-5V4M4 15h5v5m6 0v-5h5" stroke-width="2.8"/>',
  close: '<path d="m6 6 12 12M6 18 18 6" stroke-width="2.7"/>',
  right: '<path d="m8.5 4 8 8-8 8" stroke-width="3.5"/>',
  left: '<path d="m15.5 4-8 8 8 8" stroke-width="3.5"/>',
  jump: '<path d="m5.5 14 6.5-6.5 6.5 6.5M12 8v12" stroke-width="3"/><path d="M6 3h12"/>',
  bolt: '<path d="M13 1 4 14h6l-1 9 11-14h-7l2-8Z" fill="currentColor" stroke="none"/>',
  pause:
    '<rect x="5" y="4" width="5" height="16" rx="1" stroke="none" fill="currentColor"/><rect x="14" y="4" width="5" height="16" rx="1" stroke="none" fill="currentColor"/>',
  flag: '<path d="M4 22V3"/><path d="M4 3h16v12H4z" fill="currentColor" stroke="none"/><path d="M5 3h5v4H5zm10 0h5v4h-5zm-5 4h5v4h-5zm-5 4h5v4H5zm10 0h5v4h-5z" stroke="none" fill="#10213d"/>',
  star: '<path d="m12 2 3.2 6.3 7 1-5 5 1.16 7L12 18l-6.36 3.3 1.14-7-5-5 7-1Z" fill="currentColor" stroke-width="1.4"/>',
  lock: '<rect x="4" y="10" width="16" height="12" rx="3"/><path d="M7 10V7a5 5 0 0 1 10 0v3m-5 5v2"/>',
  trophy: '<path d="M6 3h12v5c0 5-2.6 7-6 7s-6-2-6-7ZM6 5H2v2q0 4 5 5m11-7h4v2q0 4-5 5m-5 3v5m-5 1h10"/>',
  reload: '<path d="M4 11A8 8 0 1 1 6 17M4 4v7h6"/>',
  home: '<path d="m2 11 10-9 10 9M5 9v12h5v-7h4v7h5V9"/>',
  check: '<path d="m4 12 5 5 11-11" stroke-width="3.3"/>',
  watch: '<circle cx="12" cy="13.5" r="8"/><path d="M9 2h6m-3 4V2m6.4 5.5L20 6m-8 4v4l2.5 2"/>',
  camera:
    '<path d="M3 6.9h4L8.9 4h6.2L17 6.9h4q1.3 0 1.3 1.4v10.2q0 1.5-1.3 1.5H3q-1.3 0-1.3-1.5V8.3Q1.7 6.9 3 6.9z"/><circle cx="12" cy="13" r="4"/>',
  film: '<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m10 9 5 3-5 3Z" fill="currentColor"/>',
  spin: '<path d="M6 18A8 7 0 1 1 19.8 9.5M20 4v6h-6m4 6a8 8 0 0 1-6 3.5"/>',
  pad: '<path d="m2 13 10-6 10 6m-20 6 10-6 10 6" stroke-width="3"/>',
  sound: '<path d="M3 9v6m5-10v14m4-17v20m4-16v12m5-10v8"/>',
  music:
    '<path d="M8 16V6l12-3v11m-12-4 12-3"/><ellipse cx="5" cy="17.5" rx="3" ry="2.5" fill="currentColor"/><ellipse cx="17" cy="15" rx="3" ry="2.5" fill="currentColor"/>',
  gauge: '<path d="M3 18a10 10 0 1 1 18 0M12 14l5-6"/><circle cx="12" cy="14" r="2"/>',
  eye: '<path d="M1 12q11-16 22 0-11 16-22 0Z"/><circle cx="12" cy="12" r="3.3"/>',
  crown: '<path d="m2 6 5.5 5L12 4l4.5 7L22 6l-2 12H4Z" fill="currentColor"/><path d="M5 21h14"/>',
};
export const icon = (name) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round">${shapes[name] || ''}</svg>`;
export function addIcons(root = document) {
  for (const el of root.querySelectorAll('[data-icon]')) el.innerHTML = icon(el.dataset.icon);
}

// Custom cut letters. The outlines and offset edge form one continuous extruded wordmark.
export function wordmark() {
  const s = 'M0 22 22 0H106V29H35V47H85L106 68V109L85 130H1V101H71V77H20L0 57Z';
  const n = 'M0 130V0H33L74 68 70 0H104V130H71L30 63 34 130Z';
  const o = 'M0 21 21 0H87L108 21V109L87 130H21L0 109ZM36 30V100H72V30Z';
  const w = 'M0 0H34L41 76 59 11H84L102 76 109 0H143L123 130H85L71.5 77 58 130H20Z';
  const r = 'M0 130V0H90L112 22V69L91 88 117 130H74L49 90H37V130ZM37 29V62H76V29Z';
  const u = 'M0 0H37V99H77V0H114V109L93 130H21L0 109Z';
  const h = 'M0 0H37V47H76V0H113V130H76V80H37V130H0Z';
  const line = (glyphs, id) =>
    `<g id="${id}" fill-rule="evenodd">${glyphs.map(([p, x]) => `<path transform="translate(${x},0)" d="${p}"/>`).join('')}</g>`;
  const ref = (id, attr) => '<use href="#' + id + '" ' + attr + '/>';
  const paint = (id, fill) => `
  ${ref(id, 'fill="#061633" stroke="#061633" stroke-width="19" transform="translate(-1,9)"')}
  ${ref(id, 'fill="#061a39" stroke="#061a39" stroke-width="17"')}
  ${ref(id, 'fill="url(#' + (id === 'snow' ? 'side' : 'goldSide') + ')" stroke="#061a39" stroke-width="1" transform="translate(0,6)"')}
  ${ref(id, 'fill="url(#' + fill + ')" stroke="none"')}
  ${ref(id, 'fill="url(#scrapes)" opacity=".34"')}`;
  let scratches = '',
    dust = '',
    v = 637856;
  const rand = () => (v = (Math.imul(v, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 350; i++) {
    const x = rand() * 160,
      y = rand() * 135,
      k = rand() ** 4;
    scratches += `M${x.toFixed(1)} ${y.toFixed(1)}l${(0.7 + 8 * k).toFixed(1)} ${(-k).toFixed(1)} -${(0.6 + 9 * k).toFixed(1)} ${(0.6 + k * 2).toFixed(1)}Z`;
  }
  for (let i = 0; i < 100; i++) {
    const x = rand() * 160 - 97,
      y = rand() * 285;
    dust += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(1)}" r="${(0.3 + rand() ** 4 * 3).toFixed(1)}" fill="${y > 150 ? '#ffda09' : '#fff'}" opacity="${(0.38 + rand() * 0.62).toFixed(2)}"/>`;
  }
  return `<svg viewBox="-25 -10 650 350" fill="none" stroke-linejoin="round" aria-hidden="true">
 <defs>
 <linearGradient id="chalk" x2=".1" y2="1"><stop stop-color="white"/><stop offset=".62" stop-color="#fff"/><stop offset="1" stop-color="#d5efff"/></linearGradient>
 <linearGradient id="gold" x2=".17" y2="1"><stop stop-color="#fffa53"/><stop offset=".26" stop-color="#ffe920"/><stop offset="1" stop-color="#ffbd00"/></linearGradient>
 <linearGradient id="side" x2="0" y2="1"><stop stop-color="#a1dcff"/><stop offset="1" stop-color="#3985c9"/></linearGradient>
 <linearGradient id="goldSide" x2="0" y2="1"><stop stop-color="#ffce10"/><stop offset="1" stop-color="#ff6a00"/></linearGradient>
 <pattern id="scrapes" patternUnits="userSpaceOnUse" width="160" height="135"><path d="${scratches}" fill="#153460"/></pattern>
 ${line(
   [
     [s, 0],
     [n, 114],
     [o, 226],
     [w, 340],
   ],
   'snow'
 )}
 ${line(
   [
     [r, 0],
     [u, 122],
     [s, 245],
     [h, 360],
   ],
   'rush'
 )}
 </defs>
 <g transform="translate(106 49) rotate(-5.5) skewX(-18)">
 ${dust}
 <path d="M-119 43 18 26 -16 49ZM-80 60 39 52 4 65ZM-95 111 23 91 9 113Z" fill="white"/>
 <path d="M-97 161 71 138 -21 172ZM-139 219 82 189 26 225ZM-67 270 60 248 10 265Z" fill="#ffe100"/>
 ${paint('snow', 'chalk')}
 <g transform="translate(11 141) scale(1 1.015)">${paint('rush', 'gold')}</g>
 <path d="M-115 42 54 36 24 43ZM-76 104 37 99 -6 104Z" fill="#fff"/>
 <path d="M-112 163 116 154 -10 164ZM-101 219 76 207 8 214Z" fill="#ffe215"/>
 <path d="M-7 75 31 70 17 76ZM-6 196 77 186 18 197ZM386 245 509 219 455 235ZM129 22 205 10 189 17Z" fill="#061833"/>
 </g>
 </svg>`;
}
