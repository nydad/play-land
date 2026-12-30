const stroke = {
  sound: 'M11 4 5 9H2v6h3l6 5zM15 8c2.5 2 2.5 6 0 8M18 5c4.5 4 4.5 10 0 14',
  muted: 'M11 4 5 9H2v6h3l6 5zM16 9l6 6m0-6-6 6',
  settings:
    'M9.6 4.4 10.4 2h3.2l.8 2.4 2.7 1.5 2.5-.5 1.7 2.8-1.7 1.9v3.8l1.7 1.9-1.7 2.8-2.5-.5-2.7 1.5-.8 2.4h-3.2l-.8-2.4-2.7-1.5-2.5.5-1.7-2.8 1.7-1.9v-3.8L2.7 8.2l1.7-2.8 2.5.5zM15.5 12a3.5 3.5 0 1 0-7 0 3.5 3.5 0 0 0 7 0',
  expand: 'M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5',
  collapse: 'M3 8h5V3m8 0v5h5M3 16h5v5m8 0v-5h5',
  left: 'M15 5 8 12l7 7',
  right: 'M9 5l7 7-7 7',
  back: 'M11 4 3 12l8 8M3 12h18',
  close: 'M5 5l14 14M19 5 5 19',
  mountain: 'M2 19 9 5l4 7 3-5 6 12zM6.2 10.6 9 13l2.8-2.4',
  suit: 'M8 3 2 6v8l5-3v10l5-4 5 4V11l5 3V6l-6-3c-.6 4-7.4 4-8 0ZM12 7v10',
  cup: 'M6 3h12v5a6 6 0 0 1-12 0ZM6 5H2v1q0 5 5 5M18 5h4v1q0 5-5 5M12 14v5M7 21h10',
  pad: 'M6 6h12q3 0 4 7l.45 3Q23 21 19 19l-3.5-4h-7L5 19Q1 21 1.55 16L2 13q1-7 4-7M7.5 9v4M5.5 11h4m5.5 1h.2m3-2h.2',
  pilot: 'M6 18C1 9 6 3 12 3s11 6 6 15l-6 3zM4 9h16l-3 5H7z',
  altitude: 'M5 20h14M12 16V3M7 8l5-5 5 5M3 16h2m14 0h2',
  camera: 'M8 6l2-3h4l2 3h4q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V8q0-2 2-2ZM16 13a4 4 0 1 0-8 0 4 4 0 1 0 8 0',
  ring: 'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M12 11v2',
  roll: 'M3 12a9 9 0 1 1 3 6M3 6v6h6m-1 1 9-4-5 8-.9-3z',
  boost: 'M4 12 12 4l8 8-8-4zM4 20l8-8 8 8-8-4z',
  stick: 'M10.5 2.8 12 1.3l1.5 1.5m7.7 7.7 1.5 1.5-1.5 1.5m-7.7 7.7L12 22.7l-1.5-1.5m-7.7-7.7L1.3 12l1.5-1.5',
  check: 'M4 12l5 5L20 6',
  up: 'M5 16l7-7 7 7M5 9l7-7 7 7',
  retry: 'M3 4v6h6M3.5 10a9 9 0 1 1 .5 6',
  home: 'M3 10 12 3l9 7v11h-6v-7H9v7H3Z',
  record: 'M21 13a9 9 0 1 1-9-9q8 0 9 9Zm-9-5v5l3 2M10 1h4',
  ramp: 'M20 4 5 19M10 4h10v10M3 4l5 5m-5 1 2 2M9 16l5 5',
  controls: 'M4 6h5m4 0h7M4 18h10m4 0h2M4 12h1m4 0h11M9 4v4h4V4zM5 10v4h4v-4ZM14 16v4h4v-4Z',
};
const fill = {
  wing: 'M.5 6.5h8.4l3.1 5.6 3.1-5.6h8.4l-2.1 3.3h-4.6L12 20 7.2 9.8H2.6zM3.3 11h3l1.4 2.8H5Zm17.4 0h-3l-1.4 2.8H19ZM14 5.8a2 2 0 1 0-4 0 2 2 0 0 0 4 0',
  rush: 'M0 4h5l7 8-7 8H0l7-8zm10 0h5l7 8-7 8h-5l7-8z',
  star: 'M12 1l3.1 7 7.9.85-5.8 5.4 1.48 7.65L12 18l-6.68 3.9 1.48-7.65L1 8.85 8.9 8z',
  pause: 'M5 3h5v18H5zm9 0h5v18h-5z',
  flag: 'M4 2h2v20H4zm3 1h4v4H7zm8 0h4v4h-4zm-4 4h4v4h-4zm8 0h3v4h-3zm-4 4h4v4h-4zm-8 0h4v4H7z',
  pointer: 'm2 3 20 9-20 9 4.5-9z',
  play: 'M5 2l16 10L5 22z',
};
export function icon(name) {
  const path = fill[name] || stroke[name];
  if (!path) return '';
  return (
    '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" ' +
    (fill[name]
      ? 'fill="currentColor"'
      : 'fill="none" stroke="currentColor" stroke-width="' +
        (name === 'stick' ? '.46' : '1.94') +
        '" stroke-linecap="round" stroke-linejoin="round"') +
    '><path d="' +
    path +
    '"/></svg>'
  );
}
export function icons(element) {
  for (const node of element.querySelectorAll('[data-icon]')) node.innerHTML = icon(node.dataset.icon);
}
