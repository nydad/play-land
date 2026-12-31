// 5.0.0 the recipe book of docs/V5.md §2 as the screens need it: which finale each second form leads to and which family is its partner. The numbers and
// the rules live in data/v5 and in the sim (towerInfo().evolve); this table only answers "what would these two neighbours do together" before either
// is built. form: [family, name, stage, the form it grows from, the partner family, what the resonance does].
import { V5_FORMS } from '../../data/v5/towers.js';
const row = (family, name, stage, from = null, partner = null, reso = '') => Object.freeze({ family, name, stage, from, partner, reso });
export const FAMILIES = Object.freeze({ sling: '새총', cannon: '대포', trap: '덫', fountain: '분수', hive: '벌집', shroom: '버섯', mirror: '거울', dandelion: '민들레', scarecrow: '허수아비' });
export const FAMILY_ORDER = Object.freeze(Object.keys(FAMILIES));
const ROWS = {
  longbow: row('sling', '장궁', 2), lance: row('sling', '관통궁', 3, 'longbow', 'hive', '맞은 적이 받는 피해 +20%'),
  repeater: row('sling', '연노', 2), gale: row('sling', '폭풍노', 3, 'repeater', 'shroom', '여섯 발마다 번개가 셋에게 튄다'),
  mortar: row('cannon', '박격포', 2), siege: row('cannon', '공성포', 3, 'mortar', 'fountain', '젖거나 언 적에게 +50%'),
  scatter: row('cannon', '산탄포', 2), shrapnel: row('cannon', '파편포', 3, 'scatter', 'mirror', '조각이 박힌 자리가 2초 탄다'),
  flip: row('trap', '전도 덫', 2), upend: row('trap', '전복 함정', 3, 'flip', 'cannon', '덫이 1.5m 폭발한다'),
  carpet: row('trap', '연쇄 덫', 2), mineline: row('trap', '지뢰선', 3, 'carpet', 'dandelion', '1.5m 안의 새도 맞힌다'),
  frost: row('fountain', '서리샘', 2), glacier: row('fountain', '빙결지', 3, 'frost', 'mirror', '얼음판 위 적이 받는 피해 +15%'),
  torrent: row('fountain', '격류', 2), surge: row('fountain', '해일', 3, 'torrent', 'trap', '밀 때 이어진 덫이 다시 깔린다'),
  queen: row('hive', '여왕벌집', 2), legion: row('hive', '벌떼 군단', 3, 'queen', 'fountain', '젖은 적의 독이 두 배 오래 간다'),
  hornet: row('hive', '말벌집', 2), venom: row('hive', '치명독', 3, 'hornet', 'sling', '이어진 새총이 그놈을 노리고 치명 +15%'),
  storm: row('shroom', '뇌우', 2), skybolt: row('shroom', '낙뢰', 3, 'storm', 'dandelion', '첫 번개가 새도 노린다'),
  coil: row('shroom', '전하', 2), overload: row('shroom', '과전류', 3, 'coil', 'scarecrow', '표식 걸린 놈부터 치고 우두머리도 0.8초 멈춘다'),
  lens: row('mirror', '집광경', 2), sunlance: row('mirror', '태양창', 3, 'lens', 'scarecrow', '표식 걸린 놈에게는 열이 안 식는다'),
  prism: row('mirror', '분광경', 2), spectrum: row('mirror', '칠색광', 3, 'prism', 'hive', '독 든 적에게 +25%'),
  skyburst: row('dandelion', '천공포', 2), petalfall: row('dandelion', '낙화', 3, 'skyburst', 'cannon', '폭발 +35%, 땅 떼에도 온전히 든다'),
  net: row('dandelion', '포획망', 2), dragnet: row('dandelion', '천라망', 3, 'net', 'trap', '새가 떨어진 자리에 덫이 하나 깔린다'),
  sentinel: row('scarecrow', '파수상', 2), twin: row('scarecrow', '분신상', 3, 'sentinel', 'sling', '이어진 새총 사거리 +20%'),
  chime: row('scarecrow', '풍경', 2), belfry: row('scarecrow', '종루', 3, 'chime', 'shroom', '네 번째 종소리마다 0.3초 멈춘다'),
};
// The resonance is the sim's own sentence when it has one.
export const FORMS = Object.freeze(Object.fromEntries(Object.entries(ROWS).map(([id, f]) => [id, Object.freeze({ ...f, reso: V5_FORMS[id]?.resoText ?? f.reso, desc: V5_FORMS[id]?.desc ?? '' })])));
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
