// 5.0.0 the recipe book of docs/V5.md §2 as the screens need it: which finale each second form leads to and which family is its partner. The numbers and
// the rules live in data/v5 and in the sim (towerInfo().evolve); this table only answers "what would these two neighbours do together" before either is built.
import { V5_FORMS } from '../../data/v5/towers.js';
export const FAMILIES = Object.freeze({ sling: '새총', cannon: '대포', trap: '덫', fountain: '분수', hive: '벌집', shroom: '버섯', mirror: '거울', dandelion: '민들레', scarecrow: '허수아비' });
export const FAMILY_ORDER = Object.freeze(Object.keys(FAMILIES));
// The book's order: a second form, then the finale it grows into. Names and sentences are the sim's own table.
const ORDER = ['longbow', 'lance', 'repeater', 'gale', 'mortar', 'siege', 'scatter', 'shrapnel', 'flip', 'upend', 'carpet', 'mineline', 'frost', 'glacier', 'torrent', 'surge', 'queen', 'legion', 'hornet', 'venom',
  'storm', 'skybolt', 'coil', 'overload', 'lens', 'sunlance', 'prism', 'spectrum', 'skyburst', 'petalfall', 'net', 'dragnet', 'sentinel', 'twin', 'chime', 'belfry'];
export const FORMS = Object.freeze(Object.fromEntries(ORDER.map(id => { const { family, name, stage, from, partner, resoText, desc } = V5_FORMS[id]; return [id, Object.freeze({ family, name, stage, from, partner, reso: resoText, desc })]; })));
export const nameOfFamily = f => FAMILIES[f] ?? f;
export const formName = id => FORMS[id]?.name ?? null;
export const secondForms = family => Object.keys(FORMS).filter(id => FORMS[id].family === family && FORMS[id].stage === 2);
export const finaleOf = form => Object.keys(FORMS).find(id => FORMS[id].from === form) ?? null;
// The finales two linked families would make resonate: [{form, name, partner, text}], the ones the first family owns before the second's. A tower that
// already chose its second form (`formA`, `formB`) can only reach that form's finale.
export function resonances(a, b, formA = null, formB = null) {
  const own = (family, partner, form) => Object.entries(FORMS)
    .filter(([id, f]) => f.stage === 3 && f.family === family && f.partner === partner && (!form || f.from === form || id === form))
    .map(([id, f]) => ({ form: id, name: f.name, family, partner, text: f.reso }));
  return a === b ? [] : [...own(a, b, formA), ...own(b, a, formB)];
}
