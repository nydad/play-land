// 6.0.0 the card list of a new run (G5 CARDS THAT CHANGE THE GAME). Owner: POWER. Read only under s.run.v6, in place of data/perks.js PERKS.
// A rule card keeps the card shape { id, name, desc, rarity, max, tags, effect } with effect { kind: 'special', key }: c.special[key] holds its stacks
// for the sim to read, and every time it does something on the field the sim says cardEffect(c, id, {...}) (sim/perks.js).
// A card id must not reuse a 4.0.0 id with another meaning (checkpoints store ids).
import { PERKS } from '../perks.js';

export const CARDS = PERKS;
// ownFamily: an offer always holds at least one card about a family on the board (false = 4.0.0's weighted draw).
export const CARD_RULE = { ownFamily: false };
