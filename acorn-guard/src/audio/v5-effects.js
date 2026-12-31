// 5.0.0 본편의 소리 (docs/V5-DIRECTION.md F). 나무, 쇠, 가죽 북, 흙, 돌. 종소리와 '뽁'은 없다.
// 한 줄이 한 소리다: (s, a) => void. s.tone / s.noise는 synth.js instrument의 것이고 a는 v5.js가 넘기는 것이다
//   a.key 판의 조(D에서 몇 반음), a.lv 초소 단계, a.n 마릿수나 차례, a.big 큰 것, a.kind / a.move / a.family / a.pair 이름, a.t 예고 초.
// 전화기 스피커는 200Hz 아래를 거의 못 낸다. 그래서 낮은 소리마다 300-900Hz의 두드리는 결을 하나씩 얹는다.
import { hz } from './synth.js';

// ---- 재료 ----
const wood = (s, f, at = 0, g = 0.1, dur = 0.1) => {
  s.tone(f, dur, g, { at, wave: 'triangle', to: f * 0.66, attack: 0.002 });
  s.tone(f * 2.76, dur * 0.55, g * 0.7, { at, wave: 'triangle', to: f * 2.4, attack: 0.001, priority: -1 });
  s.noise(f * 6 + 300, 0.026, g * 1.3, { at, q: 1.4, attack: 0.001, priority: -1 });
};
const click = (s, f, at = 0, g = 0.05) => s.noise(f, 0.018, g * 2.2, { at, q: 2, attack: 0.001 });
// 가죽 북: 낮은 몸통, 가죽 결, 채 소리.
const drum = (s, f, at = 0, g = 0.2, dur = 0.42) => {
  s.tone(f, dur, g, { at, to: f * 0.52, attack: 0.003 });
  s.tone(f * 4.4, dur * 0.4, g * 0.5, { at, wave: 'triangle', to: f * 3, attack: 0.002, priority: -1 });
  s.noise(900, dur * 0.3, g * 1.15, { at, to: 380, q: 0.6, attack: 0.002, priority: -1 });
};
const iron = (s, f, at = 0, g = 0.06, dur = 0.5) => {
  s.tone(f, dur, g, { at, attack: 0.002 });
  s.tone(f * 2.76, dur * 0.45, g * 0.42, { at, attack: 0.001, priority: -1 });
};
const horn = (s, midi, at, dur, g) => {
  const f = hz(midi);
  s.tone(f * 0.975, dur, g, { at, wave: 'sawtooth', to: f, lp: Math.min(2600, Math.max(520, f * 5)), attack: 0.045, hold: 0.5, wobble: [5.2, 8] });
};
const pluck = (s, midi, at, dur, g) => {
  const f = hz(midi);
  s.tone(f, dur, g, { at, wave: 'triangle', lp: 3200, attack: 0.002 });
  s.tone(f * 2, dur * 0.35, g * 0.35, { at, attack: 0.002, priority: -1 });
};
const wind = (s, from, to, at, dur, g, q = 0.9) => s.noise(from, dur, g, { at, to, q, attack: dur * 0.4 });
const earth = (s, at, dur, g, to = 120) => s.noise(700, dur, g, { at, to, filter: 'lowpass', attack: 0.012, hold: 0.2 });
const boom = (s, w, at = 0) => {
  const dur = 0.16 + w * 0.22;
  s.tone(168 - 34 * w, dur, 0.13 + w * 0.09, { at, to: 62 - 20 * w, attack: 0.002 });
  s.noise(1900 - 500 * w, dur * 0.85, 0.2 + w * 0.12, { at, to: 200, filter: 'lowpass', attack: 0.002 });
  s.noise(640, dur * 1.15, 0.12 * w, { at: at + 0.02, to: 300, priority: -1 });
};
// 갈라지는 나무: 앞이 촘촘한 마른 소리들.
const splinter = (s, n, at, span, g, f = 2300) => {
  for (let i = 0; i < n; i++) s.noise(f * (1 - 0.09 * (i % 4)), 0.03, g * (1 - i / (n * 1.6)), { at: at + span * (i / n) ** 1.6, to: f * 0.4, q: 1.6, attack: 0.001 });
};
const creak = (s, f, to, at, dur, g) => s.tone(f, dur, g, { at, wave: 'sawtooth', to, lp: 1150, attack: dur * 0.25, hold: 0.6, wobble: [15, 210] });

// ---- 종류마다 끝소리 하나 (F2). 지을 때는 작게, 진화할 때는 크게 난다 ----
export const ENDINGS = {
  // 활줄이 떨린다.
  sling(s, at, g) { s.tone(294, 0.4, g, { at, wave: 'sawtooth', lp: 1900, attack: 0.002, wobble: [13, 34] }); click(s, 2600, at, g * 0.9); },
  // 낮은 쿵.
  cannon(s, at, g) { s.tone(104, 0.42, g * 1.9, { at, to: 38, attack: 0.002 }); s.noise(430, 0.3, g * 1.7, { at, to: 140, filter: 'lowpass', attack: 0.004 }); },
  // 쇠 딸깍 둘.
  trap(s, at, g) { for (const [k, f] of [[0, 1250], [0.075, 1850]]) { s.tone(f, 0.05, g * 0.9, { at: at + k, wave: 'square', lp: 4200, to: f * 0.94, attack: 0.001 }); click(s, 4300, at + k, g); } },
  // 유리.
  fountain(s, at, g) { [1568, 2349, 3136].forEach((f, i) => s.tone(f, 0.5 - i * 0.1, g * (0.75 - i * 0.18), { at: at + i * 0.055, attack: 0.006 })); },
  // 붕.
  hive(s, at, g) { s.tone(138, 0.46, g * 1.25, { at, wave: 'sawtooth', to: 116, lp: 820, attack: 0.06, hold: 0.5, wobble: [31, 75] }); },
  // 찌직.
  shroom(s, at, g) { [0, 0.035, 0.09, 0.115, 0.19].forEach((k, i) => s.noise(4200 - i * 420, 0.022, g * 1.4, { at: at + k, q: 0.8, attack: 0.001 })); s.tone(1500, 0.075, g * 0.7, { at, wave: 'square', to: 170, lp: 3000, attack: 0.001 }); },
  // 높은 종.
  mirror(s, at, g) { s.tone(2093, 0.95, g * 0.72, { at, attack: 0.003 }); s.tone(2093 * 1.503, 0.6, g * 0.3, { at, attack: 0.003 }); },
  // 바람.
  dandelion(s, at, g) { s.noise(900, 0.62, g * 1.9, { at, to: 3000, q: 2.4, attack: 0.3 }); },
  // 나무 달그락.
  scarecrow(s, at, g) { [0, 0.055, 0.13, 0.17, 0.26].forEach((k, i) => wood(s, [410, 330, 470, 360, 300][i], at + k, g * 0.8, 0.06)); },
};
// 짝 음과 완성형 음 (F3): 종류마다 음 하나. 단조 오음에서 골라 어느 둘이 만나도 어울린다. 조는 a.key가 옮긴다.
export const FAMILY_NOTE = { cannon: 47, shroom: 50, scarecrow: 52, trap: 54, hive: 57, sling: 59, fountain: 62, dandelion: 64, mirror: 66 };

// ---- 보스의 예고. 저마다 결과 길이가 다르다. a.t초 안에 끝난다 ----
export const TELLS = {
  charge(s) { for (const at of [0, 0.42]) { s.noise(820, 0.24, 0.2, { at, to: 300, q: 1.1, attack: 0.05 }); drum(s, 92, at + 0.2, 0.13, 0.2); } horn(s, 36, 0.85, 0.5, 0.12); },
  ram(s) { for (const at of [0, 0.36]) s.noise(1300, 0.2, 0.22, { at, to: 2700, q: 1.6, attack: 0.03 }); [0.72, 0.84, 0.96].forEach((at, i) => s.noise(760, 0.09, 0.2 + i * 0.03, { at, to: 340, q: 1, attack: 0.01 })); s.tone(118, 0.4, 0.09, { at: 0.72, wave: 'sawtooth', to: 190, lp: 1200, attack: 0.2 }); },
  perch(s) { [0, 0.34, 0.72, 1.16].forEach((at, i) => { s.noise(1150 - i * 130, 0.24, 0.15 + i * 0.015, { at, to: 280, q: 0.7, attack: 0.07 }); }); s.tone(740, 0.9, 0.035, { at: 0.5, to: 330, attack: 0.3 }); },
  swoop(s) { s.tone(1480, 0.72, 0.06, { to: 420, attack: 0.2, wobble: [7, 30] }); s.noise(3000, 0.75, 0.13, { to: 700, q: 1.3, attack: 0.4 }); },
  burrow(s) { earth(s, 0, 0.75, 0.26, 90); s.tone(96, 0.7, 0.13, { to: 52, wave: 'triangle', wobble: [21, 110] }); [0.1, 0.24, 0.42].forEach(at => click(s, 1500, at, 0.08)); },
  tunnel(s) { [0, 0.42, 0.78, 1.08, 1.32, 1.52].forEach((at, i) => { s.noise(300 + i * 45, 0.2, 0.14 + i * 0.022, { at, to: 150, filter: 'lowpass', attack: 0.03 }); s.tone(170 + i * 24, 0.09, 0.06, { at, wave: 'triangle', to: 110 }); }); },
  roll(s) { [0, 0.24, 0.44, 0.6, 0.73, 0.83, 0.91].forEach((at, i) => wood(s, 190 + i * 14, at, 0.07 + i * 0.008, 0.07)); earth(s, 0, 1, 0.12, 260); },
  thorns(s) { for (let i = 0; i < 9; i++) s.noise(1900 + i * 330, 0.026, 0.085, { at: i * 0.055, q: 3.5, attack: 0.001 }); s.tone(196, 0.6, 0.06, { wave: 'sawtooth', to: 262, lp: 1500, attack: 0.3 }); },
  quills(s) { for (let i = 0; i < 6; i++) s.tone(2500 - (i * 37 % 5) * 210, 0.3, 0.03, { at: 0.1 + i * 0.13, to: 900, wave: 'triangle', attack: 0.05 }); wind(s, 1700, 4200, 0, 0.8, 0.09, 1.4); },
  acid(s) { s.noise(4800, 0.75, 0.075, { to: 2900, q: 0.8, attack: 0.2 }); [0.05, 0.26, 0.41, 0.66].forEach((at, i) => s.tone(210 + i * 45, 0.1, 0.08, { at, to: 470 + i * 60 })); },
  column(s) { for (let i = 0; i < 8; i++) { click(s, i % 2 ? 1700 : 2300, i * 0.115, 0.1); if (i % 4 === 0) drum(s, 118, i * 0.115, 0.13, 0.18); } },
  slam(s) { s.tone(66, 1.0, 0.16, { to: 132, wave: 'sawtooth', lp: 620, attack: 0.75 }); s.noise(260, 1.0, 0.16, { to: 900, q: 0.7, attack: 0.8 }); },
  roar(s) { s.noise(420, 0.95, 0.17, { to: 1150, q: 0.9, attack: 0.7 }); s.tone(98, 0.95, 0.1, { to: 165, wave: 'sawtooth', lp: 900, attack: 0.6, wobble: [17, 120] }); },
  sprint(s) { s.tone(87, 0.9, 0.12, { wave: 'sawtooth', to: 104, lp: 780, attack: 0.1, wobble: [23, 90] }); [0.55, 0.77, 0.95, 1.1, 1.22, 1.32, 1.4].forEach((at, i) => wood(s, 130 + i * 12, at, 0.13 + i * 0.01, 0.08)); },
};
const roarOf = (s, f, dur, g) => {
  s.noise(1050, dur, g * 1.5, { to: 300, filter: 'lowpass', attack: 0.05, hold: 0.35 });
  s.tone(f, dur, g, { to: f * 0.5, wave: 'sawtooth', lp: 1100, wobble: [19, 90], attack: 0.04, hold: 0.4 });
  s.tone(f * 1.51, dur * 0.8, g * 0.5, { to: f * 0.7, wave: 'sawtooth', lp: 1500, wobble: [27, 130], attack: 0.06, priority: -1 });
};
// 보스의 목청: 몸집과 종이 다르다 (Hz).
export const THROAT = { boar: 128, crowking: 330, moleking: 96, hedgeking: 164, antking: 224, bear: 82 };
// 들어서는 몸짓 (E6): 발 긁기, 날개, 흙등, 가시, 갈라지는 개미 줄, 발소리 셋.
const GAIT = {
  boar(s) { for (const at of [0.05, 0.36]) s.noise(900, 0.22, 0.22, { at, to: 340, q: 1, attack: 0.04 }); },
  crowking(s) { [0, 0.26, 0.55].forEach(at => s.noise(1700, 0.22, 0.2, { at, to: 420, q: 0.7, attack: 0.07 })); },
  moleking(s) { earth(s, 0, 1.1, 0.2, 200); [0.2, 0.5, 0.75].forEach(at => click(s, 1500, at, 0.09)); },
  hedgeking(s) { for (let i = 0; i < 8; i++) s.noise(2100 + i * 260, 0.03, 0.15, { at: 0.1 + i * 0.06, q: 2.6, attack: 0.001 }); },
  antking(s) { for (let i = 0; i < 9; i++) click(s, i % 2 ? 2000 : 2900, i * 0.085, 0.1); },
  bear(s) { [0.02, 0.45, 0.88].forEach(at => boom(s, 0.9, at)); },
};
const STING_ROOT = { boar: 46, moleking: 47, crowking: 52, bear: 43, antking: 48, hedgeking: 49 };
// 기술이 떨어지는 소리. 예고가 앞섰으니 짧고 세다.
export const BLOWS = {
  roar: (s, a) => roarOf(s, a.throat ?? 128, 0.75, 0.17),
  charge(s) { [0, 0.13, 0.24, 0.34].forEach((at, i) => drum(s, 96, at, 0.15 + i * 0.015, 0.16)); s.noise(900, 0.4, 0.13, { to: 380, attack: 0.1 }); },
  slam(s) { boom(s, 1.25); splinter(s, 4, 0.06, 0.16, 0.09, 1500); },
  swoop(s) { s.noise(2600, 0.34, 0.24, { to: 480, q: 0.9, attack: 0.05 }); s.tone(690, 0.26, 0.07, { to: 190, wave: 'sawtooth', lp: 1800 }); drum(s, 130, 0.24, 0.12, 0.16); },
  perch(s) { drum(s, 104, 0, 0.2, 0.35); [0.1, 0.24].forEach(at => s.noise(900, 0.16, 0.12, { at, to: 300, attack: 0.04 })); },
  burrow(s) { earth(s, 0, 0.6, 0.3, 90); s.tone(110, 0.5, 0.12, { to: 55, wave: 'triangle' }); },
  surface(s) { s.noise(240, 0.24, 0.3, { to: 1500, attack: 0.02 }); boom(s, 0.7, 0.1); [0.26, 0.33, 0.45].forEach(at => click(s, 1300, at, 0.09)); },
  thorns(s) { for (let i = 0; i < 6; i++) s.noise(3600 - i * 260, 0.045, 0.13, { at: i * 0.028, to: 1300, q: 1.8, attack: 0.001 }); wood(s, 210, 0.17, 0.12); },
  acid(s) { s.noise(2600, 0.32, 0.17, { to: 700, filter: 'lowpass', attack: 0.01 }); s.noise(5200, 0.6, 0.05, { at: 0.12, to: 3400, attack: 0.05 }); s.tone(330, 0.16, 0.09, { to: 130 }); },
  summon(s, a) { for (let i = 0; i < 6; i++) click(s, 1900 + (i % 3) * 300, i * 0.06, 0.1); horn(s, 47 + a.key, 0, 0.22, 0.09); horn(s, 48 + a.key, 0.22, 0.34, 0.09); },
};
const ABILITY = { roar: 'roar', enrage: 'roar', howl: 'roar', brace: 'roar', charge: 'charge', sprint: 'charge', ram: 'charge', roll: 'charge', curl: 'charge', slam: 'slam', swoop: 'swoop', takeoff: 'swoop', perch: 'perch', land: 'perch',
  burrow: 'burrow', dig: 'burrow', surface: 'surface', tunnel: 'surface', thorns: 'thorns', quills: 'thorns', rain: 'thorns', acid: 'acid', summon: 'summon', call: 'summon', column: 'summon' };
export const blowOf = ability => ABILITY[ability] ?? null;

// 5.1.0 오르는 음: 대장 레벨 2-9와 연달아 네 칸이 이 줄을 탄다 (단조 오음, 조는 a.key).
const CLIMB = [50, 53, 55, 57, 60, 62, 65, 67, 69];
export const v5effects = {
  // ==== 자라는 일 (5.1.0) ====
  // 발을 구른다: 쿵, 그리고 한 레벨마다 한 칸 높은 금관 둘. 몸이 바뀌면 북이 앞에 구르고 화음이 깔린다.
  heroLevel(s, a) {
    const i = Math.min(7, Math.max(0, (a.level ?? 2) - 2)), n = CLIMB[i] + a.key, at = a.evolved ? 0.2 : 0;
    if (a.evolved) [0, 0.07, 0.13].forEach((k, j) => drum(s, 120 - j * 8, k, 0.11 + j * 0.03, 0.14));
    boom(s, a.evolved ? 1.15 : 0.85, at); drum(s, 86, at, 0.2, 0.4); iron(s, hz(n + 12), at + 0.02, 0.06, 0.5);
    horn(s, n - 5, at + 0.05, 0.13, 0.12); horn(s, n + 2, at + 0.18, a.evolved ? 0.75 : 0.42, 0.14);
    if (a.evolved) { horn(s, n - 5, at + 0.18, 0.75, 0.085); horn(s, n + 7, at + 0.3, 0.62, 0.07); }
  },
  // 카드 셋을 나무 상에 탁, 탁, 탁. 끝에 열린 5도.
  draftOffer(s, a) { [0, 0.09, 0.18].forEach((at, i) => { wood(s, 250 + i * 55, at, 0.13, 0.07); s.noise(1500 + i * 300, 0.05, 0.12, { at, to: 600, q: 0.8, attack: 0.002 }); }); pluck(s, 50 + a.key, 0.26, 0.6, 0.1); pluck(s, 57 + a.key, 0.29, 0.6, 0.085); pluck(s, 62 + a.key, 0.32, 0.7, 0.08); },
  // 도장을 찍는다: 묵직한 탁, 쇠, 오르는 두 음. 둘째 겹이면 한 옥타브가 더 붙는다.
  draftTaken(s, a) { boom(s, 0.6); wood(s, 196, 0, 0.16, 0.09); iron(s, hz(62 + a.key), 0.03, 0.09, 0.6); pluck(s, 57 + a.key, 0.09, 0.18, 0.1); pluck(s, 62 + a.key, 0.19, 0.6, 0.11); if (a.rank > 1) { pluck(s, 69 + a.key, 0.29, 0.6, 0.09); horn(s, 50 + a.key, 0.19, 0.5, 0.09); } },
  // 비법 여섯 갈래. 0.15초에 하나씩 오니 짧다.
  secretBurst(s, a) { boom(s, 0.35 + 0.05 * Math.min(5, a.n)); splinter(s, 4, 0.01, 0.1, 0.14, 2100); },
  secretSteam(s) { s.noise(5200, 0.42, 0.2, { to: 1500, q: 0.6, attack: 0.008 }); s.tone(150, 0.14, 0.13, { to: 62, attack: 0.002 }); },
  secretShards(s, a) { [2637, 3520, 2093, 4186].forEach((f, i) => s.tone(f, 0.11 - i * 0.015, 0.045, { at: i * 0.028, to: f * 0.96, attack: 0.001 })); s.noise(3600, 0.12, 0.2, { to: 1700, q: 0.9, attack: 0.001 }); wood(s, 300, 0, 0.07, 0.04); },
  secretHoney(s) { s.tone(250, 0.2, 0.1, { to: 105, wave: 'triangle', attack: 0.012, wobble: [14, 60] }); s.tone(620, 0.12, 0.08, { to: 330, wave: 'triangle', at: 0.05, attack: 0.01 }); s.noise(900, 0.14, 0.16, { to: 380, filter: 'lowpass', attack: 0.01 }); },
  secretFire(s) { s.noise(760, 0.34, 0.27, { to: 1700, q: 0.7, attack: 0.06 }); [0.05, 0.12, 0.21].forEach(at => click(s, 2400, at, 0.07)); },
  secretLight(s, a) { const n = 62 + a.key; if (a.big) { drum(s, 110, 0, 0.13, 0.22); [0, 5, 7, 12].forEach((k, i) => pluck(s, n + k, i * 0.055, 0.3, 0.075)); } else { pluck(s, n + 7, 0, 0.09, 0.07); pluck(s, n + 12, 0.055, 0.2, 0.07); } },
  // 싹쓸이 셋. 하나는 낮은 툭, 둘은 와르르, 셋은 땅이 꺼지고 도토리가 쏟아진다.
  sweepLow(s) { boom(s, 0.75); s.noise(520, 0.26, 0.13, { at: 0.03, to: 190, filter: 'lowpass' }); },
  sweepMid(s, a) { boom(s, 1); [0.07, 0.13, 0.2, 0.26, 0.34, 0.41].forEach((at, i) => wood(s, [210, 168, 236, 150, 190, 128][i], at, 0.13 - i * 0.012, 0.08)); earth(s, 0.05, 0.5, 0.2); horn(s, 50 + a.key, 0.12, 0.34, 0.09); },
  sweepBig(s, a) {
    boom(s, 1.5); drum(s, 70, 0.02, 0.26, 0.7); splinter(s, 8, 0.03, 0.4, 0.18, 2000); earth(s, 0.05, 0.85, 0.22, 90);
    [50, 57, 62].forEach((m, i) => horn(s, m + a.key, 0.3 + i * 0.11, 0.85 - i * 0.11, 0.13 - i * 0.02));
    for (let i = 0; i < 9; i++) wood(s, 520 + (i * 137 % 5) * 90, 0.55 + i * 0.062, 0.06 - i * 0.004, 0.04);
  },
  // 연달아: 칸마다 한 음 높고 굵다.
  streak(s, a) { const n = CLIMB[2 + (a.step ?? 1)] + a.key; drum(s, 104, 0, 0.13 + 0.02 * a.step, 0.22); horn(s, n - 5, 0.02, 0.1, 0.1); horn(s, n, 0.12, 0.3 + 0.06 * a.step, 0.12); if (a.step > 2) horn(s, n + 7, 0.2, 0.4, 0.07); },
  // 몰아치기 4초 앞: 큰 북 둘. 둘째가 더 크고 땅이 울린다.
  rushDrums(s) { for (const [at, g] of [[0, 0.26], [0.42, 0.34]]) { drum(s, 74, at, g, 0.66); drum(s, 111, at + 0.012, g * 0.45, 0.24); s.noise(1200, 0.07, g * 1.1, { at, to: 420, q: 0.8, attack: 0.001 }); wood(s, 296, at, g * 0.45, 0.12); } earth(s, 0.5, 1.5, 0.13, 100); },
  // 첫 한 방: 종류의 목소리를 크게 한 번 더, 그 밑에 가장 큰 쿵.
  debut(s, a) { boom(s, 1.6); drum(s, 72, 0, 0.26, 0.7); splinter(s, 6, 0.02, 0.3, 0.17, 2200); horn(s, 45 + a.key, 0.06, 0.7, 0.13); horn(s, 57 + a.key, 0.06, 0.7, 0.1); ENDINGS[a.family]?.(s, 0.2, 0.17); },
  // 망치 둘과 쇠. 겹마다 높다.
  braced(s, a) { const k = Math.max(0, Math.min(2, (a.step ?? 1) - 1)); /* 더 버티기는 넷째부터도 댄다 */ wood(s, 230, 0, 0.16, 0.07); drum(s, 120, 0, 0.12, 0.14); wood(s, 260, 0.13, 0.18, 0.08); drum(s, 104, 0.13, 0.15, 0.18); iron(s, hz([57, 62, 69][k] + a.key), 0.15, 0.1, 0.7); if (k > 0) pluck(s, [57, 62, 69][k] + a.key, 0.2, 0.5, 0.08); },
  // 껍질이 갈라진다: 마른 딱, 길게 갈라지는 소리, 무릎 꿇는 쿵, 쇠 두 음이 부른다.
  bossCrack(s, a) { s.noise(3000, 0.05, 0.32, { to: 900, q: 0.8, attack: 0.001 }); splinter(s, 9, 0.02, 0.36, 0.2, 2700); creak(s, 210, 120, 0.05, 0.3, 0.09); boom(s, 1.2, 0.34); iron(s, 392, 0.36, 0.12, 0.6); horn(s, 57 + a.key, 0.46, 0.13, 0.11); horn(s, 64 + a.key, 0.6, 0.4, 0.12); },
  // 보스가 쓰러지고 고리가 번진다: 작은 놈들이 줄줄이 넘어간다. 도토리가 쏟아진다.
  bossBurst(s) { s.noise(420, 0.7, 0.4, { to: 1500, q: 0.6, attack: 0.05 }); drum(s, 84, 0.04, 0.2, 0.5); for (let i = 0; i < 8; i++) wood(s, 230 - i * 14, 0.08 + i * 0.05, 0.19 - i * 0.012, 0.07); for (let i = 0; i < 8; i++) wood(s, 520 + (i * 137 % 5) * 90, 0.5 + i * 0.058, 0.055, 0.04); },
  // ---- 5.2.0 책의 다섯 권과 끈끈한 덫: 갈래의 소리가 아니라 저마다의 것이다 ----
  secretSpores(s) { s.noise(1100, 0.5, 0.16, { to: 420, q: 0.6, attack: 0.05 }); [0.02, 0.09, 0.17].forEach((at, i) => s.tone(300 - i * 45, 0.09, 0.07, { at, to: 170, wave: 'triangle', attack: 0.012, wobble: [18, 40] })); },
  secretAfterglow(s) { s.noise(5200, 0.16, 0.13, { to: 2400, q: 1.1, attack: 0.002 }); [0.07, 0.13, 0.2, 0.31].forEach((at, i) => click(s, 2100 + i * 260, at, 0.05)); },
  secretBackroll(s) { boom(s, 0.9); wood(s, 148, 0, 0.2, 0.13); wood(s, 172, 0.09, 0.14, 0.1); creak(s, 150, 96, 0.08, 0.26, 0.08); earth(s, 0.2, 0.9, 0.24, 110); },
  secretLone(s, a) { pluck(s, 57 + a.key, 0, 0.34, 0.08); pluck(s, 64 + a.key, 0.09, 0.6, 0.06); },
  secretMarks(s, a) { for (let i = 0, n = Math.min(4, a.n || 2); i < n; i++) { s.noise(2700 + i * 330, 0.02, 0.17, { at: i * 0.05, q: 2.2, attack: 0.001 }); s.tone(680 + i * 120, 0.05, 0.05, { at: i * 0.05, attack: 0.001 }); } },
  secretTrapjam(s) { wood(s, 330, 0, 0.12, 0.05); s.tone(210, 0.24, 0.12, { at: 0.03, to: 84, wave: 'triangle', attack: 0.012, wobble: [11, 70] }); s.noise(720, 0.2, 0.16, { at: 0.04, to: 260, filter: 'lowpass', attack: 0.012 }); },
  // 문 빗장: 쇠막대가 걸리고 자루가 문에 부딪힌다.
  latched(s) { s.noise(2300, 0.03, 0.26, { q: 1.4, attack: 0.001 }); iron(s, 330, 0.01, 0.13, 0.4); drum(s, 98, 0.03, 0.2, 0.22); wood(s, 170, 0.1, 0.13, 0.1); },

  // ---- 5.2.0 더 버티기 ----
  // 한 번 더 간다: 큰 북이 세 번 당기고 낮은 금관이 열린 5도로 오른다.
  stay(s, a) { [[0, 0.2], [0.3, 0.24], [0.52, 0.3]].forEach(([at, g]) => { drum(s, 82, at, g, 0.5); s.noise(1100, 0.06, g * 0.9, { at, to: 400, q: 0.8, attack: 0.001 }); }); horn(s, 45 + a.key, 0.54, 0.3, 0.13); horn(s, 52 + a.key, 0.82, 0.3, 0.13); horn(s, 57 + a.key, 1.1, 1, 0.13); horn(s, 45 + a.key, 1.1, 1, 0.09); },
  // 거기까지였다: 진 소리가 아니다. 문이 닫히는 쿵 뒤에 내려오던 가락이 다시 올라 넓게 선다. 많이 버텼을수록 끝이 두텁다.
  climbOver(s, a) {
    drum(s, 74, 0, 0.26, 0.7); wood(s, 150, 0.02, 0.18, 0.14);
    [57, 53, 50].forEach((m, i) => horn(s, m + a.key, 0.35 + i * 0.27, 0.25, 0.11));
    [[50, 0.12], [57, 0.1], [62, 0.09]].forEach(([m, g], i) => horn(s, m + a.key, 1.24 + i * 0.05, 1.5, g));
    if ((a.wave ?? 0) >= 10) horn(s, 66 + a.key, 1.5, 1.3, 0.07);
    if ((a.wave ?? 0) >= 15) { iron(s, hz(74 + a.key), 1.5, 0.08, 1.1); drum(s, 90, 1.24, 0.16, 0.5); }
  },

  // ---- 5.2.0 공방 (audio.ui: made, wear, takeOff, barnUp, record) ----
  // 솔방울이 상에 쏟아지고, 망치 셋, 다 된 것이 울린다.
  made(s, a) {
    for (let i = 0; i < 5; i++) wood(s, 430 + (i * 137 % 5) * 70, i * 0.045, 0.06, 0.04);
    [0.3, 0.45, 0.6].forEach((at, i) => { wood(s, 236 + i * 18, at, 0.17, 0.07); s.noise(2600, 0.02, 0.2, { at, q: 1.5, attack: 0.001 }); });
    drum(s, 104, 0.6, 0.15, 0.24); iron(s, hz(69 + a.key), 0.63, 0.09, 0.9); pluck(s, 62 + a.key, 0.7, 0.3, 0.1); pluck(s, 69 + a.key, 0.82, 0.8, 0.1);
  },
  // 천이 스치고 단추가 걸린다.
  wear(s, a) { s.noise(1500, 0.16, 0.13, { to: 3600, q: 0.6, attack: 0.05 }); s.noise(2100, 0.1, 0.1, { at: 0.12, to: 900, q: 0.7, attack: 0.02 }); click(s, 2600, 0.24, 0.12); pluck(s, 64 + a.key, 0.25, 0.16, 0.09); pluck(s, 69 + a.key, 0.35, 0.5, 0.09); },
  takeOff(s, a) { s.noise(3200, 0.18, 0.12, { to: 1200, q: 0.6, attack: 0.03 }); pluck(s, 64 + a.key, 0.1, 0.14, 0.07); pluck(s, 57 + a.key, 0.19, 0.4, 0.07); },
  // 곳간이 한 단 커진다: 들보가 올라가 앉고, 망치가 구르고, 금관이 편다.
  barnUp(s, a) {
    creak(s, 120, 190, 0, 0.34, 0.08); boom(s, 0.9, 0.36); earth(s, 0.38, 0.6, 0.16);
    [0.5, 0.6, 0.7, 0.78, 0.86].forEach((at, i) => wood(s, 210 + i * 16, at, 0.12 + i * 0.012, 0.07));
    [50, 57, 62, 66].forEach((m, i) => horn(s, m + a.key, 0.98 + i * 0.07, 1.1 - i * 0.07, 0.11 - i * 0.015)); iron(s, hz(74 + a.key), 1.05, 0.08, 1);
  },
  // 새 기록: 오르는 세 음과 쇠 종.
  record(s, a) { [57, 62, 66].forEach((m, i) => horn(s, m + a.key, i * 0.13, i > 1 ? 0.8 : 0.12, 0.11)); horn(s, 69 + a.key, 0.4, 0.7, 0.08); iron(s, hz(74 + a.key), 0.28, 0.1, 0.9); drum(s, 100, 0.26, 0.16, 0.3); },

  // ==== 진화 (F2) ====
  // 0 낮은 잡음, 200/270/330 두드림, 460 쿵과 쇠 종. 완성형은 금관이 깔린다. 끝에 종류의 목소리.
  evolveForm(s, a) {
    const top = a.level >= 3;
    s.noise(190, 0.5, top ? 0.2 : 0.15, { to: 620, filter: 'lowpass', attack: 0.34 });
    [0.2, 0.27, 0.33].forEach((at, i) => { s.tone([196, 262, 349][i], 0.075, 0.12, { at, wave: 'triangle', to: [150, 205, 280][i], attack: 0.002 }); s.noise(1500 + i * 500, 0.02, 0.09, { at, q: 1.6, attack: 0.001 }); });
    boom(s, top ? 0.7 : 0.45, 0.46);
    for (const m of top ? [57, 64] : [57]) s.tone(hz(m + a.key), top ? 0.9 : 0.5, 0.075, { at: 0.46, attack: 0.002 });
    if (top) [45, 52, 57].forEach((m, i) => horn(s, m + a.key, 0.5, 0.52, 0.085 - i * 0.012));
    ENDINGS[a.family]?.(s, top ? 1.02 : 0.74, top ? 0.17 : 0.13);
  },
  // 짝 음, 완성형 음, 둘 함께. 꺼지면 거꾸로.
  resonanceOn(s, a) { const [p, f] = [FAMILY_NOTE[a.pair] ?? 54, FAMILY_NOTE[a.family] ?? 59].map(n => n + 12 + a.key); pluck(s, p, 0, 0.34, 0.1); pluck(s, f, 0.16, 0.34, 0.1); pluck(s, p, 0.32, 0.85, 0.085); pluck(s, f, 0.32, 0.85, 0.085); },
  resonanceOff(s, a) { const [p, f] = [FAMILY_NOTE[a.pair] ?? 54, FAMILY_NOTE[a.family] ?? 59].map(n => n + 12 + a.key); pluck(s, f, 0, 0.24, 0.07); pluck(s, p, 0.16, 0.24, 0.065); s.tone(hz(Math.min(p, f) - 5), 0.4, 0.05, { at: 0.32, wave: 'triangle', to: hz(Math.min(p, f) - 8) }); },
  // 산 줄이 는다: 켜진 줄 수만큼 줄을 튕긴다. 잠들면 늘어진다.
  lines(s, a) { for (let i = 0; i < Math.min(3, a.n); i++) pluck(s, 59 + a.key + [0, 5, 7][i], i * 0.075, 0.16, 0.045); },
  asleep(s, a) { s.tone(hz(66 + a.key), 0.5, 0.05, { wave: 'triangle', to: hz(59 + a.key), attack: 0.02 }); s.tone(hz(54 + a.key), 0.55, 0.07, { wave: 'triangle', to: hz(47 + a.key), lp: 900, attack: 0.02 }); s.noise(500, 0.3, 0.04, { at: 0.1, to: 220 }); },

  // ==== 도둑 (F4) ====
  // 자루를 채 간다: 헝겊을 훑고 낮은 두 음이 내려간다.
  thief(s, a) { s.noise(1700, 0.1, 0.12, { to: 3200, q: 1.1, attack: 0.03 }); s.noise(900, 0.08, 0.1, { at: 0.11, to: 400, q: 0.9 }); if (a.n > 1) { s.tone(hz(66), 0.1, 0.075, { at: 0.06, wave: 'square', lp: 1300 }); s.tone(hz(61), 0.2, 0.085, { at: 0.17, wave: 'square', lp: 1100, to: hz(60) }); } },
  // 똑딱: v5.js가 초에 3에서 7까지 부른다. 굴에 가까울수록 높고 크다 (a.near 0-1).
  tick(s, a) { const f = (a.n & 1 ? 610 : 780) * (1 + 0.22 * a.near); s.tone(f, 0.045, (0.055 + 0.045 * a.near) * a.size, { wave: 'triangle', to: f * 0.8, attack: 0.001 }); s.noise(f * 3, 0.012, 0.05 * a.size, { q: 2.5, attack: 0.001 }); },
  // 문턱에서 잡았다: 쿵. 120ms 뒤는 비고, 자루가 곳간에 닿을 때(500ms) 오르는 4도.
  grab(s, a) { boom(s, 0.55); wood(s, 240, 0, 0.16, 0.08); horn(s, 57 + a.key, 0.5, 0.15, 0.11); horn(s, 62 + a.key, 0.65, 0.42, 0.125); s.noise(520, 0.12, 0.13, { at: 0.5, to: 240, filter: 'lowpass' }); },
  // 자루가 돌아온다: 대장이 잡으면 온전한 자루, 초소가 잡으면 반은 쏟은 소리.
  sackWhole(s, a) { s.noise(480, 0.12, 0.15, { to: 220, filter: 'lowpass', attack: 0.003 }); pluck(s, 59 + a.key, 0.05, 0.13, 0.07); pluck(s, 64 + a.key, 0.15, 0.3, 0.075); },
  sackSpilt(s) { s.noise(480, 0.1, 0.12, { to: 220, filter: 'lowpass', attack: 0.003 }); [0.07, 0.11, 0.17, 0.2, 0.28].forEach((at, i) => s.tone([520, 610, 470, 560, 430][i], 0.03, 0.05 - i * 0.006, { at, wave: 'triangle', attack: 0.001 })); },
  // 굴에 닿았다: 흙문이 닫히고 단3도 내려앉는다.
  sackLost(s, a) { drum(s, 98, 0, 0.17, 0.3); earth(s, 0.03, 0.3, 0.16); horn(s, 53 + a.key, 0.12, 0.2, 0.085); horn(s, 50 + a.key, 0.31, 0.5, 0.095); },

  // ==== 보스 (F5) ====
  bossDrum(s, a) { drum(s, 82, 0, 0.27, 0.62); drum(s, 124, 0.015, 0.1, 0.2); if (a.n >= 2) drum(s, 82, 0.2, 0.15, 0.4); },
  bossEnter(s, a) {
    roarOf(s, THROAT[a.enemy] ?? 128, 0.85, 0.15);
    const root = (STING_ROOT[a.enemy] ?? 47) - 5;
    horn(s, root, 0.06, 0.24, 0.13); horn(s, root + 1, 0.32, 0.24, 0.13); horn(s, root, 0.58, 0.95, 0.15); horn(s, root + 7, 0.58, 0.95, 0.075);
    if (a.enemy !== 'bear') drum(s, 78, 0.58, 0.22, 0.7);
    GAIT[a.enemy]?.(s);
  },
  bossTell(s, a) { (TELLS[a.move] ?? TELLS.slam)(s, a); },
  bossBlow(s, a) { BLOWS[a.move](s, a); },
  // 국면이 넘어간다: 북 둘과 목청 하나, 반음 위로 당긴 금관.
  bossPhase(s, a) { drum(s, 88, 0, 0.22, 0.3); drum(s, 88, 0.17, 0.24, 0.45); roarOf(s, (THROAT[a.enemy] ?? 128) * (1 + 0.12 * (a.n - 1)), 0.55, 0.12); horn(s, 47 + a.key, 0.17, 0.3, 0.1); horn(s, 48 + a.key + (a.n > 2 ? 5 : 0), 0.46, 0.6, 0.12); },
  // 배를 드러냈다: 쇠를 때리고 짧게 두 번 오른다. 지금 치라는 소리다.
  bossOpen(s, a) { iron(s, 466, 0, 0.14, 0.42); splinter(s, 3, 0, 0.07, 0.14, 2600); horn(s, 59 + a.key, 0.2, 0.11, 0.12); horn(s, 66 + a.key, 0.33, 0.3, 0.13); },
  // 죽음: 쿵 하나. 그 뒤 300ms는 v5.js가 비운다. 1초에 낮은 금관 셋.
  bossDeath(s, a) { boom(s, 1.2); horn(s, 45 + a.key, 1.0, 0.24, 0.14); horn(s, 50 + a.key, 1.27, 0.24, 0.14); horn(s, 47 + a.key, 1.54, 0.95, 0.16); horn(s, 54 + a.key, 1.54, 0.95, 0.09); drum(s, 78, 1.54, 0.2, 0.7); },
  bossBite(s) { drum(s, 72, 0, 0.26, 0.6); splinter(s, 7, 0.02, 0.34, 0.17, 1900); boom(s, 0.9, 0.16); },

  // ==== 마지막 종과 심장, 이김과 짐 (F6) ====
  lastBell(s) {
    const f = 116.5;
    s.tone(f, 2.6, 0.17, { attack: 0.004 }); s.tone(f * 2, 2.1, 0.12, { attack: 0.004 }); s.tone(f * 2.4, 1.7, 0.1, { attack: 0.003, wobble: [3.1, 7] }); s.tone(f * 3.01, 1.2, 0.075, { attack: 0.003 }); s.tone(f * 5.43, 0.6, 0.05, { attack: 0.002 });
    s.noise(950, 0.05, 0.22, { q: 1.2, attack: 0.001 });
    s.tone(f * 2, 1.7, 0.1, { at: 1.35, attack: 0.004 }); s.tone(f * 2.4, 1.3, 0.08, { at: 1.35, attack: 0.003 }); s.tone(f * 3.01, 0.9, 0.05, { at: 1.35 });
  },
  heart(s) { for (const [at, g] of [[0, 1], [0.2, 0.7]]) { s.tone(72, 0.16, 0.12 * g, { at, to: 48, attack: 0.008 }); s.tone(182, 0.09, 0.075 * g, { at, wave: 'triangle', to: 110, attack: 0.006 }); s.tone(364, 0.07, 0.05 * g, { at, to: 240, attack: 0.006 }); } },
  // 웨이브가 곳간 20 아래로 끝났다: 등불이 하나씩.
  stillHere(s, a) { [0.7, 1.0, 1.3].forEach((at, i) => pluck(s, [47, 54, 59][i] + a.key, at, 0.7, 0.07)); },
  win(s, a) {
    const k = a.key;
    [[59, 0, 0.26], [62, 0.28, 0.26], [66, 0.56, 0.26], [71, 0.84, 0.95]].forEach(([m, at, d]) => { horn(s, m + k - 12, at, d, 0.115); });
    horn(s, 54 + k, 0.84, 0.95, 0.08); horn(s, 47 + k, 0.84, 0.95, 0.09);
    drum(s, 90, 0, 0.18, 0.4); drum(s, 90, 0.84, 0.22, 0.7);
    iron(s, hz(71 + k), 1.12, 0.08, 1.4);
  },
  loss(s, a) { boom(s, 1.05); s.tone(86, 0.8, 0.15, { at: 0.02, to: 40 }); splinter(s, 4, 0.05, 0.3, 0.09, 1300); [[54, 0.65], [50, 1.0], [47, 1.35]].forEach(([m, at], i) => horn(s, m + a.key, at, i === 2 ? 1.1 : 0.32, 0.085)); },

  // ==== 웨이브와 틈 ====
  stage(s, a) { drum(s, 92, 0, 0.17, 0.5); horn(s, 47 + a.key, 0.05, 0.42, 0.085); horn(s, 54 + a.key, 0.48, 0.8, 0.095); },
  waveHorn(s, a) { const last = a.big; horn(s, 47 + a.key, 0, 0.3, 0.12); horn(s, (last ? 48 : 54) + a.key, 0.32, last ? 0.9 : 0.55, 0.13); drum(s, last ? 80 : 104, 0.32, 0.17, 0.4); },
  waveCalled(s, a) { drum(s, 118, 0, 0.17, 0.2); drum(s, 118, 0.14, 0.19, 0.3); horn(s, 54 + a.key, 0.14, 0.26, 0.1); },
  waveDone(s, a) { wood(s, 150, 0, 0.1, 0.12); horn(s, 54 + a.key, 0.06, 0.3, 0.07); horn(s, 47 + a.key, 0.36, 0.55, 0.075); },
  // 숨 돌리는 틈: 바람이 나가고 낮은 음 하나.
  breather(s, a) { wind(s, 1300, 420, 0, 1.1, 0.075, 0.7); pluck(s, 47 + a.key, 0.35, 0.9, 0.075); if (a.big) drum(s, 74, 0.95, 0.15, 0.6); },
  incoming(s) { s.noise(700, 0.14, 0.05, { to: 260, attack: 0.03 }); },
  crowned(s, a) { drum(s, 108, 0, 0.14, 0.25); s.tone(hz(54 + a.key), 0.24, 0.07, { at: 0.03, wave: 'square', lp: 900 }); s.tone(hz(55 + a.key), 0.3, 0.07, { at: 0.22, wave: 'square', lp: 900 }); },

  // ==== 위험 ====
  riskOffer(s, a) { wood(s, 250, 0, 0.1, 0.09); wood(s, 205, 0.12, 0.11, 0.11); s.tone(hz(47 + a.key), 0.9, 0.06, { at: 0.2, wave: 'sawtooth', lp: 520, attack: 0.3 }); s.tone(hz(48 + a.key), 0.9, 0.04, { at: 0.2, wave: 'sawtooth', lp: 520, attack: 0.4 }); },
  riskTaken(s, a) { drum(s, 86, 0, 0.21, 0.4); horn(s, 47 + a.key, 0.05, 0.2, 0.1); horn(s, 53 + a.key, 0.26, 0.5, 0.11); },
  riskPassed(s) { wood(s, 205, 0, 0.09, 0.1); s.noise(900, 0.16, 0.04, { at: 0.06, to: 400, attack: 0.05 }); },

  // ==== 판의 물건 ====
  // 1판 울타리: 금, 받기 둘, 뚫림, 버팀.
  fenceCrack(s) { creak(s, 104, 158, 0, 0.42, 0.1); splinter(s, 5, 0.34, 0.16, 0.2, 2500); wood(s, 180, 0.36, 0.13); },
  fenceHit(s, a) { const n = a.n; boom(s, 0.6 + 0.2 * n); wood(s, 165, 0.01, 0.17, 0.16); splinter(s, 3 + 3 * n, 0.03, 0.16 + 0.1 * n, 0.15, 2100); if (n > 1) creak(s, 88, 132, 0.3, 0.6, 0.1); },
  fenceBreak(s) { boom(s, 1.2); splinter(s, 12, 0.03, 0.62, 0.21, 2400); [0.3, 0.44, 0.52, 0.71, 0.93, 1.08].forEach((at, i) => wood(s, 230 - i * 17, at, 0.14 - i * 0.012, 0.12)); earth(s, 0.12, 0.8, 0.15); },
  fenceHeld(s, a) { boom(s, 0.55); wood(s, 132, 0.02, 0.2, 0.24); iron(s, 330, 0.03, 0.07, 0.5); horn(s, 52 + a.key, 0.26, 0.17, 0.1); horn(s, 57 + a.key, 0.44, 0.5, 0.115); },
  // 2판 바위. 돌은 낮고 갈리며 모서리가 턱턱 닿는다.
  rockReady(s) { s.noise(420, 0.55, 0.15, { to: 250, q: 1.3, attack: 0.16 }); s.tone(148, 0.12, 0.13, { at: 0.42, wave: 'triangle', to: 96 }); click(s, 1500, 0.42, 0.11); },
  rockPush(s) { s.noise(300, 0.6, 0.22, { to: 520, q: 0.9, attack: 0.3 }); drum(s, 74, 0.42, 0.24, 0.5); click(s, 1100, 0.42, 0.14); },
  rockRoll(s, a) { s.noise(230, 0.44, 0.2, { to: 170, filter: 'lowpass', attack: 0.06, hold: 0.6 }); [0, 0.13, 0.29].forEach((at, i) => { s.tone(118 + ((a.n + i) % 3) * 17, 0.1, 0.14, { at, wave: 'triangle', to: 70 }); s.noise(780 + ((a.n * 2 + i) % 4) * 130, 0.035, 0.12, { at, to: 380, q: 1 }); }); },
  rockGone(s) { boom(s, 1.15); s.noise(900, 0.5, 0.15, { at: 0.08, to: 260, q: 0.7 }); [0.24, 0.35, 0.5, 0.72].forEach((at, i) => s.tone(300 - i * 34, 0.05, 0.08 - i * 0.012, { at, wave: 'triangle', to: 190 })); },
  // 5판 통나무 더미. 밧줄이 끊기고 속 빈 나무들이 서로 부딪친다.
  pileReady(s) { creak(s, 126, 96, 0, 0.5, 0.075); wood(s, 220, 0.36, 0.13, 0.12); wood(s, 176, 0.47, 0.12, 0.14); },
  pilePush(s) { [0, 0.1].forEach(at => { s.tone(620, 0.11, 0.11, { at, wave: 'sawtooth', to: 170, lp: 2600, attack: 0.001 }); click(s, 3100, at, 0.16); }); [0.24, 0.33, 0.4, 0.5].forEach((at, i) => wood(s, 250 - i * 22, at, 0.15, 0.14)); },
  pileRoll(s, a) { earth(s, 0, 0.44, 0.13, 170); [0, 0.09, 0.19, 0.31].forEach((at, i) => wood(s, 176 + ((a.n * 3 + i * 2) % 5) * 26, at, 0.11, 0.12)); },
  pileGone(s) { boom(s, 0.95); [0.05, 0.13, 0.25, 0.42, 0.66].forEach((at, i) => wood(s, 240 - i * 24, at, 0.15 - i * 0.018, 0.16)); },
  rollHit(s, a) { const w = Math.min(1.1, 0.55 + 0.06 * a.n); boom(s, w); wood(s, 210, 0.02, 0.14); if (a.big) { iron(s, 220, 0.02, 0.12, 0.6); roarOf(s, a.throat ?? 128, 0.5, 0.12); } },
  // 3판 흙더미: 들썩임, 금, 열림.
  moundStir(s) { [0, 0.19, 0.31].forEach((at, i) => s.noise(520 - i * 90, 0.17, 0.15, { at, to: 170, filter: 'lowpass', attack: 0.04 })); s.tone(88, 0.5, 0.09, { wave: 'triangle', to: 70, wobble: [13, 90] }); },
  moundCrack(s) { splinter(s, 4, 0, 0.14, 0.17, 1300); earth(s, 0.08, 0.5, 0.2, 110); drum(s, 84, 0.08, 0.16, 0.4); },
  moundOpen(s) { boom(s, 1.1); s.noise(210, 0.4, 0.27, { at: 0.03, to: 1300, q: 0.7, attack: 0.05 }); [0.34, 0.41, 0.52, 0.6, 0.77].forEach((at, i) => s.noise(1000 - i * 90, 0.05, 0.1 - i * 0.012, { at, to: 350, q: 0.9 })); s.tone(73, 1.5, 0.11, { at: 0.35, to: 65, wave: 'sawtooth', lp: 480, attack: 0.4, wobble: [4, 40] }); },
  // 4판 소나무: 고르기, 쓰러짐, 삐걱, 치워짐.
  pinesChoose(s) { wind(s, 700, 1300, 0, 1.0, 0.07, 1.2); creak(s, 84, 112, 0.3, 0.7, 0.075); },
  pineFall(s) { splinter(s, 5, 0, 0.3, 0.2, 2700); creak(s, 150, 58, 0.18, 0.78, 0.13); s.noise(1400, 0.62, 0.15, { at: 0.42, to: 3400, q: 0.7, attack: 0.5 }); boom(s, 1.2, 1.02); splinter(s, 7, 1.05, 0.5, 0.14, 1900); [1.3, 1.52].forEach(at => wood(s, 150, at, 0.1, 0.14)); },
  pineCreak(s) { creak(s, 74, 108, 0, 0.62, 0.12); creak(s, 92, 66, 0.78, 0.8, 0.13); splinter(s, 3, 1.35, 0.14, 0.14, 2200); },
  pineCleared(s) { creak(s, 62, 128, 0, 0.44, 0.1); splinter(s, 6, 0.36, 0.22, 0.2, 2300); s.noise(420, 0.7, 0.2, { at: 0.4, to: 190, q: 0.8, attack: 0.15 }); drum(s, 90, 0.86, 0.19, 0.45); },

  // ==== 짓기와 대장 ====
  // 망치 둘, 자리 잡는 쿵, 그 종류의 목소리를 작게.
  place(s, a) { wood(s, 260, 0, 0.12, 0.08); wood(s, 224, 0.105, 0.13, 0.1); drum(s, 112, 0.21, 0.11, 0.18); ENDINGS[a.family]?.(s, 0.34, 0.085); },
  sell(s) { [230, 184, 146].forEach((f, i) => wood(s, f, i * 0.095, 0.11 + i * 0.01, 0.11)); s.noise(600, 0.24, 0.07, { at: 0.2, to: 240 }); },
  refuse(s) { wood(s, 128, 0, 0.13, 0.09); wood(s, 114, 0.12, 0.12, 0.12); },
  // 대장이 초소를 받친다: 손을 얹고 태엽이 감긴다.
  boost(s, a) { wood(s, 190, 0, 0.09, 0.1); [0.09, 0.16, 0.22, 0.27].forEach((at, i) => s.tone(430 + i * 70, 0.03, 0.05, { at, wave: 'square', lp: 2200, attack: 0.001 })); pluck(s, 54 + a.key, 0.3, 0.3, 0.06); },
  logReady(s, a) { drum(s, 124, 0, 0.13, 0.18); drum(s, 124, 0.12, 0.15, 0.25); horn(s, 54 + a.key, 0.12, 0.24, 0.08); },
  honeyReady(s) { s.tone(196, 0.12, 0.05, { to: 262 }); wood(s, 330, 0.09, 0.05, 0.06); },
  honey(s) { s.tone(210, 0.3, 0.14, { to: 78, attack: 0.02, wobble: [9, 110] }); s.noise(480, 0.28, 0.2, { at: 0.04, to: 150, filter: 'lowpass', attack: 0.02 }); wood(s, 300, 0, 0.08, 0.05); },
  logThrow(s) { s.noise(260, 0.44, 0.27, { to: 1900, attack: 0.18 }); wood(s, 170, 0, 0.12, 0.12); },
  logBurst(s) { boom(s, 1.05); splinter(s, 5, 0.05, 0.24, 0.12, 1800); },
  towerStop(s) { s.tone(262, 0.36, 0.09, { to: 131, wave: 'triangle', lp: 1200 }); wood(s, 150, 0.02, 0.12, 0.1); [0.16, 0.25, 0.37].forEach(at => s.tone(400, 0.025, 0.045, { at, wave: 'square', lp: 1600 })); },
  towerWake(s) { [0, 0.05, 0.095].forEach((at, i) => s.tone(330 + i * 90, 0.03, 0.055, { at, wave: 'square', lp: 2000 })); wood(s, 205, 0.14, 0.1, 0.1); },
  strawFall(s) { s.noise(480, 0.32, 0.15, { to: 170, filter: 'lowpass' }); wood(s, 150, 0.17, 0.12, 0.15); wood(s, 122, 0.3, 0.08, 0.12); },
  strawUp(s) { s.noise(900, 0.18, 0.06, { to: 1900, attack: 0.08 }); wood(s, 176, 0.14, 0.08, 0.08); },
  coin(s) { s.tone(1046, 0.05, 0.024, { wave: 'triangle', to: 940, attack: 0.001 }); click(s, 3000, 0, 0.02); },
  tap(s) { s.tone(430, 0.045, 0.06, { wave: 'triangle', to: 300, attack: 0.001 }); click(s, 1900, 0, 0.045); },
  panelOpen(s) { s.noise(700, 0.1, 0.05, { to: 1300, attack: 0.04 }); wood(s, 240, 0.05, 0.06, 0.07); },
  panelClose(s) { s.noise(1200, 0.09, 0.045, { to: 600, attack: 0.03 }); wood(s, 200, 0.045, 0.06, 0.07); },

  // ==== 맞기와 죽음 (F8) ====
  // 죽음은 90-140Hz의 나무 쿵, 개미는 마른 딸깍.
  fall(s, a) { const f = a.f; s.tone(f, 0.13, 0.15, { wave: 'triangle', to: f * 0.62, attack: 0.002 }); s.tone(f * 3.6, 0.07, 0.12, { wave: 'triangle', to: f * 2.6, attack: 0.001, priority: -1 }); s.noise(760, 0.05, 0.17, { to: 380, q: 0.8, attack: 0.001, priority: -1 }); },
  antFall(s, a) { s.noise(2100 + (a.n % 4) * 260, 0.022, 0.3, { to: 1300, q: 1.8, attack: 0.001 }); },
  heavyFall(s) { drum(s, 104, 0, 0.18, 0.28); wood(s, 128, 0.12, 0.12, 0.13); s.noise(420, 0.2, 0.09, { at: 0.12, to: 200, filter: 'lowpass' }); },
  hit(s) { s.noise(820, 0.03, 0.11, { to: 430, attack: 0.001 }); },
  armor(s) { s.tone(740, 0.05, 0.04, { wave: 'square', to: 690, lp: 2600, attack: 0.001 }); click(s, 2900, 0, 0.045); },
  crit(s) { wood(s, 330, 0, 0.09, 0.05); click(s, 3300, 0, 0.09); },

  // ==== 쏘기. 단계가 오를수록 낮고 굵다 (a.lv) ====
  sling(s, a) { s.tone(330 - 30 * a.lv, 0.07, 0.11, { wave: 'triangle', to: 130, attack: 0.001 }); s.noise(1500, 0.05, 0.14, { to: 2700, attack: 0.002 }); },
  rapid(s, a) { for (const at of [0, 0.038, 0.08]) s.tone(270 - 22 * a.lv + at * 500, 0.035, 0.085, { wave: 'triangle', to: 140, at, attack: 0.001 }); s.noise(1900, 0.09, 0.06, { to: 3000 }); },
  sniper(s, a) { s.noise(2700, 0.075, 0.18, { to: 520, attack: 0.001 }); s.tone(190 - 18 * a.lv, 0.16 + 0.03 * a.lv, 0.14, { to: 68, attack: 0.001 }); s.tone(392, 0.09, 0.045, { wave: 'sawtooth', lp: 1500, attack: 0.001 }); },
  cannon(s, a) { s.tone(166 - 14 * a.lv, 0.24, 0.2, { to: 48, attack: 0.002 }); s.noise(1300, 0.14, 0.3, { to: 300, filter: 'lowpass', attack: 0.001 }); s.noise(700, 0.06, 0.16, { q: 0.8, attack: 0.001, priority: -1 }); },
  mortar(s, a) { s.tone(128 - 8 * a.lv, 0.22, 0.2, { to: 52, attack: 0.003 }); s.noise(620, 0.15, 0.3, { to: 300, attack: 0.003, q: 0.6 }); wood(s, 260, 0, 0.07, 0.04); },
  shard(s) { [1500, 2150].forEach((f, i) => s.noise(f, 0.03, 0.18, { at: i * 0.03, to: f * 0.6, q: 2.2, attack: 0.001 })); },
  jet(s) { s.noise(620, 0.24, 0.17, { to: 2100, hold: 0.24, q: 0.7 }); s.tone(210, 0.12, 0.05, { to: 330, wave: 'triangle' }); },
  bee(s) { s.tone(204, 0.12, 0.055, { wave: 'sawtooth', to: 176, lp: 900, attack: 0.024, hold: 0.35, wobble: [34, 65] }); },
  hornet(s) { s.tone(122, 0.2, 0.075, { wave: 'sawtooth', to: 102, lp: 760, attack: 0.024, hold: 0.35, wobble: [29, 75] }); },
  puff(s) { s.noise(1300, 0.15, 0.13, { to: 620, attack: 0.02, q: 1 }); },
  throwAcorn(s) { s.noise(1150, 0.15, 0.065, { to: 520, attack: 0.025, q: 1.2 }); wood(s, 280, 0, 0.045, 0.05); },
  falling(s) { s.noise(2300, 0.18, 0.05, { to: 900, attack: 0.05, q: 1.6 }); },
  blastSmall: s => boom(s, 0.22),
  blast: s => boom(s, 0.55),
  blastBig: s => boom(s, 0.95),
  burstAir(s) { s.noise(2400, 0.2, 0.1, { to: 520, filter: 'lowpass', attack: 0.004 }); s.tone(210, 0.11, 0.06, { to: 110, wave: 'triangle' }); },
  bolt(s, a) { const p = a.n; s.noise(3100, 0.07 * p, 0.13, { to: 760, q: 1, attack: 0.001 }); s.tone(760 / p, 0.08 * p, 0.05, { wave: 'square', to: 105, lp: 2200, wobble: [58, 105], attack: 0.001 }); if (p > 1.5) s.tone(118, 0.24, 0.13, { at: 0.03, to: 46 }); },
  splash(s) { s.noise(1700, 0.22, 0.13, { to: 360, filter: 'lowpass', attack: 0.02 }); s.tone(280, 0.09, 0.04, { at: 0.05, to: 420 }); },
  frost(s) { s.noise(2500, 0.14, 0.06, { to: 1200, attack: 0.01 }); [1175, 1568].forEach((f, i) => s.tone(f, 0.16, 0.026, { at: i * 0.035, attack: 0.002 })); },
  rattle(s) { [410, 350, 300].forEach((f, i) => wood(s, f, i * 0.05, 0.05, 0.05)); },
  chime(s, a) { iron(s, hz([66, 69, 71][a.n % 3] + a.key), 0, 0.045, 0.7); },
  trapLay(s) { s.noise(1100, 0.05, 0.08, { to: 500 }); },
  trapSnap(s, a) { const w = a.big ? 1 : 0; s.noise(2900 - 900 * w, 0.03, 0.12, { to: 900, q: 1.1, attack: 0.001 }); s.tone(420 - 170 * w, 0.075 + 0.08 * w, 0.1 + 0.05 * w, { wave: 'triangle', to: 150, attack: 0.001 }); s.tone(1350, 0.035, 0.03, { wave: 'square', lp: 3400, attack: 0.001, priority: -1 }); if (w) boom(s, 0.7, 0.02); },

  // ==== 완성형의 새 능력 ====
  pierce(s) { s.noise(3400, 0.2, 0.15, { to: 900, q: 1.4, attack: 0.002 }); iron(s, 392, 0.02, 0.08, 0.3); s.tone(150, 0.2, 0.13, { to: 62 }); },
  volley(s) { for (let i = 0; i < 7; i++) { s.noise(2100 - (i % 3) * 300, 0.045, 0.085, { at: i * 0.035, to: 3100, attack: 0.004 }); } s.tone(220, 0.16, 0.1, { wave: 'triangle', to: 105 }); },
  ember(s) { s.noise(620, 0.5, 0.1, { to: 1000, q: 0.7, attack: 0.12 }); [0.1, 0.19, 0.33].forEach((at, i) => click(s, 2500 - i * 350, at, 0.055)); },
  shards(s) { for (let i = 0; i < 4; i++) s.noise(3000 - i * 330, 0.035, 0.1, { at: i * 0.022, to: 1300, q: 1.9, attack: 0.001 }); s.tone(240, 0.08, 0.08, { to: 120, wave: 'triangle' }); },
  ice(s) { splinter(s, 5, 0, 0.2, 0.1, 4200); s.tone(1318, 0.42, 0.035, { attack: 0.004 }); s.tone(880, 0.3, 0.035, { at: 0.06, to: 850 }); },
  tide(s) { s.noise(380, 0.85, 0.24, { to: 1500, q: 0.6, attack: 0.4 }); s.tone(92, 0.7, 0.12, { to: 58, attack: 0.15 }); },
  swarm(s) { s.tone(168, 0.36, 0.065, { wave: 'sawtooth', to: 224, lp: 1200, attack: 0.1, wobble: [37, 85] }); },
  venom(s) { s.noise(3000, 0.24, 0.07, { to: 1500, attack: 0.03 }); s.tone(150, 0.2, 0.07, { to: 310, wobble: [15, 90] }); },
  thunder(s) { s.noise(5000, 0.05, 0.22, { to: 1800, q: 0.6, attack: 0.001 }); boom(s, 1, 0.02); s.noise(380, 0.7, 0.14, { at: 0.12, to: 130, filter: 'lowpass', hold: 0.2 }); },
  glare(s) { s.tone(1244, 0.3, 0.035, { to: 1661, attack: 0.08 }); s.noise(5200, 0.2, 0.03, { attack: 0.06, q: 1.4 }); },
  seeds(s) { for (let i = 0; i < 4; i++) s.noise(1500 + i * 420, 0.09, 0.11, { at: i * 0.05, to: 900, q: 1.6, attack: 0.02 }); },
  tollWake(s, a) { iron(s, hz(59 + a.key), 0, 0.08, 0.9); iron(s, hz(66 + a.key), 0.09, 0.05, 0.7); },
  // ==== 상태 ====
  hold(s) { s.tone(880, 0.12, 0.022, { to: 1320, attack: 0.004 }); s.noise(3400, 0.05, 0.03, { attack: 0.002 }); },
  peek(s) { s.noise(520, 0.08, 0.13, { to: 900, attack: 0.01 }); click(s, 1500, 0.04, 0.045); },
  dive(s) { s.noise(700, 0.09, 0.11, { to: 280, attack: 0.01 }); },
  shell(s) { wood(s, 420, 0, 0.08, 0.05); wood(s, 300, 0.04, 0.09, 0.09); },
  drip(s) { s.tone(300, 0.06, 0.02, { to: 380 }); },
  crackle(s) { click(s, 2500, 0, 0.032); click(s, 1800, 0.04, 0.026); },
  mend(s) { s.tone(330, 0.16, 0.024, { to: 392, attack: 0.05 }); },
  tumble(s) { [0, 0.07, 0.13].forEach(at => s.noise(560, 0.05, 0.14, { at, to: 300, q: 0.9 })); },
  net(s) { s.noise(1500, 0.12, 0.07, { to: 500, attack: 0.01 }); wood(s, 170, 0.12, 0.08, 0.08); },
  sniff(s) { [0, 0.085].forEach(at => s.noise(2100, 0.055, 0.05, { at, to: 1200, q: 2 })); s.tone(130, 0.08, 0.07, { at: 0.17, to: 90, wave: 'triangle' }); },
};
