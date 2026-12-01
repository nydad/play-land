// 3.1.3: what the hero wears at each evolution (hero stage 1 to 4 = hero levels 5, 10, 15 and 20, art/hero.js), as the
// toast says it. The look is art only; the gain beside it is the controller evolution the level already brings.
export const HERO_LOOKS=[null,
  {line:'대장이 훈장을 받았어요',wears:'빨간 목도리와 도토리 훈장'},
  {line:'대장이 갑옷을 입었어요',wears:'나무 가슴받이와 투구 깃털'},
  {line:'망토가 생겼어요',wears:'초록 망토, 뛰면 펄럭여요'},
  {line:'숲의 왕이 되었어요',wears:'황금 도토리 왕관'}];
// [title, description] for the stage just reached, or null for a stage with no new look. `gain` is the level-up line.
export function evolveNotice(stage,level,gain) {
  const look=HERO_LOOKS[stage];
  if(!look) return null;
  return [look.line,'대장 Lv.'+level+(gain?' · '+gain:' · '+look.wears)];
}
