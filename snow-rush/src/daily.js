import { COURSE } from './course.js';

// The date rolls over at midnight in Korea, even while playing offline.
// Once a run begins it keeps its day, layout and goal until leaving the event.
export const currentDay = (now = Date.now()) => Math.floor((now + 9 * 3600000) / 86400000);
export function challenge(day = currentDay()) {
  const date = new Date(day * 86400000),
    id = day % COURSE.length;
  const level = id % 3;
  const city = COURSE[id].city;
  // Both halves of the city route earn a mission. Landing on a roof
  // and returning to a street count separately.
  const [key, need, tag] = [
    city ? ['roofs', 2 + level, '지붕 착지'] : ['tricks', 3 + level, '트릭'],
    ['sparks', city ? 40 + level * 6 : 50 + level * 12, '번개'],
    city ? ['returns', 1 + level, '도로 복귀'] : ['pads', 4 + level, '가속 패드'],
    ['rushes', 2 + level, 'MAX RUSH'],
    ['place', 3, '순위'],
  ][day % 5];
  const goal = key === 'place' ? need + '위 이내' : tag + ' ' + need + (key === 'sparks' ? '개' : '회');
  return {
    day,
    id,
    key,
    goal,
    tag,
    need,
    name: COURSE[id].name,
    date: date.getUTCMonth() + 1 + '월 ' + date.getUTCDate() + '일',
  };
}
export function progress(task, r) {
  const { key, tag, need, goal } = task;
  const amount = key === 'place' ? r.place : r.stats[key];
  const pass = key === 'place' ? amount <= need : amount >= need;
  return { pass, text: key === 'place' ? goal : tag + ' ' + amount + ' / ' + need };
}
export function dailySave(raw, today = currentDay()) {
  const valid = (n) => Number.isInteger(n) && n >= 0 && n <= 100000;
  const last = valid(raw?.last) ? raw.last : 0;
  return { last, streak: last && valid(raw?.streak) ? raw.streak : 0, day: raw?.day === today ? today : 0, best: null };
}
export function settleDaily(previous, task, r, record) {
  const { day } = task,
    old = previous.last,
    pass = r.done && progress(task, r).pass;
  const first = pass && old !== day;
  const streak = first ? (old === day - 1 ? previous.streak + 1 : 1) : previous.streak;
  return { last: pass ? day : old, day, streak, best: record };
}
export const streakText = (history, day) =>
  history.last >= day - 1 && history.streak ? history.streak + '일 연속 성공' : '';
