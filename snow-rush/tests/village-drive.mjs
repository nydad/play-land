// Browser demos and regression tests both steer *only* with normal inputs.
// driveJourney supplies a world-space vector; the caller advances the clock.
export function driveJourney(j, dt = 1 / 60, keyboard = false, detour = null) {
  const p = j.me,
    v = j.village;
  if (j.aiming) j.release(0.76, 0);
  if (j.done) return [0, 0];
  const target = detour || v.friends.find((_, i) => !j.found[i]) || v.goal;
  const dx = target.x - p.x,
    dz = target.z - p.z,
    distance = Math.hypot(dx, dz) || 1;
  const nx = dx / distance,
    nz = dz / distance;
  const onStreet = p.houseId === null && !p.air;
  if (onStreet) j.inputJump();
  // When an awning obscures a tall target, use the kick near the apex.
  const nose = Math.max(2.6, p.v * 0.32);
  if (p.air > 0.41 && p.kickReady && p.vy < 7 && p.y < v.surface(p.x + nx * nose, p.z + nz * nose) + 0.86)
    j.inputJump();
  if (distance < 1.5 + Math.min(0.48, p.v * dt)) return [0, 0];
  if (keyboard) return [Math.round(nx), Math.round(nz)];
  const stick = Math.min(1, distance * 0.24);
  return [nx * stick, nz * stick];
}
