'use strict'
// 집에 놓인 물건과 동물을 그린다. 무대(art.js 의 draw)와 수첩의 물건 갈피(panel.js)가 쓴다.
//   homeShelf.stage(펜, 무엇)     무대의 방과 거실 그림 위에 물건과 동물을 놓는다
//   homeShelf.page(s)             수첩의 ‘물건’ 갈피
//   homeShelf.stamp(얻은 것)       새로 생긴 물건을 알리는 이름표
//   homeShelf.chip(s, 얻은 것)     결과 화면에 끼우는 한 줄
// 그림은 docs/art-request.md 의 things1, things2, pets 가 assets 에 들어와 artlist.js 에 이름이 오르면 저절로 그쪽을 쓴다.
// 그 전까지는 아래의 임시 그림을 쓴다.
const homeShelf = (() => {
  // ── 임시 그림. 작은 칸에 그린 뒤 도트로 바꾸고 테두리를 두른다. 자리는 도트, 1도트는 무대 3칸이다 ──
  const ink = '#2f1c36'
  let g = null
  const R = (x, y, w, h, c) => ((g.fillStyle = c), g.fillRect(x, y, w, h)),
    E = (x, y, rx, ry, c, a = 0) => ((g.fillStyle = c), g.beginPath(), g.ellipse(x, y, rx, ry, a, 0, 7), g.fill()),
    P = (c, ...n) => {
      g.fillStyle = c
      g.beginPath()
      for (let i = 0; i < n.length; i += 2) g.lineTo(n[i], n[i + 1])
      g.fill()
    },
    L = (c, w, ...n) => {
      g.strokeStyle = c
      g.lineWidth = w
      g.lineJoin = g.lineCap = 'round'
      g.beginPath()
      for (let i = 0; i < n.length; i += 2) g.lineTo(n[i], n[i + 1])
      g.stroke()
    },
    O = (c, w, x, y, r, a = 0, b = 7) => ((g.strokeStyle = c), (g.lineWidth = w), g.beginPath(), g.arc(x, y, r, a, b), g.stroke())
  // 줄글을 흉내 낸 가는 줄
  const text = (x, y, w, rows, c = '#a58b86', step = 3) => {
    for (let i = 0; i < rows; i++) R(x, y + i * step, i === rows - 1 ? w * 0.6 : w, 1, c)
  }
  const paper = (w, h, c = '#fff6e2') => R(1, 1, w - 2, h - 2, c)
  const book = (w, h, c, page = '#fff3da') => {
    R(1, h - 7, w - 2, 6, page)
    R(1, h - 8, w - 2, 2.4, c)
    R(1, h - 2, w - 2, 1.4, c)
    R(1, h - 8, 3, 7.4, c)
  }
  // 책등을 앞으로 세운 공책
  const note = (c, dark, mark) => {
    P(c, 3, 2, 19, 2, 19, 25, 3, 25)
    R(3, 2, 3, 23, dark)
    R(8, 6, 8.5, 6, '#fff6e2')
    mark()
  }
  const wheel = (x, y, r) => {
    O('#4a3a4e', 2.4, x, y, r)
    O('#d9cfd6', 1, x, y, r - 2)
    L('#b9aab8', 0.8, x - r + 2, y, x + r - 2, y)
    L('#b9aab8', 0.8, x, y - r + 2, x, y + r - 2)
    E(x, y, 1.6, 1.6, '#6b5870')
  }
  const cycle = (c, dark, big) => () => {
    const r = big ? 12 : 10,
      y = big ? 32 : 30,
      a = big ? 14 : 13,
      b = big ? 49 : 43
    wheel(a, y, r)
    wheel(b, y, r)
    const sx = a + 11,
      sy = y - 17
    L(c, 2.8, a, y, sx, sy, b - 8, sy - 1, sx + 5, y, a, y)
    L(dark, 2.4, sx, sy, sx + 5, y)
    L(c, 2.8, b, y, b - 9, sy - 5)
    L('#5a4660', 2, b - 9, sy - 5, b - 13, sy - 8, b - 4, sy - 8)
    L('#5a4660', 2, sx, sy, sx - 1, sy - 4)
    P('#6d4436', sx - 7, sy - 6, sx + 5, sy - 6, sx + 3, sy - 3, sx - 5, sy - 3)
    E(sx + 5, y, 3, 3, '#8d7a90')
    L('#5a4660', 1.8, sx + 5, y, sx + 8, y + 5)
    if (!big) P('#f7cf5c', b - 6, sy - 6, b + 6, sy - 6, b + 4, sy + 3, b - 4, sy + 3)
  }
  const draws = {
    umbrellaprize: [30, 24, () => (paper(30, 24), R(3, 3, 24, 1, '#d79a3a'), R(3, 20, 24, 1, '#d79a3a'), R(3, 3, 1, 18, '#d79a3a'), R(26, 3, 1, 18, '#d79a3a'), P('#e4625c', 9, 11, 11, 8, 15, 6, 19, 8, 21, 11), L('#7a4a3a', 1.2, 15, 11, 15, 15, 16.5, 15), text(9, 17, 12, 1))],
    console: [34, 19, () => (P('#4b4f86', 2, 9, 20, 5, 32, 9, 32, 16, 2, 16), P('#6f76b5', 2, 9, 20, 5, 32, 9, 14, 11), R(4, 12.5, 6, 1.4, '#f2c65a'), E(28, 13, 1.2, 1.2, '#7de0a2'), L('#3b3358', 1.4, 12, 16, 16, 18), P('#e9e2ee', 14, 12, 25, 12, 28, 18, 24, 18, 22, 16, 17, 16, 15, 18, 11, 18), E(16.5, 14, 1.2, 1.2, '#e4625c'), E(23, 14, 1.2, 1.2, '#4c86c6'))],
    scope: [30, 17, () => (P('#c99a66', 2, 10, 22, 2, 25, 9, 5, 16), P('#a87848', 3, 13, 24, 6, 25, 9, 5, 16), P('#e4625c', 13, 5.5, 17, 4, 20, 11, 16, 12.5), E(24, 5.5, 2.4, 4, '#7bb7d8', -0.35), E(24.3, 4.7, 1, 1.6, '#d5f0fa', -0.35))],
    tooth: [20, 17, () => (P('#b03f56', 2, 9, 18, 9, 18, 16, 2, 16), P('#8c2d46', 3, 8, 5, 1, 17, 1, 17, 8), P('#fff1e0', 5, 7, 6, 3, 15, 3, 15, 7), R(3, 8, 14, 2, '#f8e7cf'), E(10, 8, 2.6, 2.2, '#fffdf6'), P('#fffdf6', 8, 8, 9, 11, 10, 9.5, 11, 11, 12, 8), R(9, 12.4, 2, 2, '#e8b950'))],
    rose: [18, 32, () => (L('#4e8a4c', 1.6, 9, 24, 9.5, 9), E(12.5, 14, 3, 1.5, '#5fa35a', -0.5), E(6.5, 17, 3, 1.5, '#5fa35a', 0.5), E(9.5, 6.5, 5.5, 5, '#d6394f'), E(8.5, 5.5, 3, 2.6, '#f0687a'), O('#a62440', 1, 10, 6.5, 2.5, 0, 4), P('#f0cf8e', 3, 17, 14, 17, 13, 31, 4, 31), R(4, 21, 9.4, 9, '#f7e3b4'), R(5, 18, 1.6, 12, '#fff8e4'), O('#f0cf8e', 1.8, 14, 23, 3, -1.4, 1.4))],
    album: [27, 23, () => [0, 1, 2, 3, 4, 5].forEach((i) => (R(2 + (i % 3) * 0.8, 18.6 - i * 3, 22, 3.2, i % 2 ? '#e0b4e2' : '#a97cc4'), R(4 + (i % 3) * 0.8, 19.6 - i * 3, 7, 1, i % 2 ? '#a97cc4' : '#f0d3f0'), i === 5 && (P('#f3d3ee', 6, 1.6, 22, 1.6, 26, 4, 4, 4), E(14.6, 2.8, 3, 0.9, '#e4625c'))))],
    letter: [26, 22, () => (P('#fff2d6', 1, 6, 25, 6, 25, 21, 1, 21), P('#f0d9ae', 1, 6, 13, 15, 25, 6), P('#fffaf0', 4, 1, 22, 1, 22, 9, 13, 14, 4, 9), text(7, 4, 12, 3, '#b48f86', 2.4), E(13, 14.6, 2.2, 2.2, '#d1505c'))],
    swapdiary: [27, 19, () => (P('#8fb4e0', 1, 11, 18, 5, 26, 10, 9, 18), P('#6b8fc4', 1, 11, 9, 16, 9, 18, 1, 13), P('#fff6e2', 5, 10.8, 17.6, 6.4, 21.6, 9.2, 9, 14), L('#f29b7a', 1.6, 12, 4, 21, 13), P('#f7cf5c', 20, 12, 22, 14.6, 22.6, 11.6))],
    flowers: [28, 33, () => (P('#ead4b0', 6, 15, 22, 15, 17, 32, 11, 32), P('#cda97c', 14, 15, 22, 15, 17, 32, 14, 32), L('#8b9066', 1.2, 3, 5, 8, 14), L('#8b9066', 1.2, 25, 5, 20, 14), E(3, 5, 1.4, 2, '#a9ad7e'), E(25, 5, 1.4, 2, '#a9ad7e'), [[7.4, 11, '#b96a78'], [20.6, 11, '#c98a5e'], [14, 6, '#c9707e'], [10.6, 14.6, '#d9a26e'], [17.4, 14.6, '#a95f74']].forEach(([x, y, c]) => (E(x, y, 4.2, 3.8, c), E(x - 0.6, y - 0.8, 2.2, 1.8, '#e9bfa4'), E(x - 0.4, y - 0.4, 0.9, 0.8, c))), P('#c9566a', 8.6, 21, 19.4, 21, 18.4, 24.4, 9.6, 24.4), P('#c9566a', 8, 28, 12, 23, 14, 28.6))],
    laptop: [36, 23, () => (P('#c7ccd8', 5, 1, 32, 1, 34, 16, 3, 16), P('#38406e', 7, 3, 30, 3, 31.6, 14, 5.4, 14), P('#7fc2e6', 8, 4, 18, 4, 14, 13, 7, 13), text(20, 6, 8, 3, '#e8d0f0', 2.6), P('#e4e7ee', 3, 16, 34, 16, 36, 21, 1, 21), P('#8a90a6', 7, 17, 30, 17, 31, 19, 6, 19), R(1, 21, 35, 1.4, '#9aa0b2'))],
    ticketbox: [30, 21, () => (P('#c98a54', 2, 9, 28, 9, 27, 20, 3, 20), P('#a66a3c', 3, 14, 27.6, 14, 27, 20, 3, 20), [['#f7e3b4', 5, -0.16], ['#e98f86', 11, 0.06], ['#9fc7de', 17, -0.08], ['#f3d071', 22, 0.14]].forEach(([c, x, a]) => (g.save(), g.translate(x + 2, 8), g.rotate(a), R(-3, -7, 7, 10, c), R(-1.6, -4.6, 4, 1, '#8a6a6a'), g.restore())), P('#dba36c', 2, 9, 28, 9, 28, 12, 2, 12), R(11, 13.5, 8, 4, '#fff3da'))],
    cupholder: [21, 17, () => (P('#c69668', 2, 2, 19, 2, 16.6, 16, 4.4, 16), P('#a97749', 12, 2, 19, 2, 16.6, 16, 12, 16), E(10.4, 9, 4, 4, '#fff1dc'), E(10.4, 8.8, 1.8, 1.8, '#d5607a'), E(6, 13, 2, 1, '#8a5a38'))],
    pen: [27, 10, () => (P('#f4c52f', 1, 6, 20, 1, 21.6, 4, 2.6, 9), P('#d59c1d', 2, 8, 21, 3, 21.6, 4, 2.6, 9), P('#fff1c4', 20, 1, 25, 1.6, 21.6, 4), L('#5a4660', 1.4, 25, 1.6, 26, 1.4), L('#fff6d0', 1, 4, 4.6, 12, 2.6))],
    petal: [23, 27, () => (paper(23, 27, '#fffaf0'), R(3, 3, 17, 21, '#f3e6d4'), P('#f7a9bf', 11, 7, 15, 11, 14, 17, 11.5, 19, 9, 17, 8, 11), P('#fbd0dc', 11, 8, 12, 12, 11.4, 17, 9.6, 14, 9.4, 11), P('#f3e6d4', 10, 6, 12.6, 6, 11.4, 9), P('#dfe9ecb0', 3, 8, 20, 14, 20, 17, 3, 11))],
    picdiary: [23, 28, () => (paper(23, 28, '#f7dc8a'), R(3, 3, 17, 13, '#d6ecf4'), P('#4c86c6', 4, 8, 18, 8, 18, 13, 4, 13), R(5.6, 9, 3, 2.2, '#fff6e2'), R(10, 9, 3, 2.2, '#fff6e2'), R(14.4, 9, 2.6, 2.2, '#fff6e2'), E(7.4, 13.6, 1.5, 1.5, '#4a3a4e'), E(15, 13.6, 1.5, 1.5, '#4a3a4e'), E(18, 5, 1.6, 1.6, '#e8734e'), R(3, 18, 17, 7, '#fff9ea'), text(4.4, 19.4, 14, 2, '#8f7a86', 3))],
    shoes: [40, 19, () => [[14, 0], [0, 4]].forEach(([x, y]) => (P('#3f8fb8', x + 2, y + 3, x + 9, y + 2, x + 14, y + 7, x + 24, y + 9.4, x + 25, y + 13, x + 2, y + 13), P('#66b6d8', x + 3, y + 4, x + 8, y + 3, x + 12, y + 7, x + 4, y + 8), P('#fff3e4', x + 1.6, y + 11.4, x + 25.4, y + 11.4, x + 24.6, y + 14.6, x + 2, y + 14.6), L('#ffffff', 1, x + 11, y + 7, x + 14, y + 5), L('#ffffff', 1, x + 14, y + 8.4, x + 17, y + 6.4), P('#f29a3c', x + 6, y + 11, x + 13, y + 8.4, x + 15, y + 9.4, x + 9, y + 11.4)))],
    goggles: [30, 25, () => (L('#4c4a7c', 2.2, 4, 18, 15, 2, 26, 18), L('#6f6ca6', 1, 5, 15.6, 15, 1.6), P('#2f5fa6', 1, 16, 5, 13.4, 13, 14.4, 13.6, 20, 9, 23.6, 3, 22.4), P('#2f5fa6', 29, 16, 25, 13.4, 17, 14.4, 16.4, 20, 21, 23.6, 27, 22.4), R(13, 16.6, 4, 1.8, '#4c4a7c'), P('#8fd4ec', 3, 16.4, 6, 15, 11.6, 15.8, 11.8, 19.4, 8.6, 21.8, 4.4, 21), P('#8fd4ec', 27, 16.4, 24, 15, 18.4, 15.8, 18.2, 19.4, 21.4, 21.8, 25.6, 21), L('#f1fcff', 1.2, 5, 18.6, 8, 16.6), L('#f1fcff', 1.2, 20, 18.6, 23, 16.6))],
    guitar: [27, 63, () => (P('#6b4030', 11.8, 1, 16.4, 1, 17, 8, 11.2, 8), [2.6, 4.6, 6.4].forEach((y) => (R(9.8, y, 2, 1.2, '#efe2cc'), R(16.4, y, 2, 1.2, '#efe2cc'))), R(12.4, 8, 3.4, 27, '#8a5638'), E(14, 38, 8.4, 7.4, '#dc8d42'), E(14, 51.5, 11.4, 10.6, '#dc8d42'), E(12.4, 49.5, 7.6, 8, '#eeaa5c'), E(14, 43, 4, 4, '#4d2a26'), O('#f3d9a4', 1, 14, 43, 4.6), R(9.4, 53.4, 9.2, 2.2, '#6b4030'), L('#fff0d4', 0.7, 13, 8, 13, 54), L('#fff0d4', 0.7, 15.2, 8, 15.2, 54))],
    sash: [32, 28, () => (P('#fff6e2', 2, 2, 9, 2, 31, 20, 27, 27, 2, 8), P('#e4625c', 2, 3.6, 8, 3.6, 30, 21, 29, 23, 2, 5), P('#e4625c', 2, 7, 27, 26, 27.6, 25, 3, 6.6), P('#f7cf5c', 27, 20, 31, 20, 29, 27, 24, 25), [[9, 8], [13.6, 11.8], [18.2, 15.6]].forEach(([x, y]) => (g.save(), g.translate(x, y), g.rotate(0.7), R(0, -1, 3.2, 3.4, '#8c2d46'), g.restore())))],
    stampbook: [26, 23, () => (P('#3f8d72', 1, 3, 12.6, 5, 25, 3, 25, 21, 12.6, 23, 1, 21), P('#fff6e2', 2.4, 4, 12.4, 6, 12.4, 21, 2.4, 19.4), P('#f7ecd2', 13.4, 6, 23.6, 4, 23.6, 19.4, 13.4, 21), [[5, 8], [9.4, 9], [5, 13.4], [9.4, 14.4], [16.4, 9], [20.8, 8.2], [16.4, 14.4]].forEach(([x, y], i) => E(x, y, 1.8, 1.8, i % 2 ? '#d9583f' : '#e58a4e')), O('#c5ab8e', 0.9, 20.8, 13.6, 1.8))],
    eraser: [19, 13, () => (P('#fffaf2', 1, 6, 11, 3, 13, 8, 3, 12), P('#4c86c6', 7, 4, 15, 1.6, 17.6, 6.6, 9, 10), P('#356aa8', 8.4, 8.4, 17, 5.6, 17.6, 6.6, 9, 10), L('#fff6e2', 1, 9, 5.4, 15.4, 3.4), L('#c9b8b0', 0.8, 2, 8, 6, 11))],
    bankbook: [28, 20, () => (P('#2f8573', 1, 4, 23, 1, 27, 15, 5, 19), P('#4fae97', 2.6, 5, 22, 2.4, 23, 6, 3.6, 8.6), P('#fff6e2', 7, 11, 19, 9.2, 20, 12.6, 8, 14.6), E(21.6, 12, 2.2, 2.2, '#f3c653'), P('#fff3da', 5, 19, 27, 15, 27, 16.4, 5.4, 20))],
    ticket: [30, 21, () => (paper(30, 21, '#fffaf0'), R(1, 1, 28, 4.4, '#7a5aa0'), R(4, 8, 7, 9, '#c9d8ec'), E(7.5, 11, 2, 2, '#f2c3a4'), P('#4b4f86', 4, 17, 5, 14, 10, 14, 11, 17), text(14, 8, 12, 4, '#8f7a86', 2.6), O('#d9434f', 1, 22, 15, 3))],
    thermos: [17, 28, () => (R(3, 7, 11, 20, '#f2a0b0'), R(11, 7, 3, 20, '#d67d94'), R(2, 2, 13, 6, '#fff1de'), R(12, 2, 3, 6, '#e6d0b8'), E(8, 18, 3.4, 3, '#fffaf4'), E(6.6, 13.6, 1.1, 2.6, '#fffaf4'), E(9.6, 13.6, 1.1, 2.6, '#fffaf4'), E(7, 17.6, 0.6, 0.6, ink), E(9.2, 17.6, 0.6, 0.6, ink), R(3, 24, 11, 1.4, '#fff1de'))],
    bigbike: [63, 46, cycle('#3f7fb8', '#2e6496', true)],
    bike: [56, 42, cycle('#e4625c', '#b8434a', false)],
    nametag: [21, 31, () => (O('#4c86c6', 1.8, 10.5, 6, 5.4, 3, 6.4), L('#4c86c6', 1.8, 5.2, 6.6, 9.4, 14), L('#4c86c6', 1.8, 15.8, 6.6, 11.6, 14), R(8.8, 12.6, 3.4, 3, '#c9c2cf'), R(1.6, 15.4, 18, 14.6, '#fffaf0'), R(1.6, 15.4, 18, 4.4, '#e4625c'), L('#4b4f86', 1.4, 5, 24, 7, 27, 8.6, 23, 10, 27, 12, 24, 15.6, 26))],
    postcard: [30, 21, () => (paper(30, 21, '#fffaf0'), R(2.6, 2.6, 24.8, 15.8, '#8fd0ea'), P('#4a9ec0', 2.6, 11, 27.4, 11, 27.4, 18.4, 2.6, 18.4), P('#fff6e2', 9, 12, 11, 5, 15, 12), P('#f7e3b4', 12, 12, 16, 7, 20, 12), P('#e4625c', 8, 12.4, 21, 12.4, 19, 15, 10, 15), E(23, 6, 2, 2, '#ffe28a'), L('#dff4fb', 0.9, 5, 15.4, 9, 15.4))],
    shells: [19, 27, () => (R(5, 1, 9, 4, '#c98a54'), P('#d9eff2', 3, 7, 5, 4.6, 14, 4.6, 16, 7, 16, 26, 3, 26), P('#f3dca8', 3, 20, 16, 18.6, 16, 26, 3, 26), E(7, 18, 2.6, 2, '#f6b7a8'), E(11.6, 16.4, 2.4, 2, '#fff1de'), E(12, 20.6, 2.6, 1.8, '#d98f9c'), L('#d08478', 0.7, 7, 16.6, 7, 19.4), R(4.4, 7, 1.6, 12, '#ffffff'))],
    quilt: [48, 21, () => (P('#e98f86', 3, 8, 8, 3, 40, 3, 46, 9, 46, 20, 2, 20), P('#f7bfa8', 4, 8, 8, 4, 40, 4, 44, 8.6), P('#fff1de', 2, 12, 46, 12, 46, 14.6, 2, 14.6), [[9, 6.4], [19, 5.4], [29, 6.4], [39, 6], [14, 9.6], [24, 9.4], [35, 9.8]].forEach(([x, y]) => (E(x, y, 1.9, 1.5, '#fff6e2'), E(x, y, 0.8, 0.7, '#e8b43c'))), L('#c56a6a', 1, 3, 17.4, 45, 17.4))],
    readcard: [26, 30, () => (paper(26, 30, '#fff6e2'), R(1, 1, 24, 6, '#5aa3c8'), R(7, 3, 12, 1.6, '#fff6e2'), [0, 1, 2, 3].forEach((r) => [0, 1, 2, 3].forEach((c) => E(5.4 + c * 5, 10.8 + r * 4.8, 1.7, 1.7, ['#e4625c', '#f0a23f', '#5fa35a', '#a06bb8'][(r * 3 + c) % 4]))))],
    stageprize: [32, 25, () => (R(1, 1, 30, 23, '#b87b3c'), R(3, 3, 26, 19, '#fffaf0'), text(9, 6, 14, 1, '#7a4a3a'), text(7, 9.6, 18, 3, '#b9a39a', 2.6), E(24, 17.6, 3, 3, '#e4625c'), P('#e4625c', 22, 19, 21, 24, 24, 22, 27, 24, 26, 19), E(24, 17.6, 1.4, 1.4, '#ffe28a'))],
    passletter: [26, 32, () => (R(1, 1, 24, 30, '#35538c'), R(3, 3, 20, 26, '#fffaf0'), P('#e0a43c', 13, 5, 16, 7, 15, 11, 11, 11, 10, 7), text(7, 14, 12, 1, '#4b4f86'), text(6, 17.4, 14, 3, '#b9a39a', 2.8), R(16, 24, 4.6, 3.6, '#d9434f'))],
    faillet: [22, 28, () => (P('#dfe6ee', 2, 3, 19, 1, 21, 26, 4, 27.4), P('#b9c7d8', 2, 3, 19, 1, 19.6, 8, 2.6, 9.6), P('#8fa3bd', 6, 8, 6, 5, 10.6, 2.8, 15, 4, 15.4, 7), text(6, 12.6, 12, 4, '#93a0b4', 3.2), L('#c4cedb', 1, 11, 10, 12.4, 26))],
    carnation: [21, 29, () => (L('#4e8a4c', 1.8, 10.5, 28, 10.5, 14), P('#6fb268', 10, 22, 3.6, 16.6, 8.6, 25), P('#6fb268', 11, 24, 17.6, 18.6, 12, 26.6), P('#c92f43', 1, 6, 3.4, 3, 5.4, 4.6, 8, 1, 10.5, 3, 13, 1, 15.6, 4.6, 17.6, 3, 20, 6, 17.4, 11, 10.5, 14.6, 3.6, 11), P('#ee6a72', 4, 7.6, 7, 5, 10.5, 7, 14, 5, 17, 7.6, 14, 10.6, 10.5, 11.4, 7, 10.6), L('#a62440', 0.9, 8, 5, 9, 9.6), L('#a62440', 0.9, 13, 5, 12, 9.6), P('#5fa35a', 7.6, 12.6, 13.4, 12.6, 12, 17, 9, 17))],
    tomato: [28, 41, () => (P('#c4683e', 6, 28, 22, 28, 20, 40, 8, 40), R(5, 26, 18, 4, '#dd8455'), L('#a9814f', 1.6, 18, 27, 18, 3), L('#5c9a50', 1.8, 13, 27, 14.6, 17, 12.6, 9, 14, 4), [[8, 20, 0.4], [20, 17, -0.5], [7, 11, 0.5], [19, 8, -0.4], [13.4, 4, 0], [11, 24, 0.2], [21, 23, -0.3]].forEach(([x, y, a], i) => E(x, y, 5, 2.8, i % 2 ? '#6fb35c' : '#4f9249', a)), [[9.6, 15.6], [18.6, 13], [20.6, 20.4], [11, 21]].forEach(([x, y]) => (E(x, y, 2.4, 2.4, '#e2503e'), E(x - 0.7, y - 0.8, 0.8, 0.8, '#ffc0a4'))))],
    keyring: [18, 30, () => (O('#e0bd62', 2, 9, 5.4, 4), L('#b9964a', 1.6, 9, 9.6, 9, 14), P('#6fb6cf', 3, 20, 3.4, 13.4, 7, 16, 11, 16, 14.6, 13.4, 15, 20), E(9, 21.4, 6.6, 6.4, '#6fb6cf'), E(9, 23.6, 3.6, 2.6, '#fff6e2'), E(6.4, 20, 1, 1.2, ink), E(11.6, 20, 1, 1.2, ink), E(9, 22.6, 1, 0.8, '#d9717a'))],
    novel: [22, 27, () => note('#5a6fae', '#40528c', () => (text(9.4, 7.6, 6, 2, '#5b4a66', 2.2), L('#f3d071', 1, 9, 17, 16, 17), L('#f3d071', 1, 9, 20, 13.6, 20)))],
    comic: [22, 27, () => note('#f0a23f', '#cf7f27', () => (text(9.4, 7.6, 6, 1, '#5b4a66'), E(12.4, 18.6, 4, 3.8, '#fff6e2'), E(11, 18, 0.7, 0.9, ink), E(14, 18, 0.7, 0.9, ink), L(ink, 0.9, 10.4, 16, 12, 16.8), L(ink, 0.9, 14.6, 16, 13, 16.8), L('#d9434f', 0.9, 11, 21, 12.4, 20.4, 14, 21)))],
    robot: [25, 31, () => (L('#8d7a90', 1.2, 12.5, 5, 12.5, 1.6), E(12.5, 1.8, 1.4, 1.4, '#e4625c'), R(6, 5, 13, 9, '#c99a66'), R(6, 5, 13, 2, '#e0b684'), E(9.6, 9.6, 1.9, 1.9, '#fffaf0'), E(15.4, 9.6, 1.9, 1.9, '#fffaf0'), E(9.8, 9.8, 0.9, 0.9, ink), E(15.2, 9.8, 0.9, 0.9, ink), R(4, 14.6, 17, 11, '#b9864f'), R(4, 14.6, 17, 2, '#d9ac74'), R(8.6, 18, 8, 4.6, '#6f9fc0'), E(10.6, 20.2, 1, 1, '#f7cf5c'), E(14.4, 20.2, 1, 1, '#7de0a2'), L('#8d7a90', 2, 3.4, 17, 1.6, 22), L('#8d7a90', 2, 21.6, 17, 23.4, 22), E(8, 27.6, 2.8, 2.8, '#4a3a4e'), E(17, 27.6, 2.8, 2.8, '#4a3a4e'))],
    shellbox: [31, 18, () => (P('#fff3da', 2, 6, 29, 6, 29, 17, 2, 17), P('#d9b98c', 2, 6, 29, 6, 29, 8, 2, 8), P('#e9d3aa', 4, 2, 27, 2, 29, 6, 2, 6), [[7, 11.6], [15, 12.6], [23, 11.4]].forEach(([x, y]) => (E(x, y, 2.6, 3.4, '#b9753c'), E(x, y - 2, 1.7, 1.3, '#d99a5a'), L('#8a4f28', 0.8, x - 3.4, y - 1, x + 3.4, y - 1), L('#8a4f28', 0.8, x - 3, y + 1.6, x + 3, y + 1.6))))],
    familyphoto: [28, 23, () => (R(1, 1, 26, 20, '#8a5638'), R(3, 3, 22, 16, '#bfe0e6'), P('#4b4f86', 5, 19, 6, 13, 11, 13, 12, 19), P('#e98f86', 17, 19, 18, 13, 22, 13, 23.6, 19), P('#f7cf5c', 11, 19, 12, 15, 16.6, 15, 17.6, 19), E(8.6, 10, 2.6, 2.8, '#f6cfae'), E(20, 10, 2.6, 2.8, '#f6cfae'), E(14.3, 12.4, 2.4, 2.6, '#f6cfae'), P('#4a2c34', 6, 9, 7, 6.6, 10.6, 6.6, 11.2, 9), P('#6b4030', 17, 12, 17, 7.6, 20, 6, 23, 7.6, 23, 12, 22, 9), P('#4a2c34', 12, 11.4, 12.6, 9.4, 16, 9.4, 16.6, 11.4), P('#6b4030', 12, 21, 16, 21, 17, 22.4, 11, 22.4))],
    doll: [26, 29, () => (E(13, 21, 8, 7.4, '#b9804e'), E(13, 21.6, 4.8, 5, '#efcfa0'), E(5.6, 5, 3.2, 3.2, '#b9804e'), E(20.4, 5, 3.2, 3.2, '#b9804e'), E(5.6, 5, 1.6, 1.6, '#e8a8a0'), E(20.4, 5, 1.6, 1.6, '#e8a8a0'), E(13, 9.6, 8.6, 7.6, '#c9925c'), E(13, 12, 3.8, 2.8, '#f7e0b8'), E(9.4, 8.8, 1, 1.2, ink), E(16.6, 8.8, 1, 1.2, ink), E(13, 11, 1.3, 0.9, ink), P('#e4625c', 9, 16.6, 13, 18, 9, 20), P('#e4625c', 17, 16.6, 13, 18, 17, 20), E(6, 26, 3.4, 2.8, '#c9925c'), E(20, 26, 3.4, 2.8, '#c9925c'))],
    mug: [21, 17, () => (O('#f2a24a', 2.2, 15.4, 9.4, 4, -1.4, 1.5), P('#f7b45c', 2, 2, 15.4, 2, 14.6, 16, 3, 16), R(11.4, 3, 3.2, 12.6, '#dd8f38'), E(8.6, 2.8, 6.4, 1.6, '#fff1de'), E(8.6, 3.2, 5, 1, '#8a5638'), P('#fff6e2', 8, 12.4, 5, 9, 5.6, 7.2, 8, 8, 10.2, 7.2, 11, 9))],
    syrup: [23, 33, () => (R(5, 1, 13, 5, '#c9a45a'), R(5, 4, 13, 1.6, '#a07d3c'), P('#c9d68a', 2, 10, 5, 6, 18, 6, 21, 10, 21, 32, 2, 32), P('#9fae4e', 2, 14, 21, 14, 21, 32, 2, 32), [[6, 28], [11.6, 28.6], [17, 28], [8.6, 24], [14.6, 24]].forEach(([x, y]) => (E(x, y, 3, 2.8, '#6f8a34'), E(x - 0.8, y - 0.8, 1, 1, '#b6cc6a'))), R(6, 14.6, 11, 6.4, '#fffaf0'), text(7.6, 16.2, 7.6, 2, '#a24d48', 2.4), R(3.4, 9.6, 1.4, 20, '#eef4c4'))],
    lostumbrella: [20, 46, () => (L('#6b4030', 2.4, 10, 8, 10, 4, 12, 1.8, 14.6, 3.4), L('#5a4660', 2, 10, 38, 10, 45), P('#3f6a5c', 10, 8, 15.6, 14, 15, 33, 10, 41, 5, 33, 4.4, 14), P('#5f9682', 10, 8, 4.4, 14, 5, 33, 8, 38, 8.6, 14), P('#2c4f45', 11.6, 12, 13, 14, 12, 36, 10.6, 38), R(4, 25, 12, 2.4, '#f3d071'))],
    fourcut: [13, 34, () => (paper(13, 34, '#2f2740'), [0, 1, 2, 3].forEach((i) => (R(2.4, 2.6 + i * 7.2, 8.2, 6, ['#f7c9d2', '#cfe6f0', '#f9e3a8', '#d7e8c4'][i]), E(4.9, 6 + i * 7.2, 1.6, 1.7, '#f6cfae'), E(8.2, 6 + i * 7.2, 1.6, 1.7, '#f6cfae'), R(3.3, 3.8 + i * 7.2, 3.2, 1.3, i === 3 ? '#e4625c' : '#4a2c34'), R(6.7, 3.8 + i * 7.2, 3.2, 1.3, i === 3 ? '#5fa35a' : '#6b4030'))))],
    clock: [23, 24, () => (L('#5a4660', 2, 6, 20, 4, 23), L('#5a4660', 2, 17, 20, 19, 23), E(6, 3.6, 3.2, 2.6, '#d9583f', -0.5), E(17, 3.6, 3.2, 2.6, '#d9583f', 0.5), E(11.5, 12.6, 9.4, 9.4, '#e4735c'), E(11.5, 12.6, 7, 7, '#fffaf0'), L(ink, 1.3, 11.5, 12.6, 8, 11), L(ink, 1.1, 11.5, 12.6, 8.6, 16.6), E(11.5, 7.4, 0.6, 0.6, ink), E(16.8, 12.6, 0.6, 0.6, ink), E(6.2, 12.6, 0.6, 0.6, ink), E(11.5, 17.8, 0.6, 0.6, ink))],
  }
  // 동물. 자세는 walk0 walk1 sit sleep 이고 오른쪽을 본다. 늙으면 털빛이 바래고 앉거나 누워 있는 때가 는다.
  const coats = {
    cat: { grown: ['#8d90a6', '#6f7189', '#d9dae6'], old: ['#9b9caa', '#7f8092', '#e6e6ec'] },
    dog: { grown: ['#d99a55', '#b87a3e', '#fbe6c4'], old: ['#dbab74', '#bf8e58', '#fff6e6'] },
  }
  const beast = (kind, look, pose) => () => {
    const [c, dark, pale] = coats[kind][look === 'old' ? 'old' : 'grown'],
      dog = kind === 'dog'
    const face = (x, y, shut) => {
      if (dog) {
        E(x, y, 6.6, 5.8, c)
        P(dark, x - 6, y - 4.6, x - 2, y - 5.4, x - 3, y + 3.6, x - 6.6, y + 3)
        if (look === 'old') E(x + 2.4, y - 1, 3.6, 3.6, pale)
        E(x + 4.4, y + 1.8, 4.2, 2.8, pale)
        E(x + 7.8, y + 0.6, 1.4, 1.2, ink)
      } else {
        P(c, x - 5.6, y - 2, x - 5, y - 8.4, x - 0.6, y - 5)
        P(c, x + 0.8, y - 5, x + 5, y - 8.4, x + 5.8, y - 2)
        P('#e8a8a0', x - 4.4, y - 4, x - 4.2, y - 6.6, x - 2, y - 5)
        P('#e8a8a0', x + 2.2, y - 5, x + 4.2, y - 6.6, x + 4.6, y - 4)
        E(x, y, 6.4, 5.4, c)
        E(x + 1, y + 2.4, 3, 2, pale)
        E(x + 1.4, y + 1.2, 0.9, 0.7, '#d9717a')
      }
      const ex = dog ? x + 1.4 : x - 1.6,
        far = dog ? null : x + 4
      if (shut) {
        L(ink, 1, ex - 1.2, y - 0.6, ex + 1.2, y - 0.6)
        if (far) L(ink, 1, far - 1, y - 0.6, far + 1, y - 0.6)
      } else {
        E(ex, y - 0.8, 1.1, 1.4, ink)
        if (far) E(far, y - 0.8, 1, 1.4, ink)
      }
    }
    if (pose === 'sleep') {
      const thigh = dog ? '#cb8c48' : '#7f829a'
      E(17, 16, 13, 7.4, c)
      E(15, 12.6, 9, 3.2, dog ? '#e7b272' : '#a5a8bb')
      if (!dog) [12, 17].forEach((x) => L(dark, 1.4, x, 9.6, x + 1, 13))
      E(9.4, 17.6, 5.6, 5, thigh)
      E(9, 16.4, 3.6, 2.6, c)
      R(9, 21, 6.4, 2.4, pale)
      L(dark, 3, 5, 18, 3.4, 21.6, 9, 23.6, 15, 23.8)
      R(23, 21, 9, 2.6, pale)
      return face(28, 16, true)
    }
    if (pose === 'sit') {
      L(dark, 3, 8, 25, 3.4, 22, 4, 16)
      E(15, 22, 8.6, 8, c)
      P(c, 11, 24, 14, 11, 23, 12, 23, 29, 11, 29)
      E(20, 20, 3, 6, pale)
      R(16, 27, 9, 2.6, pale)
      if (!dog) [14, 18].forEach((y) => L(dark, 1.4, 11.6, y, 15, y + 1))
      if (dog) R(16, 13.6, 8, 2, '#4c86c6')
      return face(21, 9, false)
    }
    const step = pose === 'walk1' ? 2 : -2
    for (const [x, d, shade] of [[10, -step, dark], [24, step, dark], [13, step, c], [27, -step, c]]) L(shade, 3.4, x, 19, x + d, 26.4)
    L(dog ? c : dark, 3, 6, 15, 2.6, dog ? 8 : 10, dog ? 3.6 : 1.8, dog ? 5 : 5)
    E(18, 16.4, 13, 6, c)
    E(18, 19.4, 10, 2.4, pale)
    if (!dog) [12, 17, 22].forEach((x) => L(dark, 1.4, x, 11.4, x + 0.6, 15))
    if (dog) L('#4c86c6', 2, 27, 11, 29, 18)
    face(31, 10.6, false)
  }
  // 거북이와 햄스터는 어항과 우리째 놓인다. 안에서 움직이는 몸은 따로 그린다.
  const cages = {
    turtle: [48, 34, () => (R(2, 4, 44, 26, '#bfe3ea'), R(2, 11, 44, 19, '#74bccb'), R(2, 26, 44, 4, '#d9c08c'), P('#8a7a86', 28, 26, 31, 15, 41, 14, 45, 26), P('#a99aa6', 30, 17, 32, 14.4, 41, 13.6, 40, 17), L('#5c9a50', 1.6, 6, 27, 7, 16), L('#6fb35c', 1.6, 9, 27, 8.6, 19), R(1, 2, 46, 2.4, '#6b5870'), R(1, 30, 46, 3, '#6b4030'), R(4, 6, 2, 18, '#e6f8fa'))],
    hamster: [40, 32, () => (R(2, 5, 36, 23, '#fff3da'), O('#e58a4e', 1.8, 28, 16, 7), O('#f3c08a', 1, 28, 16, 4), R(2, 23, 36, 5, '#e2bd84'), P('#7cc3d8', 4, 23, 4, 16, 9, 12, 14, 16, 14, 23), E(9, 20, 2.6, 3, '#3c5f78'), R(1, 28, 38, 3, '#5a86b4'), [6, 11, 16, 21, 26, 31, 36].forEach((x) => R(x, 5, 0.9, 23, '#b9aab8')), R(1, 2.6, 38, 3, '#5a86b4'))],
  }
  const small = {
    turtle: [18, 12, (look) => (E(15, 6.6, 2.8, 2.2, '#8fbf62'), E(16, 6, 0.7, 0.8, ink), E(4, 9.8, 2.4, 1.4, '#7bab52'), E(12, 9.8, 2.4, 1.4, '#7bab52'), E(8, 6.6, 6.6, 4.6, look === 'young' ? '#5c9a50' : '#4c7f47'), E(7, 5.4, 4, 2.4, '#86b868'), L('#3c6a3c', 0.9, 5, 3.4, 6, 9), L('#3c6a3c', 0.9, 10, 3.4, 9.6, 9))],
    hamster: [15, 12, (look) => (E(3.6, 3, 1.6, 1.6, '#d99a72'), E(9.6, 2.8, 1.6, 1.6, '#d99a72'), E(6.8, 7, 6, 4.6, look === 'old' ? '#ecd0a8' : '#e6ae6c'), E(8.6, 8.4, 3.6, 2.8, '#fff6e6'), E(9.8, 6, 0.8, 1, ink), E(12.4, 7.4, 0.8, 0.6, '#d9717a'), E(5, 11, 1.4, 0.7, '#e8a8a0'), E(9.6, 11, 1.4, 0.7, '#e8a8a0'))],
  }

  // 그린 것을 도트로 바꾼다. 왼쪽 위는 밝히고 오른쪽 아래는 어둡게 한 뒤 짙은 자주색 테두리를 두른다.
  const made = {}
  function dotted(key, w, h, work) {
    if (made[key]) return made[key]
    const four = document.createElement('canvas'),
      c = document.createElement('canvas')
    four.width = (w + 2) * 4
    four.height = (h + 2) * 4
    g = four.getContext('2d')
    g.scale(4, 4)
    g.translate(1, 1)
    work()
    g = null
    c.width = w + 2
    c.height = h + 2
    const pen = c.getContext('2d', { willReadFrequently: true })
    pen.imageSmoothingQuality = 'high'
    pen.drawImage(four, 0, 0, c.width, c.height)
    const img = pen.getImageData(0, 0, c.width, c.height),
      d = img.data,
      on = new Uint8Array(c.width * c.height)
    for (let i = 0; i < on.length; i++) on[i] = d[i * 4 + 3] > 118 ? 1 : 0
    const at = (x, y) => (x < 0 || y < 0 || x >= c.width || y >= c.height ? 0 : on[y * c.width + x])
    const out = pen.createImageData(c.width, c.height),
      o = out.data
    for (let y = 0; y < c.height; y++)
      for (let x = 0; x < c.width; x++) {
        const i = (y * c.width + x) * 4
        if (at(x, y)) {
          const lit = !at(x, y - 1) || !at(x - 1, y) ? 1.12 : !at(x, y + 1) || !at(x + 1, y) ? 0.78 : 1
          // 빛은 따뜻하고 그늘은 자줏빛이다. 아이 방과 거실 그림의 물건들과 같은 결이다.
          const warm = lit > 1 ? [8, 4, -4] : lit < 1 ? [2, -6, 6] : [0, 0, 0]
          for (let k = 0; k < 3; k++) o[i + k] = Math.max(0, Math.min(255, d[i + k] * lit + warm[k]))
          o[i + 3] = 255
        } else if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) {
          o[i] = 0x35
          o[i + 1] = 0x20
          o[i + 2] = 0x3b
          o[i + 3] = 255
        }
      }
    pen.putImageData(out, 0, 0)
    return (made[key] = c)
  }

  // ── 진짜 그림 ──
  const listed = (name) => typeof extraArt !== 'undefined' && extraArt.includes(name) && (typeof packedArt === 'undefined' || !!packedArt[name])
  const sheets = {}
  function sheet(name) {
    if (!listed(name)) return null
    if (!sheets[name]) {
      sheets[name] = new Image()
      sheets[name].src = typeof packedArt === 'undefined' ? 'assets/' + name + '.webp' : packedArt[name]
      sheets[name].onload = () => dispatchEvent(new Event('thingsin'))
    }
    return sheets[name].naturalWidth ? sheets[name] : null
  }
  // 물건 한 장은 8칸 3줄, 동물 한 장은 4칸 6줄이다. 칸 순서는 thingList 의 순서와 같다.
  const petRows = ['cat', 'cat:old', 'dog', 'dog:old', 'turtle', 'hamster'],
    petCols = ['walk0', 'walk1', 'sit', 'sleep']
  // 도트 크기로 [그림, 자를 자리 x, y, w, h, 놓일 너비, 높이]
  function thingArt(id) {
    const n = thingList.findIndex((t) => t.id === id),
      [w, h] = draws[id] || [24, 24]
    const real = sheet(n < 24 ? 'things1' : 'things2')
    if (real) {
      const c = real.width / 8,
        at = n % 24,
        big = Math.max(w, h) * 1.2
      return [real, (at % 8) * c, Math.floor(at / 8) * c, c, c, big, big]
    }
    if (!draws[id]) return null
    const pic = dotted(id, w, h, draws[id][2])
    return [pic, 0, 0, pic.width, pic.height, pic.width, pic.height]
  }
  function petArt(pet, pose) {
    const real = sheet('pets')
    if (real) {
      const row = petRows.indexOf(pet.kind + (pet.look === 'old' && petRows.includes(pet.kind + ':old') ? ':old' : '')),
        c = real.width / 4,
        big = small[pet.kind] ? 22 : 46
      return [real, petCols.indexOf(pose) * c, row * c, c, c, big, big]
    }
    if (small[pet.kind]) {
      const [w, h, work] = small[pet.kind],
        pic = dotted(pet.kind + pet.look, w, h, () => work(pet.look))
      return [pic, 0, 0, pic.width, pic.height, pic.width, pic.height]
    }
    const pic = dotted(pet.kind + pet.look + pose, 40, 30, beast(pet.kind, pet.look, pose))
    return [pic, 0, 0, pic.width, pic.height, pic.width, pic.height]
  }
  // 넷째 칸은 거북이와 햄스터에게는 자는 모습이 아니라 빈 어항과 빈 우리다.
  const cageArt = (kind) => {
    const real = sheet('pets')
    if (real) {
      const c = real.width / 4
      return [real, 3 * c, petRows.indexOf(kind) * c, c, c, 52, 52]
    }
    const pic = dotted('cage' + kind, ...cages[kind])
    return [pic, 0, 0, pic.width, pic.height, pic.width, pic.height]
  }

  // ── 놓일 자리. 배경 한 칸(557x313) 안의 [가운데 x, 바닥 y] ──
  const spots = {
    room: { hook: [330, 206], sill: [246, 152], shelf: [106, 256], bed: [172, 236], desk: [521, 197], floor: [330, 304], lean: [291, 268] },
    living: { case: [110, 39, 0.8], coffee: [168, 263], dining: [441, 199], glass: [292, 250], pot: [218, 250] },
  }
  // 방 그림마다 벽의 빈 데가 다르다. [x, 아래 y]
  const walls = { 1: [133, 146], 2: [110, 60], 4: [122, 90], 5: [135, 78], 6: [95, 92], 7: [95, 92], 8: [95, 92] }
  const cageAt = { turtle: [352, 252], hamster: [104, 256] }
  // 그림 칸에서 쓸 수 있는 자리. 배경에 이미 다른 물건이 있는 데는 뺀다.
  function openIn(scene) {
    const room = scene.room
    let open = homeThings.slotsIn[room]
    if (room === 'room' && !walls[scene.cell]) open = open.filter((x) => x !== 'wall')
    if (scene.winter) open = open.filter((x) => x !== 'coffee')
    // 여름에는 유리문 앞에 선풍기가 있어서 어항을 자전거 자리에 둔다.
    if (scene.fan && scene.pet?.kind === 'turtle') open = open.filter((x) => x !== 'glass')
    if (scene.pet?.kind === 'hamster' && room === 'room') open = open.filter((x) => x !== 'shelf')
    return open
  }
  const whereIs = (scene, slot) => (slot === 'wall' ? walls[scene.cell] : scene.fan && slot === 'glass' ? [264, 250] : spots[scene.room][slot])
  const shades = { room: '#d9c3ea', lamp: '#c4a9c9' }

  // 한 장면에 놓을 것 [{ id, art, x, y, w, h }]. 자리는 배경 칸의 크기로 돌려준다.
  function lay(s, scene) {
    const pet = homeThings.petOf(s),
      full = { ...scene, pet },
      out = homeThings.set(s, scene.room, openIn(full)).map(({ id, slot }) => ({ id, slot, art: thingArt(id), at: whereIs(full, slot) }))
    if (pet && cages[pet.kind] && (pet.kind === 'turtle' ? 'living' : 'room') === scene.room) out.push({ pet: pet.kind, art: cageArt(pet.kind), at: scene.fan ? [270, 252] : cageAt[pet.kind] })
    return out
      .filter((o) => o.art && o.at)
      .map((o) => {
        // 책장 꼭대기는 천장이 가까워 조금 작게 놓는다.
        const k = 1.5 * (o.at[2] || 1),
          w = o.art[5] * k,
          h = o.art[6] * k
        return { ...o, w, h, x: o.at[0] - w / 2, y: o.at[1] - h }
      })
  }

  // ── 무대 ──
  let cloth = null
  // 밤에는 방의 빛깔을 물건에도 입힌다.
  function shaded(art, tint) {
    if (!tint) return art
    const key = art[0]
    cloth ||= new WeakMap()
    const bag = cloth.get(key) || cloth.set(key, {}).get(key),
      name = tint + art[1] + '/' + art[2]
    if (!bag[name]) {
      const c = document.createElement('canvas')
      c.width = art[3]
      c.height = art[4]
      const p = c.getContext('2d')
      p.drawImage(art[0], art[1], art[2], art[3], art[4], 0, 0, art[3], art[4])
      p.globalCompositeOperation = 'multiply'
      p.fillStyle = tint
      p.fillRect(0, 0, c.width, c.height)
      p.globalCompositeOperation = 'destination-in'
      p.drawImage(art[0], art[1], art[2], art[3], art[4], 0, 0, art[3], art[4])
      bag[name] = c
    }
    return [bag[name], 0, 0, art[3], art[4], art[5], art[6]]
  }
  // spot 은 art.js 가 고른 그림 칸이다. 아이 방과 거실이 아니면 null.
  function sceneOf(spot, night) {
    // art.js 의 칸 번호는 0부터다.
    const cell = spot.cell + 1
    if (spot.sheet === 'rooms' && cell < 9) return { room: 'room', cell, tint: shades.room }
    if (spot.sheet === 'house' && cell < 5) return { room: 'living', cell, winter: cell === 3, tint: cell === 4 || night ? shades.lamp : '' }
    if (spot.sheet === 'daily' && cell === 1) return { room: 'living', cell, fan: true, tint: night ? shades.lamp : '' }
    return null
  }
  // put 은 배경과 같은 확대와 밀기를 건 다음에 부른다. 1 은 배경 칸(557)의 한 칸이다.
  // near 가 참이면 사람 앞에 앉은 동물만 그린다.
  function stage(pen, { s, spot, night, now, still, unit, near, sight, busy, close, turn = s.turn }) {
    // 지난날의 장면에는 놓지 않는다. 그때는 없던 물건이다.
    if (!homeThings.rows || turn !== s.turn) return
    const scene = sceneOf(spot, night)
    if (!scene) return
    const wasSmooth = pen.imageSmoothingEnabled
    const put = (art, x, y, w, h, flip) => {
      const a = shaded(art, scene.tint)
      pen.imageSmoothingEnabled = !!art[0].src
      pen.save()
      pen.translate(Math.round((x + (flip ? w : 0)) * unit), Math.round(y * unit))
      if (flip) pen.scale(-1, 1)
      pen.drawImage(a[0], a[1], a[2], a[3], a[4], 0, 0, Math.round(w * unit), Math.round(h * unit))
      pen.restore()
    }
    const pet = homeThings.petOf(s),
      front = !!pet && close && !cages[pet.kind]
    if (near && !front) return
    const things = lay(s, scene)
    for (const o of near ? [] : things) {
      if (o.slot !== 'wall' && o.slot !== 'hook') shadow(pen, o, unit)
      put(o.art, o.x, o.y, o.w, o.h)
    }
    if (pet && front === near) drawPet(pen, put, { pet, scene, now, still, unit, front, sight, busy, cage: things.find((o) => o.pet) })
    pen.imageSmoothingEnabled = wasSmooth
  }
  function shadow(pen, o, unit) {
    pen.fillStyle = '#2f1c3638'
    pen.beginPath()
    pen.ellipse((o.x + o.w / 2 + 2) * unit, (o.y + o.h - 1) * unit, o.w * 0.5 * unit, 3.4 * unit, 0, 0, 7)
    pen.fill()
  }
  // 고양이와 강아지는 바닥을 걷다가 앉고 눕는다. 한 사람이면 그 오른쪽 바닥에 있고,
  // 상반신 둘이 화면을 채우면 그 앞에 앉는다.
  function drawPet(pen, put, { pet, scene, now, still, unit, front, sight, busy, cage }) {
    const t = still ? 5200 : now
    if (cage) {
      const art = petArt(pet, 'walk' + (Math.floor(t / (pet.kind === 'turtle' ? 700 : 180)) % 2)),
        w = art[5] * 1.5,
        h = art[6] * 1.5,
        slow = pet.kind === 'turtle' ? 26000 : 9000,
        k = (t % slow) / slow,
        go = k < 0.5 ? k * 2 : 2 - k * 2,
        hop = pet.kind === 'hamster' ? Math.abs(Math.sin(t / 130)) * (go > 0.05 && go < 0.95 ? 1.5 : 0) : 0
      return put(art, cage.x + 6 + (cage.w - w - 12) * go, cage.y + cage.h - h - 7 - hop, w, h, k >= 0.5)
    }
    if (cages[pet.kind]) return
    const edge = Math.max(0, ...busy.map((b) => b[1])),
      // 그림이 낮게 잘린 화면에서는 보이는 바닥까지 올라온다.
      ground = Math.min(303, sight.floor - 2),
      gap = [...busy].sort((a, b) => a[0] - b[0]),
      // 앞에 앉을 때는 오른쪽 두 사람의 사이다. 왼쪽 아래에는 자동 플레이 단추가 있다.
      seat = front && (gap.at(-2)[1] + gap.at(-1)[0]) / 2,
      from = front ? seat : limit(edge + 34, scene.room === 'room' ? 300 : 250, sight.to - 40),
      to = front ? seat : limit(from + 60, 400, sight.to - 30),
      old = pet.look === 'old',
      round = old ? 21000 : 15000,
      k = (t % round) / round,
      walk = old ? 0.12 : 0.22
    // 걸어가서 앉고, 돌아와서 잔다. 사람 앞에서는 걷지 않는다.
    let x = to,
      pose = 'sit',
      flip = true
    if (from === to) [pose, flip] = k < 0.6 ? ['sit', k > 0.3] : ['sleep', false]
    else if (k < walk) [x, pose, flip] = [from + (to - from) * (k / walk), 'walk' + (Math.floor(t / (old ? 260 : 170)) % 2), false]
    else if (k < 0.45) flip = k > 0.32
    else if (k < 0.45 + walk) [x, pose] = [to - (to - from) * ((k - 0.45) / walk), 'walk' + (Math.floor(t / (old ? 260 : 170)) % 2)]
    else [x, pose, flip] = [from, 'sleep', false]
    const art = petArt(pet, pose),
      size = (pet.look === 'young' && pet.kind === 'cat' ? 1.3 : 1.6) * (front ? 1.3 : 1),
      w = art[5] * size,
      h = art[6] * size,
      // 자는 동안 등이 오르내린다.
      puff = pose === 'sleep' && !still ? Math.round(Math.sin(t / 700) + 1) * 0.5 : 0
    shadow(pen, { x: x - w / 2, y: ground + 1 - h, w, h }, unit)
    put(art, x - w / 2, ground - h - puff, w, h + puff, flip)
  }

  // ── 화면 조각 ──
  const urls = {}
  // 작은 그림 한 장. 진짜 그림이면 칸을 오려서, 임시 그림이면 도트 그대로 키운다.
  function thumb(id, size, pet = '') {
    const art = pet ? petArt({ kind: pet, look: 'grown' }, 'sit') : thingArt(id)
    if (!art) return ''
    const key = (pet || id) + art[0].width
    if (!urls[key]) {
      const c = document.createElement('canvas')
      c.width = art[3]
      c.height = art[4]
      c.getContext('2d').drawImage(art[0], art[1], art[2], art[3], art[4], 0, 0, art[3], art[4])
      try {
        urls[key] = c.toDataURL()
      } catch {
        return ''
      }
    }
    const k = Math.min(size / art[5], size / art[6]),
      dots = !art[0].src
    // 도트는 정수배로 키워야 고르게 보인다.
    const by = dots && k >= 1 ? Math.floor(k * 2) / 2 : k
    return `<img class="th-pic${dots && by >= 1 ? ' dots' : ''}" src="${urls[key]}" width="${Math.round(art[5] * by)}" height="${Math.round(art[6] * by)}" alt="" />`
  }
  const stamp = (got) =>
    `<div class="th-stamp"><i>${thumb(got.id, 44, got.pet)}</i><span><small>${got.pet ? '새 식구가 생겼어요' : '집에 놓았어요'}</small><b>${got.name}</b></span></div>`
  const chip = (got) =>
    `<p class="fl-extra th-chip"><i>${thumb(got.id, 40, got.pet)}</i><span><b>${got.name}</b><small>${got.pet ? '오늘부터 같이 살아요.' : '집에 놓았어요. 수첩의 물건 갈피에 있어요.'}</small></span></p>`

  // ── 수첩의 물건 갈피 ──
  let looking = { room: 'room', id: '' }
  const photoOf = (s, room) => {
    const y = Math.floor(s.turn / 12),
      m = ((s.turn + 2) % 12) + 1
    if (room === 'room') return { room, sheet: 'rooms', cell: y >= 10 ? 8 : (s.family.girl ? 1 : 4) + (y < 4 ? 0 : y < 7 ? 1 : 2) }
    return m === 12 || m < 3 ? { room, sheet: 'house', cell: 3, winter: true } : { room, sheet: 'house', cell: m > 8 ? 2 : 1 }
  }
  const when = (turn) => `${grades[Math.floor(turn / 12)]} ${((turn + 2) % 12) + 1}월`
  function picture(s, room) {
    const scene = photoOf(s, room),
      laid = lay(s, scene),
      pet = homeThings.petOf(s),
      free = pet && !cages[pet.kind]
    const src = typeof packedArt === 'undefined' ? `assets/${scene.sheet}.webp` : packedArt[scene.sheet]
    const pos = `${((scene.cell - 1) % 3) * 50}% ${Math.floor((scene.cell - 1) / 3) * 50}%`
    const at = (o) => `left:${((o.x / 557) * 100).toFixed(2)}%;top:${((o.y / 313) * 100).toFixed(2)}%;width:${((o.w / 557) * 100).toFixed(2)}%;height:${((o.h / 313) * 100).toFixed(2)}%`
    // 그림은 제 크기로 두고 누르는 단추만 44px 밑으로 안 줄어들게 한다. 방 가장자리에서도 단추가 잘리지 않는다.
    const hit = (o) => {
      const mid = (n, all) => `clamp(22px, ${((n / all) * 100).toFixed(2)}%, calc(100% - 22px))`,
        size = (n, all) => `max(44px, ${((n / all) * 100).toFixed(2)}%)`
      return `left:${mid(o.x + o.w / 2, 557)};top:${mid(o.y + o.h / 2, 313)};width:${size(o.w, 557)};height:${size(o.h, 313)}`
    }
    const spot = (o, id, name) =>
      `<button type="button" class="th-spot" data-th="see:${id}" aria-pressed="${looking.id === id}" aria-label="${name}" style="${hit(o)}"></button>` +
      `<img src="${urlOf(o)}" class="th-thing${o.art[0].src ? '' : ' dots'}" style="${at(o)}" alt="" />`
    const pics = laid.map((o) => (o.pet ? spot(o, 'pet', pet.name) : spot(o, o.id, homeThings.byId(o.id).name)))
    if (free && room === 'living') {
      const art = petArt(pet, pet.look === 'old' ? 'sleep' : 'sit'),
        w = art[5] * 1.6,
        h = art[6] * 1.6
      pics.push(spot({ x: 330 - w / 2, y: 303 - h, w, h, art, pet: pet.kind + pet.look }, 'pet', pet.name))
    }
    return `<div class="th-room" style="background-image:url(${src});background-position:${pos}">${pics.join('')}</div>`
  }
  function urlOf(o) {
    thumb(o.id, 40)
    const key = 'raw' + (o.pet || o.id) + o.art[0].width
    if (!urls[key]) {
      const c = document.createElement('canvas')
      c.width = o.art[3]
      c.height = o.art[4]
      c.getContext('2d').drawImage(o.art[0], o.art[1], o.art[2], o.art[3], o.art[4], 0, 0, o.art[3], o.art[4])
      try {
        urls[key] = c.toDataURL()
      } catch {
        return ''
      }
    }
    return urls[key]
  }
  function told(s, shown) {
    const pet = homeThings.petOf(s)
    if (looking.id === 'pet' && pet)
      return `<div class="th-told"><b>${pet.word} ${pet.name}</b><small>${when(pet.turn)}부터 같이 살아요. ${pet.age < 12 ? '' : `지금 ${Math.floor(pet.age / 12)}살이고 `}한 달에 ${homeThings.petCost(s)}만 원이 들어요.</small><p>${pet.say}</p></div>`
    const row = homeThings.rows(s).find((r) => r.id === looking.id)
    if (!row) return `<div class="th-told none"><p>${shown ? '그림 속 물건을 누르면 언제 누가 왜 가져왔는지 나와요.' : '이 방에는 아직 놓인 물건이 없어요.'}</p></div>`
    const inside = ['room', 'living'].some((room) => lay(s, photoOf(s, room)).some((o) => o.id === row.id))
    return (
      `<div class="th-told"><b>${row.name}</b><small>${when(row.turn)}에 생겼어요</small><p>${row.say}</p>` +
      (inside ? '' : `<button type="button" class="th-out" data-th="out:${row.id}">꺼내 놓기</button>`) +
      '</div>'
    )
  }
  function page(s) {
    const rows = homeThings.rows(s),
      pet = homeThings.petOf(s)
    if (!rows.length && !pet) return '<p class="fp-soft">아직 집에 남은 물건이 없어요. 이야기에서 고른 일이 물건이 되면 여기에 놓여요.</p>'
    const names = { room: tell(s, '{아이} 방'), living: '거실' }
    const out = new Set(['room', 'living'].flatMap((room) => lay(s, photoOf(s, room)).map((o) => o.id)))
    const kept = rows.filter((r) => !out.has(r.id))
    return (
      `<div class="th-page"><div class="th-tabs" role="group" aria-label="방">${Object.entries(names)
        .map(([k, name]) => `<button type="button" data-th="room:${k}" aria-pressed="${looking.room === k}">${name}</button>`)
        .join('')}</div>` +
      picture(s, looking.room) +
      told(s, lay(s, photoOf(s, looking.room)).length > 0) +
      (kept.length
        ? `<h3>서랍에 넣어 둔 것</h3><ul class="th-kept">${kept
            .map((r) => `<li><button type="button" data-th="see:${r.id}" aria-pressed="${looking.id === r.id}"><i>${thumb(r.id, 38)}</i><span>${r.name}</span></button></li>`)
            .join('')}</ul>`
        : '') +
      '</div>'
    )
  }
  // 갈피는 스스로 듣는다. 화면이 바뀌어도 살아 있는 판 안에 있다.
  if (typeof document !== 'undefined')
    document.addEventListener('click', (e) => {
      const b = e.target.closest?.('[data-th]')
      if (!b || typeof s === 'undefined' || !s) return
      const [what, id] = b.dataset.th.split(':')
      if (what === 'room') looking = { room: id, id: '' }
      if (what === 'see') looking = { ...looking, id: looking.id === id ? '' : id }
      if (what === 'out' && homeThings.pin(s, id)) {
        looking = { room: homeThings.roomOf(homeThings.rows(s).find((r) => r.id === id)), id }
        if (typeof save === 'function') save()
      }
      if (typeof sfx === 'function') sfx('tap')
      const home = b.closest('.th-page')
      if (home) home.outerHTML = page(s)
      if (what === 'out') document.querySelector('.th-page')?.scrollIntoView({ block: 'nearest' })
    })
  return { stage, page, stamp, chip, thumb, lay, photoOf, draws, petArt, cageArt }
})()
