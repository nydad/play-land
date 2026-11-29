import { ROADS } from './map.js';

// v4: 8 stages of 6 waves, built from the 50 waves authored for the five-chapter game (c-w below is old
// chapter c, wave w). Wave 6 of every stage is its finale. Stages 1-2 use the left road only; from stage 3
// every wave comes out of both burrows: each side carries 40-60 % of the wave's health and the heavier
// half changes sides from wave to wave. A boss walks one road; two in a wave take one road each.
const [L, R] = ROADS;
// Group order is also the checkpoint index for crowned elites. Delay is the first departure.
// Every helper takes the road its animals leave by first.
function line(side, enemy, count, first, last, elite = false) {
  return { enemy, count, interval: count > 1 ? (last - first) / (count - 1) : 1, path: side, delay: first, elite,
    ...(['mouse','weasel','crow'].includes(enemy) && { pack:true }),
    ...(enemy === 'weasel' && { minInterval: 0.6 }) };
}
const ants = (side, count, delay) => ({ enemy:'ant', count, pack:true, interval:0.15, minInterval:0.15, path:side, delay, elite:false });
const bendAnts = (side, count, delay) => ({ ...ants(side,count,delay), interval:0.8 });
const runners = (side, count, delay, gap = 0.84) =>
  ({ enemy:'weasel', count, pack:true, interval:gap, minInterval:gap, path:side, delay, elite:false });
const boss = (side, enemy, delay) => line(side,enemy,1,delay,delay);
const wave = (...groups) => ({ groups });
const lesson = (tip, ...groups) => ({ groups, tip });

export const WAVES = [
  // Stage 1 (1-1, 1-2, 1-3, 1-5, 1-7, 1-8): the left road alone.
  [
    lesson('들쥐가 굴에서 나와요. 곳간에 닿으면 도토리를 물어 가요. 길을 많이 덮는 자리에 새총을 세워요.', line(L, 'mouse', 6, 0, 28)),
    lesson('굴의 흙먼지 속에서는 적이 느려지지 않고 범위 피해도 절반만 받아요. 굽이에서 밤송이로 개미 떼를 맞혀요.', ants(L, 2, 0), line(L, 'mouse', 5, 6, 27), ants(L, 4, 23)),
    lesson('족제비가 곳간 앞에서 더 빨라져요. 굽이의 새총으로 일찍 막아요.', runners(L, 2, 0), line(L, 'mouse', 3, 8, 26), bendAnts(L, 5, 16), runners(L, 2, 18)),
    // From here the ants come as tight swarms (one chestnut shell pops many) while weasel files
    // overlap them, so a lone sling drowns in ants and a lone cannon lets the weasels through.
    { ...lesson('족제비 무리에 왕관이 보여요. 대장 족제비는 네 배 튼튼해요.', ants(L, 6, 0), runners(L, 3, 2), runners(L, 3, 12), ants(L, 5, 23), runners(L, 3, 24)), champions: 1 },
    wave(runners(L, 3, 0), ants(L, 5, 8), runners(L, 3, 9), runners(L, 3, 20), ants(L, 4, 30), runners(L, 2, 31), line(L, 'mouse', 1, 15, 15)),
    lesson('멧돼지가 포효하면 초소 곁으로 가서 깨워요. 뒤따르는 족제비도 살펴요.', boss(L, 'boar', 25), line(L, 'mouse', 2, 3, 24), ants(L, 5, 6), runners(L, 4, 0), runners(L, 3, 10), ants(L, 6, 21), runners(L, 3, 23), runners(L, 3, 30)),
  ],
  // Stage 2 (2-1, 2-2, 2-4, 2-6, 2-9, 2-10): still the left road.
  [
    lesson('숲길의 흙더미가 움직여요. 반딧불 등으로 두더지를 찾아요.', line(L, 'mole', 1, 0, 0), line(L, 'mouse', 11, 9, 39)),
    lesson('숲길로 단단한 달팽이가 와요. 반딧불 등 곁에 밤송이 대포를 세워요.', line(L, 'snail', 1, 0, 0), line(L, 'snail', 1, 10, 10), line(L, 'weasel', 8, 12, 38), line(L, 'weasel', 2, 18, 30)),
    lesson('너구리가 도토리를 주워 가요. 길을 따라 먼저 주워요.', line(L, 'raccoon', 3, 0, 8), line(L, 'raccoon', 3, 16, 40), line(L, 'weasel', 4, 20, 31), line(L, 'weasel', 2, 22, 33)),
    wave(line(L, 'mole', 3, 0, 32), line(L, 'mouse', 4, 9, 26), line(L, 'raccoon', 4, 12, 40), ants(L, 3, 29), ants(L, 3, 42)),
    wave(line(L, 'mole', 1, 0, 0), line(L, 'mole', 1, 23, 23), line(L, 'mouse', 7, 6, 36), line(L, 'snail', 3, 10, 46), line(L, 'weasel', 3, 29, 34), ants(L, 4, 35), ants(L, 5, 47), line(L, 'weasel', 2, 39, 39.65)),
    lesson('두더지 왕이 초소 밑으로 숨어요. 흔들리는 초소 곁에 잠깐 서요.', boss(L, 'moleking', 40), line(L, 'snail', 3, 5, 44), line(L, 'snail', 2, 12, 30), line(L, 'mole', 3, 13, 38), line(L, 'mouse', 7, 20, 48), line(L, 'raccoon', 3, 38, 52)),
  ],
  // Stage 3 (3-1, 3-2, 3-4, 3-6, 3-9, 3-10): the right burrow opens. Heavier half: R, L, R, L, R, L.
  [
    lesson('까마귀가 오른쪽 숲길 위로 날아와요. 그 길에 새총이나 벌집을 세워요.', line(R, 'crow', 3, 0, 8), line(R, 'snail', 4, 16, 41.5), line(L, 'raccoon', 3, 22, 36), line(L, 'mole', 4, 18, 25.5)),
    lesson('애벌레가 가던 길에 나비 둘이 남아요. 그 길에서도 하늘을 지켜요.', line(L, 'caterpillar', 3, 0, 8), line(L, 'mole', 6, 16, 43), line(R, 'mole', 4, 18, 42), line(R, 'crow', 7, 24, 39)),
    wave(line(R, 'snail', 7, 0, 33), line(L, 'crow', 9, 11, 40), line(L, 'weasel', 10, 28, 45)),
    wave(line(R, 'caterpillar', 9, 0, 36), line(L, 'snail', 8, 8, 40), ants(R, 17, 44)),
    wave(line(L, 'caterpillar', 10, 0, 40), line(R, 'raccoon', 3, 14, 32), line(R, 'snail', 9, 8, 46), line(L, 'crow', 9, 28, 50)),
    lesson('까마귀 왕이 도토리 더미를 노려요. 줍는 길에 벌집도 응원해요.', boss(R, 'crowking', 40), line(L, 'snail', 12, 4, 43), line(R, 'caterpillar', 12, 12, 47), line(R, 'crow', 11, 21, 51), line(R, 'mouse', 5, 28, 37.6), line(L, 'mouse', 5, 19, 31)),
  ],
  // Stage 4 (4-1, 4-2, 4-4, 4-6, 4-9, 4-10). Heavier half: L, R, L, R, L, R.
  [
    lesson('갑옷 입은 장수풍뎅이가 와요. 번개 버섯은 두꺼운 갑옷도 뚫어요.', line(L, 'beetle', 3, 0, 10), line(L, 'snail', 6, 17, 44), line(R, 'snail', 4, 20, 41), line(R, 'crow', 15, 24, 41)),
    lesson('고슴도치가 굽잇길을 공처럼 굴러요. 벌의 독과 버섯 번개로 막아요.', line(R, 'hedgehog', 4, 0, 9), line(R, 'beetle', 5, 17, 45), line(L, 'beetle', 2, 22, 40), line(L, 'crow', 14, 28, 42)),
    lesson('무당벌레는 곁에 있는 친구를 치료해요. 대장이 먼저 찾아가요.', line(L, 'ladybug', 4, 0, 8), line(L, 'beetle', 8, 17, 44), line(R, 'snail', 10, 22, 47)),
    wave(line(L, 'hedgehog', 16, 0, 36), line(R, 'beetle', 9, 9, 44), line(L, 'crow', 7, 26, 48.8), line(R, 'crow', 3, 31, 32.1)),
    wave(line(L, 'beetle', 12, 0, 40), line(L, 'ladybug', 12, 7, 41), line(R, 'snail', 12, 17, 48), line(R, 'crow', 16, 28, 52)),
    lesson('대왕 풍뎅이는 껍데기가 깨지면 날아요. 굽이에도 하늘 초소를 세워요.', boss(L, 'kingbeetle', 40), line(R, 'beetle', 15, 4, 42), line(L, 'hedgehog', 15, 12, 45.6), line(L, 'caterpillar', 16, 21, 49), line(R, 'crow', 12, 31, 54), line(L, 'snail', 6, 14, 40.5)),
  ],
  // Stage 5 (5-1 ... 5-5, then 5-6's escort with the boar and the mole king). Heavier half: R, L, R, L, R, L.
  [
    lesson('왕관 쓴 장수풍뎅이가 서리 내린 숲길로 와요. 햇살 거울로 오래 비춰요.', line(R, 'beetle', 1, 0, 0, true), line(R, 'beetle', 10, 12, 47), line(L, 'beetle', 6, 15, 45), line(L, 'snail', 10, 18, 44), line(L, 'crow', 12, 25, 47), line(R, 'crow', 6, 26, 31, true)),
    wave(line(L, 'beetle', 15, 0, 41), line(R, 'hedgehog', 18, 7, 43), line(R, 'mouse', 8, 13, 35), line(R, 'crow', 16, 16, 48), line(R, 'crow', 13, 27, 50)),
    wave(line(R, 'beetle', 17, 0, 43), line(L, 'mole', 20, 8, 46), line(L, 'hedgehog', 12, 17, 50), line(R, 'crow', 18, 27, 53), line(L, 'snail', 2, 10, 28, true)),
    wave(line(L, 'beetle', 17, 0, 43.2), line(R, 'ladybug', 18, 6, 40), line(L, 'caterpillar', 24, 15, 49), line(R, 'crow', 16, 26, 55), line(R, 'crow', 1, 32, 32, true), line(R, 'beetle', 3, 21, 24, true)),
    wave(line(R, 'beetle', 20, 0, 44), line(L, 'snail', 20, 9, 50), line(L, 'hedgehog', 16, 19, 54), ants(L, 18, 31), line(R, 'weasel', 12, 34, 50), line(R, 'crow', 6, 37, 57)),
    lesson('멧돼지와 두더지 왕이 양쪽 굴에서 함께 와요. 놀란 초소부터 깨우고 반딧불 등을 살펴요.', boss(R, 'boar', 18), boss(L, 'moleking', 44), line(L, 'beetle', 18, 0, 45.9), line(L, 'snail', 22, 7, 50), line(R, 'hedgehog', 13, 16, 53), line(L, 'crow', 18, 26, 58), line(R, 'crow', 12, 34, 55, true), line(R, 'beetle', 4, 32, 35, true)),
  ],
  // Stage 6 (5-6, 5-7, 5-8, 4-8 at this stage's size, 5-9, then 5-9's escort with the crow king and the
  // king beetle). Heavier half: L, R, L, R, L, R.
  [
    wave(line(L, 'beetle', 18, 0, 45.9), line(R, 'snail', 22, 7, 50), line(L, 'hedgehog', 13, 16, 53), line(L, 'crow', 18, 26, 58), line(L, 'crow', 12, 34, 55, true), line(R, 'beetle', 4, 32, 35, true)),
    wave(line(R, 'beetle', 24, 0, 46), line(L, 'ladybug', 20, 5, 45), line(L, 'hedgehog', 28, 13, 54), line(L, 'caterpillar', 20, 22, 57), line(R, 'crow', 11, 33, 60)),
    wave(line(L, 'beetle', 21, 0, 47), line(L, 'beetle', 4, 28, 35), line(R, 'snail', 30, 8, 53), line(L, 'raccoon', 24, 16, 55), line(L, 'crow', 22, 26, 60), line(R, 'crow', 15, 37, 58, true)),
    wave(line(R, 'beetle', 17, 0, 39), line(L, 'beetle', 12, 2, 38), line(R, 'mole', 43, 9, 44), line(L, 'hedgehog', 40, 21, 50.7)),
    wave(line(L, 'beetle', 25, 0, 48), line(L, 'hedgehog', 30, 7, 55), line(R, 'mole', 28, 14, 56), line(R, 'caterpillar', 24, 23, 60), line(L, 'crow', 20, 36, 62), line(R, 'beetle', 4, 31, 36.4, true)),
    lesson('까마귀 왕과 대왕 풍뎅이가 양쪽 굴에서 함께 와요. 두 길 모두 하늘을 지켜요.', boss(L, 'crowking', 16), boss(R, 'kingbeetle', 44), line(R, 'beetle', 25, 0, 48), line(L, 'hedgehog', 30, 7, 55), line(L, 'mole', 28, 14, 56), line(L, 'caterpillar', 24, 23, 60), line(L, 'crow', 20, 36, 62), line(R, 'beetle', 4, 31, 36.4, true)),
  ],
  // Stage 7 (3-8 and 4-7 at this stage's size, 5-10, 5-11, a late mix with new crowned kinds, then 5-11's
  // escort with the boar, the mole king and the crow king). Heavier half: R, L, R, L, R, L.
  [
    wave(line(R, 'raccoon', 63, 0, 37), line(L, 'mole', 76, 9, 45), line(R, 'crow', 32, 7, 18), line(R, 'crow', 38, 23, 36), line(L, 'crow', 32, 39, 51)),
    wave(line(L, 'snail', 46, 0, 36), line(R, 'beetle', 28, 7, 44), line(L, 'ladybug', 37, 20, 50)),
    wave(line(R, 'beetle', 16, 0, 50), line(L, 'beetle', 7, 6, 39), line(L, 'hedgehog', 24, 19, 50), line(L, 'ladybug', 24, 14, 49.65), line(R, 'snail', 32, 13, 55), line(L, 'raccoon', 19, 21, 58), line(R, 'crow', 26, 30, 61), line(L, 'crow', 6, 40, 64, true), line(R, 'crow', 6, 16, 33)),
    wave(line(L, 'beetle', 32, 0, 52), line(R, 'hedgehog', 36, 6, 55), line(L, 'snail', 28, 12, 58), line(R, 'mole', 22, 19, 61), line(R, 'crow', 19, 28, 63), line(R, 'crow', 6, 39, 65, true), line(R, 'beetle', 3, 33, 36, true)),
    wave(line(R, 'beetle', 22, 0, 50), line(L, 'beetle', 9, 6, 46), line(L, 'snail', 30, 4, 54), line(R, 'hedgehog', 18, 8, 52), line(L, 'ladybug', 22, 10, 50), line(R, 'raccoon', 26, 14, 56), line(L, 'hedgehog', 16, 18, 55), line(R, 'crow', 28, 26, 62), line(R, 'mole', 4, 30, 39, true), line(L, 'hedgehog', 4, 34, 43, true)),
    lesson('멧돼지와 두더지 왕, 까마귀 왕이 차례로 와요. 두 길이 만나는 곳에서 막아요.', boss(R, 'boar', 4), boss(L, 'moleking', 33), boss(R, 'crowking', 62), line(L, 'beetle', 32, 0, 52), line(R, 'hedgehog', 36, 6, 55), line(R, 'snail', 28, 12, 58), line(L, 'mole', 22, 19, 61), line(L, 'crow', 19, 28, 63), line(L, 'crow', 6, 39, 65, true), line(R, 'beetle', 3, 33, 36, true)),
  ],
  // Stage 8 (5-8, 5-9, 5-10, 5-11, 5-11 with more crowned elites, then 5-12: the bear). Heavier half: L, R, L, R, L, R.
  [
    wave(line(R, 'beetle', 21, 0, 47), line(R, 'beetle', 4, 28, 35), line(L, 'snail', 30, 8, 53), line(L, 'raccoon', 24, 16, 55), line(L, 'crow', 22, 26, 60), line(L, 'crow', 15, 37, 58, true)),
    wave(line(L, 'beetle', 25, 0, 48), line(R, 'hedgehog', 30, 7, 55), line(R, 'mole', 28, 14, 56), line(L, 'caterpillar', 24, 23, 60), line(R, 'crow', 20, 36, 62), line(R, 'beetle', 4, 31, 36.4, true)),
    wave(line(L, 'beetle', 16, 0, 50), line(L, 'beetle', 7, 6, 39), line(L, 'hedgehog', 24, 19, 50), line(R, 'ladybug', 24, 14, 49.65), line(R, 'snail', 32, 13, 55), line(R, 'raccoon', 19, 21, 58), line(R, 'crow', 26, 30, 61), line(L, 'crow', 6, 40, 64, true), line(R, 'crow', 6, 16, 33)),
    wave(line(R, 'beetle', 32, 0, 52), line(L, 'hedgehog', 36, 6, 55), line(L, 'snail', 28, 12, 58), line(L, 'mole', 22, 19, 61), line(L, 'crow', 19, 28, 63), line(L, 'crow', 6, 39, 65, true), line(R, 'beetle', 3, 33, 36, true)),
    wave(line(L, 'beetle', 32, 0, 52), line(R, 'hedgehog', 36, 6, 55), line(R, 'snail', 28, 12, 58), line(R, 'mole', 22, 19, 61), line(L, 'crow', 19, 28, 63), line(R, 'crow', 8, 39, 65, true), line(L, 'beetle', 4, 33, 37, true), line(R, 'snail', 2, 16, 24, true), line(L, 'hedgehog', 3, 22, 30, true)),
    lesson('곰이 숲길을 따라와요. 함께 오는 무리도 곳간 앞에서 막아요!', boss(L, 'bear', 30), line(R, 'beetle', 38, 2, 51), line(L, 'beetle', 9, 34, 59), line(L, 'snail', 22, 6, 55), line(R, 'hedgehog', 40, 10, 56), line(L, 'ladybug', 26, 12, 50), line(L, 'caterpillar', 24, 17, 61), line(L, 'crow', 30, 24, 64), ants(L, 18, 32), line(R, 'crow', 4, 18, 34), line(L, 'crow', 14, 36, 67, true)),
  ],
];
