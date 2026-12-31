// 5.0.0 the one place the phone is shaken (docs/V5-DIRECTION.md F9): the old HUD and the v5 screens both call buzz(). A single number keeps the old rule
// (one every 100 ms at most); a pattern belongs to a rare moment, so it may cut in on a shorter one. Reduced motion halves it. Nothing is said by the
// vibration alone.
export const BUZZ = Object.freeze({ tap: 10, evolve: 25, finale: [20, 60, 55], reso: 18, doorstep: [15, 40, 35], boss: [30, 90, 30, 90, 60], bell: [50, 70, 50], roll: [40, 30, 70], hit: 30, down: [60, 50, 90] });
const length = p => [p].flat().reduce((n, v) => n + v, 0);
let last = -1e9, running = 0;
export function buzz(pattern, on, half = false, now = performance.now()) {
  const many = Array.isArray(pattern), long = length(pattern);
  // Before the first touch the browser refuses to vibrate (a bot run, a skill the bot used).
  if (!on || document.hidden || navigator.userActivation?.hasBeenActive === false) return false;
  if (many ? now - last < running && long <= running : now - last < 100 || now - last < running) return false;
  last = now; running = many ? long : 0;
  try { navigator.vibrate?.(half ? [pattern].flat().map((v, i) => i % 2 ? v : Math.ceil(v / 2)) : pattern); } catch { /* a browser without it */ }
  return true;
}
