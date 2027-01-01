// 6.0.0 every level shows on the tower (data/v6/feel.js FEEL6.steps; owner: FEEL; docs/V6.md section 12). Skeleton: draws nothing.
// village.js tower() calls it for each tower each frame of a new run, after the tower's body is placed. What a level ADDS to the model itself belongs to
// art/towers.js and art/tower-details.js; this is for what moves or glows over it, through the layers of view/effects.js.
// village: the Village (fx, terrain, enemies, assets, batches). rec: its record of the tower ({ rig, lift, ... }). tick: this frame is a beat of the 20 a second.
export function towerStep(village, t, rec, dt, time, tick) {}
