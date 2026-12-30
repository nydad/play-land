export const views = ['chase', 'first', 'quarter'];
export const labels = ['추적', '1인칭', '쿼터뷰'];
export const viewOf = (opt) => (opt.first ? 'first' : opt.quarter ? 'quarter' : 'chase');
export const nextView = (v) => views[(views.indexOf(v) + 1) % views.length];
export const viewLabel = (v) => labels[views.indexOf(v)];
export function setView(opt, v) {
  opt.first = v === 'first';
  opt.quarter = v === 'quarter';
}
