export function poly(g, color, ...p) {
  g.beginPath();
  g.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.closePath();
  g.fillStyle = color;
  g.fill();
}
export function line(g, color, width, ...p) {
  g.beginPath();
  g.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.lineWidth = width;
  g.strokeStyle = color;
  g.stroke();
}
