// 할 일 줄(ui.setTodos)의 작은 음식 그림: 이모지 없이 SVG. 음식 색 동그라미 위에 그 음식 그림을 얹는다.
import { ICON } from '../ui.js';

export const FOOD_COLOR = {
  steak: '#e04b2a',
  gui: '#8c4a22',
  jeon: '#7a55b0',
  skewer: '#d4b106',
  sushi: '#22a6b3',
  crate: '#b98a58',
  otoro: '#f08a94',
  sardine: '#6f9fc0',
};

// 음식이 아닌 그림 이름(배·왕관 …)은 동그라미 없이 그대로, 모르는 이름은 빈 글이다
export function foodIconHTML(kind) {
  const svg = ICON[kind] || '';
  const color = FOOD_COLOR[kind];
  return color ? `<b class="food-ico" style="--food:${color}">${svg}</b>` : svg;
}
