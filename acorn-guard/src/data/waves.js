import { ROAD_ID } from './map.js';

// Group order is also the checkpoint index for crowned elites. Delay is the first departure.
function line(enemy, count, first, last, elite = false) {
  return { enemy, count, interval: count > 1 ? (last - first) / (count - 1) : 1, path: ROAD_ID, delay: first, elite,
    ...(['mouse','weasel','crow'].includes(enemy) && { pack:true }),
    ...(enemy === 'weasel' && { minInterval: 0.6 }) };
}
const ants = (count, delay) => ({ enemy:'ant', count, pack:true, interval:0.15, minInterval:0.15, path:ROAD_ID, delay, elite:false });
const bendAnts = (count, delay) => ({ ...ants(count,delay), interval:0.8 });
const runners = (count, delay, gap = 0.84) =>
  ({ enemy:'weasel', count, pack:true, interval:gap, minInterval:gap, path:ROAD_ID, delay, elite:false });
const boss = (enemy, delay) => line(enemy,1,delay,delay);
const wave = (...groups) => ({ groups });
const lesson = (tip, ...groups) => ({ groups, tip });

export const WAVES = [
  [
    lesson('들쥐가 굴에서 나와요. 곳간에 닿으면 도토리를 물어 가요. 길을 많이 덮는 발판에 새총을 세워요.', line('mouse', 6, 0, 28)),
    lesson('굴의 흙먼지 속에서는 적이 느려지지 않고 범위 피해도 절반만 받아요. 굽이에서 밤송이로 개미 떼를 맞혀요.', ants(2, 0), line('mouse', 5, 6, 27), ants(4, 23)),
    lesson('족제비가 곳간 앞에서 더 빨라져요. 굽이의 새총으로 일찍 막아요.', runners(2, 0), line('mouse', 3, 8, 26), bendAnts(5, 16), runners(2, 18)),
    // From wave 4 the ants come as tight swarms (one chestnut shell pops many) while weasel files
    // overlap them, so a lone sling drowns in ants and a lone cannon lets the weasels through.
    wave(runners(3, 0), ants(5, 10), runners(2, 11), runners(2, 22), line('mouse', 2, 4, 24)),
    { ...lesson('족제비 무리에 왕관이 보여요. 대장 족제비는 네 배 튼튼해요.', ants(6, 0), runners(3, 2), runners(3, 12), ants(5, 23), runners(3, 24)), champions: 1 },
    wave(runners(3, 0), runners(3, 11), ants(6, 18), runners(3, 21), line('mouse', 2, 10, 32)),
    wave(runners(3, 0), ants(5, 8), runners(3, 9), runners(3, 20), ants(4, 30), runners(2, 31), line('mouse', 1, 15, 15)),
    lesson('멧돼지가 포효하면 초소 곁으로 가서 깨워요. 뒤따르는 족제비도 살펴요.', boss('boar', 25), line('mouse', 2, 3, 24), ants(5, 6), runners(4, 0), runners(3, 10), ants(6, 21), runners(3, 23), runners(3, 30)),
  ],
  [
    lesson('새 굽이의 흙더미가 움직여요. 반딧불 등으로 두더지를 찾아요.', line('mole', 1, 0, 0), line('mouse', 11, 9, 39)),
    lesson('숲길로 단단한 달팽이가 와요. 반딧불 등 곁에 밤송이 대포를 세워요.', line('snail', 1, 0, 0), line('snail', 1, 10, 10), line('weasel', 8, 12, 38), line('weasel', 2, 18, 30)),
    wave(line('snail', 2, 0, 18), line('mole', 1, 10, 10), line('mole', 2, 26, 39), ants(4, 28), ants(4, 38)),
    lesson('너구리가 도토리를 주워 가요. 길을 따라 먼저 주워요.', line('raccoon', 3, 0, 8), line('raccoon', 3, 16, 40), line('weasel', 4, 20, 31), line('weasel', 2, 22, 33)),
    wave(line('snail', 3, 0, 30), line('weasel', 8, 8, 38), ants(2, 16), ants(4, 29), ants(2, 40)),
    wave(line('mole', 3, 0, 32), line('mouse', 4, 9, 26), line('raccoon', 4, 12, 40), ants(3, 29), ants(3, 42)),
    wave(line('snail', 3, 0, 36), line('weasel', 3, 27, 31.8), ants(4, 5), ants(4, 37), line('mole', 2, 20, 44), line('mole', 1, 34, 34), line('weasel', 2, 31, 31.6)),
    wave(line('raccoon', 5, 0, 33), line('snail', 3, 8, 41), line('weasel', 6, 30, 46)),
    wave(line('mole', 1, 0, 0), line('mole', 1, 23, 23), line('mouse', 7, 6, 36), line('snail', 3, 10, 46), line('weasel', 3, 29, 34), ants(4, 35), ants(5, 47), line('weasel', 2, 39, 39.65)),
    lesson('두더지 왕이 초소 밑으로 숨어요. 흔들리는 초소 곁에 잠깐 서요.', boss('moleking', 40), line('snail', 3, 5, 44), line('snail', 2, 12, 30), line('mole', 3, 13, 38), line('mouse', 7, 20, 48), line('raccoon', 3, 38, 52)),
  ],
  [
    lesson('까마귀가 숲길 위로 날아와요. 그 길에 새총이나 벌집을 세워요.', line('crow', 3, 0, 8), line('snail', 4, 16, 41.5), line('raccoon', 3, 22, 36), line('mole', 4, 18, 25.5)),
    lesson('애벌레가 가던 길에 나비 둘이 남아요. 그 길에서도 하늘을 지켜요.', line('caterpillar', 3, 0, 8), line('mole', 10, 16, 43), line('crow', 7, 24, 39)),
    wave(line('caterpillar', 8, 0, 33), line('crow', 8, 9, 39), line('snail', 3, 22, 44)),
    wave(line('snail', 7, 0, 33), line('crow', 9, 11, 40), line('weasel', 10, 28, 45)),
    wave(line('mole', 10, 0, 34), line('raccoon', 8, 9, 42), line('crow', 8, 27, 46)),
    wave(line('caterpillar', 9, 0, 36), line('snail', 8, 8, 40), ants(17, 44)),
    wave(line('snail', 9, 0, 37), line('caterpillar', 8, 10, 43), line('crow', 7, 26, 48)),
    wave(line('raccoon', 10, 0, 37), line('mole', 12, 9, 45), line('crow', 5, 7, 18), line('crow', 6, 23, 36), line('crow', 5, 39, 51)),
    wave(line('caterpillar', 10, 0, 40), line('raccoon', 3, 14, 32), line('snail', 9, 8, 46), line('crow', 9, 28, 50)),
    lesson('까마귀 왕이 도토리 더미를 노려요. 줍는 길에 벌집도 응원해요.', boss('crowking', 40), line('snail', 12, 4, 43), line('caterpillar', 12, 12, 47), line('crow', 11, 21, 51), line('mouse', 5, 28, 37.6), line('mouse', 5, 19, 31)),
  ],
  [
    lesson('버섯 숲에서 장수풍뎅이가 와요. 번개 버섯은 두꺼운 갑옷도 뚫어요.', line('beetle', 3, 0, 10), line('snail', 10, 17, 44), line('crow', 15, 24, 41)),
    lesson('고슴도치가 굽잇길을 공처럼 굴러요. 벌의 독과 버섯 번개로 막아요.', line('hedgehog', 4, 0, 9), line('beetle', 7, 17, 45), line('crow', 14, 28, 42)),
    wave(line('beetle', 7, 0, 36), line('hedgehog', 7, 9, 41.4), line('weasel', 15, 24, 46), line('mole', 5, 20, 40)),
    lesson('무당벌레는 곁에 있는 친구를 치료해요. 대장이 먼저 찾아가요.', line('ladybug', 4, 0, 8), line('beetle', 8, 17, 44), line('snail', 10, 22, 47)),
    wave(line('beetle', 9, 0, 38), line('ladybug', 8, 7, 36), line('caterpillar', 14, 19, 48)),
    wave(line('hedgehog', 16, 0, 36), line('beetle', 9, 9, 44), line('crow', 7, 26, 48.8), line('crow', 3, 31, 32.1)),
    wave(line('snail', 15, 0, 36), line('beetle', 9, 7, 44), line('ladybug', 12, 20, 50)),
    wave(line('beetle', 11, 0, 39), line('mole', 16, 9, 44), line('hedgehog', 15, 21, 50.7)),
    wave(line('beetle', 12, 0, 40), line('ladybug', 12, 7, 41), line('snail', 12, 17, 48), line('crow', 16, 28, 52)),
    lesson('대왕 풍뎅이는 껍데기가 깨지면 날아요. 굽이에도 하늘 초소를 세워요.', boss('kingbeetle', 40), line('beetle', 15, 4, 42), line('hedgehog', 15, 12, 45.6), line('caterpillar', 16, 21, 49), line('crow', 12, 31, 54), line('snail', 6, 14, 40.5)),
  ],
  [
    lesson('왕관 쓴 장수풍뎅이가 눈 덮인 숲길로 와요. 햇살 거울로 오래 비춰요.', line('beetle', 1, 0, 0, true), line('beetle', 16, 12, 47), line('snail', 10, 18, 44), line('crow', 12, 25, 47), line('crow', 6, 26, 31, true)),
    wave(line('beetle', 15, 0, 41), line('hedgehog', 18, 7, 43), line('mouse', 8, 13, 35), line('crow', 16, 16, 48), line('crow', 13, 27, 50)),
    wave(line('beetle', 17, 0, 43), line('mole', 20, 8, 46), line('hedgehog', 12, 17, 50), line('crow', 18, 27, 53), line('snail', 2, 10, 28, true)),
    wave(line('beetle', 17, 0, 43.2), line('ladybug', 18, 6, 40), line('caterpillar', 24, 15, 49), line('crow', 16, 26, 55), line('crow', 1, 32, 32, true), line('beetle', 3, 21, 24, true)),
    wave(line('beetle', 20, 0, 44), line('snail', 20, 9, 50), line('hedgehog', 16, 19, 54), ants(18, 31), line('weasel', 12, 34, 50), line('crow', 6, 37, 57)),
    wave(line('beetle', 18, 0, 45.9), line('snail', 22, 7, 50), line('hedgehog', 13, 16, 53), line('crow', 18, 26, 58), line('crow', 12, 34, 55, true), line('beetle', 4, 32, 35, true)),
    wave(line('beetle', 24, 0, 46), line('ladybug', 20, 5, 45), line('hedgehog', 28, 13, 54), line('caterpillar', 20, 22, 57), line('crow', 11, 33, 60)),
    wave(line('beetle', 21, 0, 47), line('beetle', 4, 28, 35), line('snail', 30, 8, 53), line('raccoon', 24, 16, 55), line('crow', 22, 26, 60), line('crow', 15, 37, 58, true)),
    wave(line('beetle', 25, 0, 48), line('hedgehog', 30, 7, 55), line('mole', 28, 14, 56), line('caterpillar', 24, 23, 60), line('crow', 20, 36, 62), line('beetle', 4, 31, 36.4, true)),
    wave(line('beetle', 16, 0, 50), line('beetle', 7, 6, 39), line('hedgehog', 24, 19, 50), line('ladybug', 24, 14, 49.65), line('snail', 32, 13, 55), line('raccoon', 19, 21, 58), line('crow', 26, 30, 61), line('crow', 6, 40, 64, true), line('crow', 6, 16, 33)),
    wave(line('beetle', 32, 0, 52), line('hedgehog', 36, 6, 55), line('snail', 28, 12, 58), line('mole', 22, 19, 61), line('crow', 19, 28, 63), line('crow', 6, 39, 65, true), line('beetle', 3, 33, 36, true)),
    lesson('곰이 숲길을 따라와요. 함께 오는 무리도 곳간 앞에서 막아요!', boss('bear', 30), line('beetle', 38, 2, 51), line('beetle', 9, 34, 59), line('snail', 22, 6, 55), line('hedgehog', 40, 10, 56), line('ladybug', 26, 12, 50), line('caterpillar', 24, 17, 61), line('crow', 30, 24, 64), ants(18, 32), line('crow', 4, 18, 34), line('crow', 14, 36, 67, true)),
  ],
];
