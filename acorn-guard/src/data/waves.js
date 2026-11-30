// Each line specifies when its first and last animal leave the burrow, in seconds.
// Ants march shoulder to shoulder, so their last spawn follows from their count.
// v1.2: every story animal leaves its burrow (no startD). `minInterval` (s) floors the tuned
// spacing within a file of runners. Overlapping files overtake ants at the bends.
// A lesson may set `champions: n` (crowned elites picked after count expansion, §20.D D6).
// Lessons introduce one threat at a time: bites (wave 1), barn rush (wave 3), champions (wave 5).
// v2: a file of weasels keeps at least 0.6 s between runners at any chapter density, so a rush is a
// stream a sling can work through rather than one blob.
function line(enemy, path, count, first, last, elite = false) {
  return { enemy, count, interval: count > 1 ? (last - first) / (count - 1) : 1, path, delay: first, elite,
    ...(enemy === 'weasel' && { minInterval: 0.6 }) };
}
const ants = (path, count, delay) => ({ enemy: 'ant', count, interval: 0.15, path, delay, elite: false });
// After the ant lesson, columns march in from the burrow like every other animal.
const bendAnts = (count, delay) => ({ ...ants('N', count, delay), interval: 0.8 });
const runners = (path, count, delay, gap = 0.84) =>
  ({ enemy: 'weasel', count, interval: gap, path, delay, elite: false, minInterval: gap });
const boss = (enemy, path, delay) => line(enemy, path, 1, delay, delay);
// v2.1 crowned pack (왕관 무리): `count` crowned animals in one tight file. Like a boss it keeps its authored count
// (no chapter count scaling), so the set piece is the same on every seed and at every tuning.
const pack = (enemy, path, count, delay, gap = 0.9) =>
  ({ enemy, count, interval: gap, path, delay, elite: true, pack: true, minInterval: gap });
const wave = (...groups) => ({ groups });
const lesson = (tip, ...groups) => ({ groups, tip });
// v2.1 mid-chapter crunch (장 중간 고비, playtest: "2~3장은 기반을 잘 안 다지면 어렵게"): one wave around the middle of
// chapters 1-3 is a set piece. 'pack': a crowned pack on one road. 'pincer': heavy files on two roads at the same moment,
// so each road has to hold on its own while the hero helps the other. Its tip and the wave-start notice say where it comes from.
const crunch = (kind, tip, ...groups) => ({ groups, tip, crunch: kind });

export const WAVES = [
  [
    lesson('들쥐가 굴에서 나와요. 곳간에 닿으면 도토리를 물어 가요. 길을 많이 덮는 터에 새총을 세워요.', line('mouse', 'N', 6, 0, 28)),
    lesson('개미가 줄을 이어요. 밤송이 한 발로 여럿을 맞혀요.', ants('N', 2, 0), line('mouse', 'N', 5, 6, 27), ants('N', 4, 23)),
    lesson('족제비가 곳간 앞에서 더 빨라져요. 굽이의 새총으로 일찍 막아요.', runners('N', 2, 0), line('mouse', 'N', 3, 8, 26), bendAnts(5, 16), runners('N', 2, 18)),
    // From wave 4 the ants come as tight swarms (one chestnut shell pops many) while weasel files
    // overlap them, so a lone sling drowns in ants and a lone cannon lets the weasels through.
    wave(runners('N', 3, 0), ants('N', 5, 10), runners('N', 2, 11), runners('N', 2, 22), line('mouse', 'N', 2, 4, 24)),
    // The crunch: four crowned weasels in one file, timed with the second ant swarm (the slings are busy with the ants).
    crunch('pack', '왕관 쓴 족제비 넷이 한 줄로 달려와요. 대장 족제비는 네 배 튼튼해요 — 굽이 새총을 키워요.', ants('N', 6, 0), runners('N', 3, 2), runners('N', 3, 12), pack('weasel', 'N', 4, 22, 0.8), ants('N', 5, 23), runners('N', 3, 24)),
    wave(runners('N', 3, 0), runners('N', 3, 11), ants('N', 6, 18), runners('N', 3, 21), line('mouse', 'N', 2, 10, 32)),
    wave(runners('N', 3, 0), ants('N', 5, 8), runners('N', 3, 9), runners('N', 3, 20), ants('N', 4, 30), runners('N', 2, 31), line('mouse', 'N', 1, 15, 15)),
    lesson('멧돼지가 포효하면 초소 곁으로 가서 깨워요. 뒤따르는 족제비도 살펴요.', boss('boar', 'N', 25), line('mouse', 'N', 2, 3, 24), ants('N', 5, 6), runners('N', 4, 0), runners('N', 3, 10), ants('N', 6, 21), runners('N', 3, 23), runners('N', 3, 30)),
  ],
  [
    lesson('동쪽 흙더미가 움직여요. 낙엽 덫을 밟으면 두더지가 퐁 튀어나와요.', line('mole', 'E', 1, 0, 0), line('mouse', 'N', 11, 9, 39)),
    lesson('동쪽에 단단한 달팽이가 와요. 낙엽 덫 곁에 밤송이 대포를 세워요.', line('snail', 'E', 1, 0, 0), line('snail', 'N', 1, 10, 10), line('weasel', 'N', 8, 10, 36), line('weasel', 'E', 2, 18, 30)),
    wave(line('snail', 'N', 2, 0, 18), line('mole', 'E', 1, 10, 10), line('mole', 'N', 2, 26, 39), ants('N', 4, 28), ants('N', 4, 38)),
    lesson('너구리가 도토리를 주워 가요. 길을 따라 먼저 주워요.', line('raccoon', 'N', 3, 0, 8), line('raccoon', 'E', 3, 16, 40), line('weasel', 'N', 4, 20, 31), line('weasel', 'E', 2, 22, 33)),
    // The crunch: the boar and a snail column test the north road built in chapter 1 (its roar stops the towers there)
    // while raccoons and ant swarms press the east road, which has to hold alone.
    crunch('pincer', '멧돼지 대장이 달팽이 행렬과 북쪽으로 오는 사이 동쪽에서 너구리와 개미 떼가 한꺼번에 와요. 두 길을 함께 지켜요!', boss('boar', 'N', 12), line('snail', 'N', 3, 12, 20), line('weasel', 'N', 2, 4, 34), line('raccoon', 'E', 2, 14, 20), ants('E', 4, 14), ants('E', 4, 30)),
    wave(line('mole', 'E', 3, 0, 32), line('mouse', 'E', 4, 9, 26), line('raccoon', 'N', 4, 12, 40), ants('N', 3, 29), ants('N', 3, 42)),
    wave(line('snail', 'N', 3, 0, 36), line('weasel', 'E', 3, 27, 31.8), ants('E', 4, 5), ants('E', 4, 37), line('mole', 'E', 2, 20, 44), line('mole', 'E', 1, 34, 34), line('weasel', 'E', 2, 31, 31.6)),
    wave(line('raccoon', 'E', 5, 0, 33), line('snail', 'N', 3, 8, 41), line('weasel', 'E', 6, 30, 46)),
    wave(line('mole', 'N', 1, 0, 0), line('mole', 'N', 1, 23, 23), line('mouse', 'N', 7, 6, 36), line('snail', 'E', 3, 10, 46), line('weasel', 'E', 3, 29, 34), ants('N', 4, 35), ants('N', 5, 47), line('weasel', 'E', 2, 39, 39.65)),
    lesson('두더지 왕이 초소를 흙으로 덮어요. 곁에 잠깐 서서 파내요 — 길에 깔린 덫은 계속 터져요.', boss('moleking', 'E', 40), line('snail', 'E', 3, 5, 44), line('snail', 'N', 2, 12, 30), line('mole', 'E', 3, 13, 38), line('mouse', 'N', 7, 20, 48), line('raccoon', 'N', 3, 38, 52)),
  ],
  [
    lesson('까마귀가 서쪽 길 위로 날아와요. 그 길에 새총이나 벌집을 세워요.', line('crow', 'W', 3, 0, 8), line('snail', 'W', 4, 16, 41.5), line('raccoon', 'N', 3, 22, 36), line('mole', 'E', 4, 18, 25.5)),
    lesson('애벌레가 그 자리에서 나비로 변해요. 서쪽 굴에서도 한 마리가 더 날아와요.', line('caterpillar', 'W', 3, 0, 8), line('mole', 'E', 10, 16, 43), line('crow', 'N', 7, 24, 39)),
    wave(line('caterpillar', 'W', 8, 0, 33), line('crow', 'E', 8, 9, 39), line('snail', 'N', 3, 22, 44)),
    // The crunch: every road at once, and each asks for its own tower. A crow flock and weasels test the young west road's
    // sky guard; two blue ant swarms under a smaller flock test the east road built in chapter 2 (splash first); snails test
    // the north road's armour answer. v2.1 fresh-seed check: two flocks of 9 (38 crows a road) broke the young west road on
    // some seeds (seed 11 lost the wave three times; mean bite 33 a run on seeds 11-20 against 16 on 1-10), while 7 a side
    // charged the lazy bot's chapter 2 board only 6 barn on seeds 11-20. This shape bites a solid board 4 a run and the lazy
    // board 12 (chapter 3 replays, seeds 1-20).
    crunch('pincer', '까마귀 떼는 서쪽 하늘로, 개미 떼는 동쪽 길로 한꺼번에 와요. 서쪽은 새총·벌집, 동쪽은 대포로 막아요!', line('snail', 'N', 5, 0, 30), line('crow', 'W', 7, 14, 24), line('crow', 'E', 5, 16, 24), ants('E', 7, 14), ants('E', 7, 21), line('weasel', 'W', 6, 26, 36)),
    wave(line('mole', 'W', 10, 0, 34), line('raccoon', 'E', 8, 9, 42), line('crow', 'W', 8, 27, 46)),
    lesson('두더지 왕이 다시 굴을 파요. 흙에 덮인 초소를 파내 줘요.', boss('moleking', 'E', 16), line('caterpillar', 'N', 9, 0, 36), line('snail', 'E', 8, 8, 40), ants('W', 17, 44)),
    wave(line('snail', 'W', 9, 0, 37), line('caterpillar', 'E', 8, 10, 43), line('crow', 'N', 7, 26, 48)),
    wave(line('raccoon', 'N', 10, 0, 37), line('mole', 'W', 12, 9, 45), line('crow', 'W', 5, 7, 18), line('crow', 'E', 6, 23, 36), line('crow', 'N', 5, 39, 51)),
    wave(line('caterpillar', 'W', 10, 0, 40), line('raccoon', 'W', 3, 14, 32), line('snail', 'E', 9, 8, 46), line('crow', 'E', 9, 28, 50)),
    lesson('까마귀 왕이 도토리 더미를 노려요. 줍는 길에 벌집도 응원해요.', boss('crowking', 'W', 40), line('snail', 'W', 12, 4, 43), line('caterpillar', 'N', 12, 12, 47), line('crow', 'E', 11, 21, 51), line('mouse', 'N', 5, 28, 37.6), line('mouse', 'N', 5, 19, 31)),
  ],
  [
    // v2 lanes have a character from chapter 4 on, so where a tower stands and which one grows matters:
    // S armored columns with healers, W runners (rolling hedgehogs, weasels), E burrowers and shells
    // (moles, snails, raccoons), N swarms, caterpillars and crowned elites. v2.1: crows fly above the roads,
    // a different road from wave to wave, so every road needs something that reaches the sky.
    lesson('남쪽에서 장수풍뎅이가 와요. 번개 버섯은 두꺼운 갑옷도 뚫어요.', line('beetle', 'S', 3, 0, 10), line('snail', 'E', 10, 17, 44), line('crow', 'N', 15, 24, 41)),
    lesson('고슴도치가 서쪽 길을 공처럼 굴러요. 벌의 독과 버섯 번개로 막아요.', line('hedgehog', 'W', 4, 0, 9), line('beetle', 'S', 7, 17, 45), line('crow', 'W', 14, 28, 42)),
    wave(line('beetle', 'S', 7, 0, 36), line('hedgehog', 'W', 7, 9, 41.4), line('weasel', 'W', 15, 24, 46), line('mole', 'E', 5, 20, 40)),
    lesson('무당벌레는 곁에 있는 친구를 치료해요. 대장이 먼저 찾아가요.', line('ladybug', 'S', 4, 0, 8), line('beetle', 'S', 8, 17, 44), line('snail', 'E', 10, 22, 47)),
    wave(line('beetle', 'S', 9, 0, 38), line('ladybug', 'S', 8, 7, 36), line('caterpillar', 'N', 14, 19, 48)),
    wave(line('hedgehog', 'W', 16, 0, 36), line('beetle', 'S', 9, 9, 44), line('crow', 'E', 7, 26, 48.8), line('crow', 'E', 3, 31, 32.1)),
    lesson('까마귀 왕이 서쪽 길 위로 돌아와요. 울음에 멈춘 초소를 깨워요.', boss('crowking', 'W', 18), line('snail', 'E', 15, 0, 36), line('beetle', 'S', 9, 7, 44), line('ladybug', 'S', 12, 20, 50)),
    wave(line('beetle', 'S', 11, 0, 39), line('mole', 'E', 16, 9, 44), line('hedgehog', 'W', 15, 21, 50.7)),
    wave(line('beetle', 'S', 12, 0, 40), line('ladybug', 'S', 12, 7, 41), line('snail', 'E', 12, 17, 48), line('crow', 'N', 16, 28, 52)),
    lesson('대왕 풍뎅이는 껍데기가 깨지면 날아요. 남쪽 길에도 하늘 초소를 세워요.', boss('kingbeetle', 'S', 40), line('beetle', 'S', 15, 4, 42), line('hedgehog', 'W', 15, 12, 45.6), line('caterpillar', 'N', 16, 21, 49), line('crow', 'E', 12, 31, 54), line('snail', 'E', 6, 12, 38.5)),
  ],
  [
    lesson('왕관 쓴 장수풍뎅이가 북쪽 길로 와요. 햇살 거울로 오래 비춰요.', line('beetle', 'N', 1, 0, 0, true), line('beetle', 'S', 16, 12, 47), line('snail', 'E', 10, 18, 44), line('crow', 'E', 12, 25, 47), line('crow', 'W', 6, 26, 31, true)),
    // v2.1 black tier (TODO §6): chapter 1's mice, weasels and ants come back black (their first hit does nothing), so towers
    // that hit often (rapid sling, storm, carpet trap, queen bees, splash) matter here as much as the big single shots. Every
    // wave trades two plain south beetles for black files of the same raw HP: mice on the north and east roads, weasels on
    // the west road of runners, ant swarms on the north road of swarms.
    lesson('검은 동물은 첫 한 방을 막아요. 연발 새총·줄줄이 덫처럼 여러 번 때리는 초소가 좋아요.', line('beetle', 'S', 13, 0, 41), line('hedgehog', 'W', 18, 7, 43), line('mouse', 'N', 14, 13, 35), ants('N', 16, 6), line('weasel', 'W', 8, 20, 36), line('crow', 'N', 16, 16, 48), line('crow', 'S', 13, 27, 50)),
    wave(line('beetle', 'S', 15, 0, 43), line('mole', 'E', 20, 8, 46), line('hedgehog', 'W', 12, 17, 50), ants('N', 14, 20), line('mouse', 'E', 12, 30, 44), line('crow', 'E', 18, 27, 53), line('snail', 'E', 2, 10, 28, true)),
    wave(line('beetle', 'S', 15, 0, 43.2), line('ladybug', 'S', 18, 6, 40), line('caterpillar', 'N', 24, 15, 49), line('weasel', 'W', 10, 8, 30), ants('N', 12, 36), line('mouse', 'N', 5, 40, 48), line('crow', 'W', 16, 26, 55), line('crow', 'N', 1, 32, 32, true), line('beetle', 'N', 3, 21, 24, true)),
    wave(line('beetle', 'S', 18, 0, 44), line('snail', 'E', 20, 9, 50), line('mouse', 'E', 12, 20, 40), line('hedgehog', 'W', 16, 19, 54), ants('N', 22, 31), line('weasel', 'W', 14, 34, 50), line('crow', 'S', 6, 37, 57)),
    wave(line('beetle', 'S', 16, 0, 45.9), line('mouse', 'N', 10, 8, 28), line('snail', 'E', 22, 7, 50), line('hedgehog', 'W', 13, 16, 53), line('weasel', 'W', 8, 38, 52), line('crow', 'E', 18, 26, 58), line('crow', 'W', 12, 34, 55, true), line('beetle', 'N', 4, 32, 35, true)),
    lesson('대왕 풍뎅이가 남쪽 길로 다시 와요. 껍데기가 깨질 때마다 초소가 멈춰요.', boss('kingbeetle', 'S', 18), line('beetle', 'S', 22, 0, 46), line('ladybug', 'S', 20, 5, 45), line('hedgehog', 'W', 28, 13, 54), ants('N', 16, 26), line('weasel', 'W', 10, 34, 50), line('mouse', 'E', 4, 10, 20), line('caterpillar', 'N', 20, 22, 57), line('crow', 'N', 11, 33, 60)),
    wave(line('beetle', 'S', 19, 0, 47), line('beetle', 'N', 4, 28, 35, true), line('snail', 'E', 30, 8, 53), line('mouse', 'E', 12, 30, 50), line('raccoon', 'N', 24, 16, 55), line('weasel', 'W', 6, 8, 20), line('crow', 'S', 22, 26, 60), line('crow', 'E', 15, 37, 58, true)),
    wave(line('beetle', 'S', 23, 0, 48), line('hedgehog', 'W', 30, 7, 55), line('mole', 'E', 28, 14, 56), ants('N', 20, 26), line('mouse', 'N', 10, 40, 56), line('caterpillar', 'N', 24, 23, 60), line('crow', 'W', 20, 36, 62), line('beetle', 'N', 4, 31, 36.4, true)),
    wave(line('beetle', 'S', 14, 0, 50), line('beetle', 'N', 4, 6, 39, true), line('beetle', 'N', 3, 20, 30), line('hedgehog', 'W', 24, 19, 50), line('weasel', 'W', 12, 30, 48), ants('N', 24, 20), line('ladybug', 'S', 24, 14, 49.65), line('snail', 'E', 32, 13, 55), line('raccoon', 'E', 19, 21, 58), line('crow', 'N', 26, 30, 61), line('crow', 'S', 6, 40, 64, true), line('crow', 'E', 6, 13, 30)),
    wave(line('beetle', 'S', 30, 0, 52), line('mouse', 'N', 12, 10, 35), line('hedgehog', 'W', 36, 6, 55), line('snail', 'E', 28, 12, 58), line('mole', 'E', 22, 19, 61), ants('N', 16, 42), line('crow', 'W', 19, 28, 63), line('crow', 'N', 6, 39, 65, true), line('beetle', 'N', 3, 33, 36, true)),
    lesson('곰이 북문으로 와요. 다른 세 길의 친구들도 살펴요!', boss('bear', 'N', 30), line('beetle', 'S', 36, 2, 51), line('beetle', 'N', 9, 30, 55), line('snail', 'E', 22, 6, 55), line('mouse', 'E', 5, 36, 46), line('hedgehog', 'W', 40, 10, 56), line('weasel', 'W', 12, 20, 40), line('ladybug', 'S', 26, 12, 50), line('caterpillar', 'N', 24, 17, 61), line('crow', 'S', 30, 24, 64), ants('N', 24, 32), line('crow', 'E', 4, 18, 34), line('crow', 'W', 14, 32, 63, true)),
  ],
];
