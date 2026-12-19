// 2P colours: each slugger's jacket, and the trim dyed with it, in other colours. Bought with
// MERIT in DOJO, picked on the select screen with SPECIAL. Looks only: no fight number reads them.
// band: which pixels take the dye. Hues from..to in degrees (wrapping past 360) with at least this
// saturation, so skin, hair and the black kit stay as drawn (measured off hero:0 and jin:0).
// A swap turns the hue by turn, scales saturation by s and lightness by l, then adds lift. chip is
// the jacket's main colour, and for a swap that colour put through its dye: the select swatches.
export const PALETTES = {
  danbi: {
    band: [330, 8, 0.3],
    chip: '#b10f1b', // the jacket as drawn
    swaps: [
      { id: 'blue', en: 'BLUE', turn: -140, chip: '#0f51b1' },
      { id: 'green', en: 'GREEN', turn: 150, s: 0.85, chip: '#1ba556' },
      { id: 'violet', en: 'VIOLET', turn: -75, chip: '#7d0fb1' },
      { id: 'black', en: 'BLACK', s: 0.12, l: 0.7, chip: '#4a3c3d' },
    ],
  },
  taejin: {
    band: [172, 208, 0.3],
    chip: '#0ea3b6',
    swaps: [
      { id: 'red', en: 'RED', turn: 165, chip: '#b60e25' },
      { id: 'gold', en: 'GOLD', turn: -155, l: 1.1, chip: '#c8710f' },
      { id: 'violet', en: 'VIOLET', turn: 90, chip: '#750eb6' },
      { id: 'white', en: 'WHITE', s: 0.1, l: 0.8, lift: 0.3, chip: '#92a2a3' },
    ],
  },
}
// MERIT for the n-th colour bought, whichever slugger wears it. A night pays about 410-520 MERIT
// (a 2-seed probe, BALANCE.md) and at GATE 0 the DOJO sells only its LV 1 rows and SCOUT (1,030),
// so colours are where MERIT goes between GATEs. All eight (12,400) take about 25 nights, and none
// makes a run easier.
export const COLOR_COST = [500, 800, 1100, 1400, 1700, 2000, 2300, 2600]

// one frozen object per swap: the sprite cache keys on .key
const BY_KEY = {}
for (const [char, P] of Object.entries(PALETTES))
  for (const sw of P.swaps)
    BY_KEY[char + '.' + sw.id] = Object.freeze({ ...sw, key: char + '.' + sw.id, band: P.band })

// the dye for a slugger's colour id, or null for the colour as drawn (no id, an unknown id)
export function paletteOf(char, id) {
  return (id && BY_KEY[char + '.' + id]) || null
}
// the colours a slugger can wear on this profile: null (as drawn) first, then the bought ones
export function owned(colors, char) {
  return [
    null,
    ...(PALETTES[char]?.swaps || []).filter((sw) => colors?.[char + '.' + sw.id]).map((sw) => sw.id),
  ]
}
// what the next colour costs on this profile (save.colors holds the bought ones)
export function colorCost(colors) {
  const n = Object.keys(colors || {}).filter((k) => BY_KEY[k]).length
  return COLOR_COST[Math.min(n, COLOR_COST.length - 1)]
}
