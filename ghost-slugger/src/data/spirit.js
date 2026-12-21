// Raw SP is continuous. Only complete stocks can be spent. The charge-bat
// release on ATK always buys a single drive, only SPECIAL uses the tier.
export const SP_UNIT = 100
export const SP_STOCKS = 5
export const SP_CAP = SP_STOCKS * SP_UNIT
export const spellCost = (sp) => (sp >= SP_UNIT * 3 ? 2 : sp >= SP_UNIT ? 1 : 0)
export const SPELL_GOLD = '#ffce56'
