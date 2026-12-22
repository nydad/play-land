// 4단계 놀이기구 패드 그림(문어 · 산갈치). 고래 그림은 whale.js의 것을 같이 쓴다. 등록은 src/land.js가 한다
export const PARK_ICONS = {
  // 문어: 둥근 머리와 말린 다리 넷
  octo: (g, kit) => {
    g.beginPath();
    g.ellipse(0, -12, 24, 26, 0, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 9;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 7, 8);
      g.quadraticCurveTo(s * 8, 32, s * 20, 38);
      g.stroke();
      g.beginPath();
      g.moveTo(s * 17, 4);
      g.quadraticCurveTo(s * 26, 24, s * 42, 20);
      g.stroke();
    }
    if (kit && kit.dark) {
      g.fillStyle = kit.dark;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.arc(s * 9, -10, 4, 0, Math.PI * 2);
        g.fill();
      }
    }
  },
  // 산갈치: 물결치는 긴 몸과 머리 위 볏
  ribbon: (g, kit) => {
    g.lineWidth = 14;
    g.beginPath();
    g.moveTo(-42, 22);
    g.bezierCurveTo(-22, -26, -8, 44, 14, 6);
    g.quadraticCurveTo(20, -6, 28, -10);
    g.stroke();
    g.beginPath();
    g.ellipse(32, -12, 13, 10, -0.4, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 6;
    for (const [x, y] of [[14, -38], [28, -42]]) {
      g.beginPath();
      g.moveTo(26, -20);
      g.lineTo(x, y);
      g.stroke();
    }
    if (kit && kit.dark) {
      g.fillStyle = kit.dark;
      g.beginPath();
      g.arc(36, -14, 3.5, 0, Math.PI * 2);
      g.fill();
    }
  },
};
