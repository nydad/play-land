import { FAMILIES, FAMILY_ORDER, STARS } from './families.js';
import { ENEMIES, TIERS } from './enemies.js';
import { STORY_WAVES, ENDLESS } from './waves.js';
import { PATH } from './path.js';
import { MACHINE } from './machine.js';
import { COMBAT } from './combat.js';
import { TEXT_KO } from './text.ko.js';

export { FAMILY_ORDER };
export const RULESET = {
  id: 'ag-renewal-1', familyOrder: FAMILY_ORDER, families: FAMILIES, enemies: ENEMIES, tiers: TIERS,
  storyWaves: STORY_WAVES, endless: ENDLESS, path: PATH, machine: MACHINE, combat: COMBAT, stars: STARS, text: TEXT_KO,
};

// Sort before encoding (including dictionary keys containing punctuation or Hangul).
function canonical(value) {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  return '{' + Object.keys(value).sort().map(k => JSON.stringify(k) + ':' + canonical(value[k])).join(',') + '}';
}
function contentHash(rules) {
  let hash = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(canonical(rules))) hash = Math.imul(hash ^ byte, 0x01000193);
  return (hash >>> 0).toString(16).padStart(8, '0');
}
export const CONTENT_HASH = contentHash(RULESET);
