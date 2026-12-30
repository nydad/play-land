// Inline symbols keep buttons, course signs and gamepad hints consistent.
const shapes = {
  crane:
    '<path d="M1 7 6 4 10 12 7 1 17 12 23 6 18 17 10 21 5 8Z" fill="currentColor" stroke-width=".95"/><path d="M6 5 10 14 18 17 12 9 11 16 10 21" stroke="#8f491d" stroke-width="1.15"/>',
  map: '<path d="m3 5 6-2.5 6 2.5 6-2.5v16l-6 2.5-6-2.5L3 21Z M9 2.5v16M15 5v16" stroke-width="1.9" stroke-linejoin="round"/>',
  heart:
    '<path d="M12 21C9 19 2.5 14 2.5 8.6 2.5 3.4 9 2 12 6c3-4 9.5-2.6 9.5 2.6C21.5 14 15 19 12 21Z" fill="currentColor" stroke-width="1"/>',
  compass:
    '<circle cx="12" cy="12" r="9.5" stroke-width="1.6"/><path d="m16.7 6.9-2.8 7-7 3 3-7z" fill="currentColor" stroke-width="1.4"/>',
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

// Draw the title at the final display size for both orientations and the
// small launcher card. Rounded hand lettering, piled snow and a wishing star.
export function wordmark() {
  const letters = {
    S: 'M105 19Q109 12 99 8C63 -6 7 0 5 41Q4 66 42 76C64 81 72 84 67 94Q61 105 19 91Q10 88 7 98L2 113Q0 120 10 124C48 140 108 135 109 92Q110 63 69 53C43 47 39 45 44 37Q49 29 88 39Q96 41 99 34Z',
    N: 'M0 121V12Q0 3 10 3H30Q38 3 42 10L76 69 74 11Q74 1 84 1H103Q113 1 113 11V120Q113 130 103 130H80Q72 130 68 123L36 66 38 121Q38 131 28 131H9Q0 131 0 121Z',
    O: 'M58 0Q117 0 117 64T58 132Q0 132 0 64T58 0ZM58 32Q40 32 40 65T58 100Q77 100 77 65T58 32Z',
    W: 'M0 14Q-3 3 8 3H30Q39 3 40 12L49 78 60 24Q62 14 71 14H83Q93 14 95 24L106 78 114 11Q115 2 124 2H146Q156 2 154 13L132 121Q130 131 119 131H98Q89 131 87 121L77 79 67 121Q65 131 56 131H34Q23 131 21 121Z',
    R: 'M0 120V12Q0 1 10 1H59Q110 1 110 43Q110 68 88 81L111 115Q120 129 106 129H80Q71 129 67 121L49 90H40V120Q40 130 30 130H10Q0 130 0 120ZM40 31V60H53Q70 60 70 45Q70 31 53 31Z',
    U: 'M0 12Q0 2 10 2H30Q40 2 40 12V78Q40 98 57 98Q74 98 74 78V12Q74 2 84 2H105Q115 2 115 12V80Q115 133 57 133Q0 133 0 80Z',
    H: 'M0 119V12Q0 2 10 2H30Q40 2 40 12V48H74V12Q74 2 84 2H105Q115 2 115 12V119Q115 129 105 129H84Q74 129 74 119V81H40V119Q40 129 30 129H10Q0 129 0 119Z',
  };
  const line = (s, x, y, r) =>
    `<g id="${s}" fill-rule="evenodd">${[...s].map((ch, i) => `<path d="${letters[ch]}" transform="translate(${x[i]},${y[i]}) rotate(${r[i]} 55 65)"/>`).join('')}</g>`;
  const stars = [
    [-12, 71, 1.1],
    [521, 173, 1.05],
    [550, 138, 0.55],
    [425, -27, 0.56],
    [48, 211, 0.73],
    [502, 201, 0.46],
    [6, 45, 0.51],
    [54, -9, 0.7],
  ];
  const layer = (
    id,
    side,
    top,
  ) => `<use href="#${id}" transform="translate(-2 11)" stroke="#172345" stroke-width="21" fill="#172345"/>
 <use href="#${id}" stroke="#253054" stroke-width="20" fill="#253054"/>
 <use href="#${id}" transform="translate(0 6)" stroke="${side}" stroke-width="4" fill="${side}"/>
 <use href="#${id}" stroke="${side}" stroke-width="3" fill="url(#${top})"/>
 <use href="#${id}" transform="translate(0 -1)" stroke="url(#edge)" stroke-width="2" />`;
  return `<svg viewBox="-36 -47 612 363" fill="none" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">
 <defs>
 <linearGradient id="frost" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".56" stop-color="#f8fcff"/><stop offset="1" stop-color="#bbe2fe"/></linearGradient>
 <linearGradient id="sunny" x2=".03" y2="1"><stop stop-color="#fff99a"/><stop offset=".26" stop-color="#ffe353"/><stop offset="1" stop-color="#ff9903"/></linearGradient>
 <linearGradient id="edge" x2="0" y2="1"><stop stop-color="#fffdf0"/><stop offset=".65" stop-color="#fff5e3" stop-opacity="0"/></linearGradient>
 ${line('SNOW', [0, 118, 241, 364], [15, 1, -3, 3], [-7, -3, 2, 5])}
 ${line('RUSH', [0, 123, 247, 365], [0, 0, 1, 0], [-4, 0, 2, 5])}
 <path id="sparkle" d="M0 -17Q1 -3 13 0Q2 2 0 17Q-2 3 -13 0Q-2 -3 0 -17Z"/>
 </defs>
 <g transform="translate(11 0) rotate(-4 260 132) skewX(-4)">
 ${layer('SNOW', '#619bdb', 'frost')}
 <g transform="translate(26 136)">${layer('RUSH', '#e45f17', 'sunny')}</g>
 <g stroke="#c8e3fc" stroke-width="3" fill="#fff">
 <path d="M2 56Q-3 24 25 20Q35 0 57 9Q85 -3 95 14L96 25Q90 34 82 27Q50 16 43 34Q39 43 29 39Q15 36 15 53Q7 65 2 56Z"/>
 <path d="M239 36Q245 7 259 8Q269 -7 292 -6Q304 -18 322 -6Q345 -6 353 19Q357 35 342 30Q338 16 326 21Q305 13 286 25Q271 34 261 25Q251 29 249 38Q244 46 239 36Z"/>
 <path d="M484 11Q486 -2 501 1Q517 -6 525 12Q532 35 522 35Q514 34 514 24Q506 15 498 21Q480 29 484 11Z"/>
 </g>
 <path d="M44 170Q44 153 66 154L84 154M284 170Q288 156 316 155M403 158L403 179" stroke="#fffad0" stroke-width="6"/>
 <g stroke="#372444" stroke-width="3.5"><path d="M15 154Q10 182 -9 199" stroke="#ffce65"/><path d="M-9 181L-1 198L19 200L4 214L7 233L-10 223L-29 231L-24 211L-37 196L-18 196Z" fill="#ffbd27" stroke-width="7"/>
 <path d="M-10 188L-2 202L10 202L0 209L2 222L-11 215L-23 224L-19 211L-29 201L-16 201Z" fill="#fff075" stroke="none"/></g>
 ${stars.map(([x, y, s], i) => `<use href="#sparkle" fill="${i % 3 ? '#fff' : '#ffdd66'}" transform="translate(${x} ${y}) scale(${s})"/>`).join('')}
 </g></svg>`;
}
