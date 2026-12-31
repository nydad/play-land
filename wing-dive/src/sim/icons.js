const line = {
  medal: 'M5 2h5l4 7m5-7h-5l-4 7M5 2l4 8m10-8-4 8M5 15a7 7 0 1 0 14 0 7 7 0 0 0-14 0zm7-3v6m-2-4 2-2',
  vault: 'M2 20V7h20v13h-3v-3a7 7 0 0 0-14 0v3zM1.5 4h21M12 7v3M5 7l2 4.5M19 7l-2 4.5',
  skim: 'M2 4h6l3 4 11-5-5 9-4.5 2L9 12l-7 3zM2 21l6-4 5 2 9-5',
  precision: 'M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M2 12h5m10 0h5M12 2v5m0 10v5M10 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  rewind: 'M12 5v14L3 12zm9 0v14l-9-7z',
  ahead: 'M3 5v14l9-7zm9 0v14l9-7z',
  formation: 'M1 10l6-2 4-5h2l4 5 6 2-7 2-4-3-4 3-7-2zM1 19l5-4 5 4H1m12 0 5-4 5 4H13',
  guide: 'M3 18V5q4-2 9 .2 5-2.2 9-.2v13q-4-1.8-9 .5Q7 16.2 3 18ZM12 5v13M6 9h3m6 0h3',
  sound: 'M11 4 5 9H2v6h3l6 5zM15 8c2.5 2 2.5 6 0 8M18 5c4.5 4 4.5 10 0 14',
  muted: 'M11 4 5 9H2v6h3l6 5zM16 9l6 6m0-6-6 6',
  settings:
    'M9.6 4.4 10.4 2h3.2l.8 2.4 2.7 1.5 2.5-.5 1.7 2.8-1.7 1.9v3.8l1.7 1.9-1.7 2.8-2.5-.5-2.7 1.5-.8 2.4h-3.2l-.8-2.4-2.7-1.5-2.5.5-1.7-2.8 1.7-1.9v-3.8L2.7 8.2l1.7-2.8 2.5.5zM15.5 12a3.5 3.5 0 1 0-7 0 3.5 3.5 0 0 0 7 0',
  expand: 'M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5',
  collapse: 'M3 8h5V3m8 0v5h5M3 16h5v5m8 0v-5h5',
  back: 'M11 4 3 12l8 8M3 12h18',
  arrow: 'M14 5l7 7-7 7M3 12h18',
  right: 'M9 5l7 7-7 7',
  close: 'M5 5l14 14M19 5 5 19',
  suit: 'M8 3 2 6v8l5-3v10l5-4 5 4V11l5 3V6l-6-3c-.6 4-7.4 4-8 0ZM12 7v10',
  book: 'M4 6a3 3 0 0 1 3-3h13v14H7a3 3 0 0 0-3 3ZM4 18q0 3 3 3h13M9 7h7m-7 4h4',
  mountain: 'M2 19 9 5l4 7 3-5 6 12zM6.2 10.6 9 13l2.8-2.4',
  pilot: 'M6 18C1 9 6 3 12 3s11 6 6 15l-6 3zM4 9h16l-3 5H7z',
  perspective: 'M12 2 1.8 7.7 12 13.6l10.2-5.9ZM2 12l10 6 10-6M2 16l10 6 10-6',
  camera: 'M8 6l2-3h4l2 3h4q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V8q0-2 2-2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  hud: 'M3 9V4h5M21 9V4h-5M3 15v5h5m13-5v5h-5M7 12h3m4 0h3m-5 3v-1',
  agl: 'M12 3v14m-4-9 4-5 4 5m-8 5 4 4 4-4M3 21h18',
  descend: 'M12 3v17m-7-7 7 7 7-7',
  chute:
    'M2 12a10 10 0 1 1 20 0q-3-2-6.5 0-3.5-2-7 0Q5 10 2 12Zm0 0 10 9 10-9M8.5 12q-.3-7 3.5-10 3.8 3 3.5 10L12 21z',
  wind: 'M3 8h10a3 3 0 1 0-3-3M2 12h18a2 2 0 1 0-2-2M4 16h10a3 3 0 1 1-3 3',
  launch: 'M3 8l7-2 11-4-4 12-2 7-4-8-8-5Zm8 5L21 2',
  retry: 'M3 4v6h6M3.5 10a9 9 0 1 1 .5 6',
  home: 'M3 10 12 3l9 7v11h-6v-7H9v7H3Z',
  check: 'M3 12l6 6L21 5',
  landmark: 'M12 22Q4 14 4 9a8 8 0 1 1 16 0q0 5-8 13ZM12 6a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
  globe: 'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0Zm0 0h20M12 2a15 15 0 0 0 0 20 15 15 0 0 0 0-20Z',
  watch: 'M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM10 10l5 2.6-5 2.6z',
  compass: 'M2 12a10 10 0 1 1 20 0 10 10 0 1 1-20 0ZM8 16l2.1-6L16 8l-2.1 6z',
  hand: 'M4 12q-1-2 1-2l3 2V5a1.5 1.5 0 0 1 3 0V3a1.5 1.5 0 0 1 3 0v2a1.5 1.5 0 0 1 3 0v3a1.5 1.5 0 0 1 3 0v6q0 7-7 7t-9-9Z',
};
const fill = {
  wing: 'M0 4h8l4 6 4-6h8l-3 4h-4l-5 10L7 8H3zM3 10h3l2 4H6zm18 0h-3l-2 4h2zM12 3a2 2 0 1 0 0 4 2 2 0 1 0 0-4Z',
  pause: 'M5 3h5v18H5zm9 0h5v18h-5z',
  play: 'M5 2l16 10L5 22z',
  direction: 'm12 1 9 21-9-5-9 5Z',
};
export function icon(name) {
  const drawing = fill[name]
    ? 'fill="currentColor"'
    : 'fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"';
  return (
    '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" ' +
    drawing +
    '><path d="' +
    (fill[name] || line[name] || '') +
    '"/></svg>'
  );
}
export function icons(el) {
  for (const node of el.querySelectorAll('[data-icon]')) node.innerHTML = icon(node.dataset.icon);
}
