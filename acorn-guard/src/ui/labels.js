import { TEXT_KO, ko } from '../content/text.ko.js';
import { RULESET } from '../content/index.js';
import { el, number } from './dom.js';
import { SYMBOLS } from './slot/symbols.js';

export function t(key, values = {}, fallback = '') {
  const template = key?.split('.').reduce((v,k) => v?.[k],TEXT_KO);
  return typeof template === 'string' ? ko(key,values) : fallback;
}
export const familyName = f => t(RULESET.families[f]?.nameKey ?? 'family.' + f);
export const enemyName = id => t(RULESET.enemies[id]?.nameKey ?? 'enemy.' + id);
export const fmt = n => number(BigInt(n ?? 0));
export function symbol(id) {
  const span = el('span','ag-symbol');
  span.setAttribute('aria-hidden','true');
  span.innerHTML = SYMBOLS[id]?.svg ?? '';
  return span;
}
export function failure(reason) {
  return t('error.' + reason,{},t('error.stale'));
}
export function choiceName(f,id) {
  const b = Object.values(RULESET.families[f].branches).find(branch => branch.id === id);
  return t(b?.nameKey ?? RULESET.stars.traits[id]?.nameKey);
}
