// 3.1.3: what the toast says at each hero evolution (hero stage 1 to 4 = hero levels 5, 10, 15 and 20, art/hero.js). The look
// is art only; the gain beside it is the controller evolution the level already brings.
export const HERO_LOOKS=[null,
  {line:'대장이 훈장을 받았어요'},
  {line:'대장이 갑옷을 입었어요'},
  {line:'망토가 생겼어요'},
  {line:'숲의 왕이 되었어요'}];
// [title, description] for the stage just reached, or null for a stage with no new look. `gain` is the level-up line.
export function evolveNotice(stage,level,gain) {
  const look=HERO_LOOKS[stage];
  if(!look) return null;
  return [look.line,'대장 Lv.'+level+' · '+gain];
}
