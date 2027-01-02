// 6.0.0 흙먼지 떼 (owner: THREAT; docs/V6.md section 13). The numbers of the dust ball, the hush before it and the weight of a crowd. null: no dust at all, the
// game plays as it did before. sim/dust.js reads it as c.v6.dust (a test hands in its own by data.V6.dust), view/dust.js through v6Of(s).
export const DUST = {
  hush: 4,            // seconds before a horde in which nobody else leaves a burrow (the warning, HORDE.warn, comes two seconds and a half sooner)
  kinds: ['ant', 'mouse', 'soldierAnt'],   // who runs in dust (the armoured ones with the small); every other horde walks in bare
  // The share of its road at which the dust falls off (stage 1 first, the last entry repeats): before every road joins the trunk, in front of the boards and not on
  // one seat. From stage 6 on it opens nearer the barn: a late board mows whatever opens far out, and a crowd that never gets near the door frightens nobody.
  until: [0.4, 0.4, 0.4, 0.4, 0.4, 0.52],
  mul: 3, cap: 5.5,   // how much faster than its own pace the ball runs, and the most metres a second
  // A horde rolls as a few balls of about `ball` animals, one behind another, and each opens on its own beat: 팡, 팡, 팡. One ball is one good blast; the three
  // or four of them together are a fight. A ball gathers at the burrow's mouth (`gather` of its pace while its bodies still come out), then rolls as one lump
  // of `each` m an animal; whoever is behind his place in it runs `chase` times as fast. The next ball opens `step` m before the one ahead of it.
  ball: 32, gather: 0.5, each: 0.08, chase: 1.8, step: 2,
  guard: 0.03,        // what a body in its dust takes of any hit
  water: true,        // a fountain's water settles the dust
  // A horde's health as a share of everything ordinary in its wave, from stage `from` on (stage 1 first, the last entry repeats). Small ones are only ever
  // made heavier by it, each crowd by itself; two heavy hordes of a wave share theirs.
  weight: { from: 2, kinds: ['ant', 'mouse', 'soldierAnt'], small: [0, 0.1, 0.1, 0.1, 0.1, 0.16], big: [0, 0.42, 0.4, 0.4, 0.42, 0.3] },
};
