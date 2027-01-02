// 6.0.0 왕거미와 새끼 거미 (package 짐승; ANIMALS.md section 3). She hangs on one white thread over the middle of a road, past the front towers, and her young slide down it.
// Run through the thread: she swings behind him on it. Stop, and she flies on ahead. src/sim/wild/spider.js reads c.v6.wild.spider.
const rows = {
  spider: { name: '왕거미', hp: 260, speed: 1.3, bite: 3, coin: 24, xp: 14, armor: 0, size: 1.1, traits: [], desc: '길 한가운데로 줄을 타고 내려와요 · 새끼들이 줄줄이 따라와요',
    counter: '거미줄로 달려가서 낚아채요 · 매달린 거미로 떼를 쓸어요', ability: {}, wild: 'spider' },
  spiderling: { name: '새끼 거미', hp: 14, speed: 2.3, bite: 1, coin: 1, xp: 1, armor: 0, size: 0.34, traits: [], desc: '엄마 줄을 타고 쪼르르 내려와요 · 문 밑으로 쏙 들어가요',
    counter: '줄을 끊으면 더 안 내려와요 · 길을 막고 서도 멈춰요', ability: {}, wild: 'spider' },
};
export const SPIDER = Object.freeze({
  on: true, rows,
  // What ui/briefing.js and the guide say of them (data/text.js ENEMY_INTRO), and the towers that answer them, the best first (ENEMY_COUNTERS).
  intro: { spider: '왕거미 · 줄을 타고 길 한가운데로 내려와요. 달려가서 줄을 낚아채면 끌고 다닐 수 있어요.', spiderling: '새끼 거미 · 줄을 타고 쪼르르 내려와 문 밑으로 쏙 들어가요.' },
  beats: { spider: ['sling', 'hive'], spiderling: ['cannon', 'shroom'] },
  at: 0.5, door: 16,              // where the thread hangs: this share of the road, never nearer than `door` m to its end
  warn: 0.8, fall: 0.7, high: 3,  // s its shadow is on the road first, s she falls, m she hangs
  hangs: 0.35,                    // on the thread she sways: this share of a hit reaches her (none at all while she flies on his rope)
  // One of the young every so many s, `slide` s on the thread, so many at most. Then she hangs on for the crowd: `linger` s at most (4 more while there are `crowd` small ones under her), or until so many have gone by;
  // she fidgets for `fidget` s, comes down herself and walks. The door does not hold them: they slip in
  // under it (sim/hands.js doorHolds) and each of them takes its bite.
  // share: what all of them weigh, of the wave's own health (a horde is weighed so too); tough: times their own health on a wave with nobody else. chase: they run back to a mother who was snatched, at so many times their pace.
  every: 0.35, slide: 0.5, young: 30, linger: 8, crowd: 15, fidget: 1.4, share: 0.4, tough: 5, chase: 1.8,
  snatch: { r: 0.9, v: 3 },       // he runs through the thread
  // She swings so long, `rope` m from his hand, a weight that keeps its way (grip: what the ground takes of it a second; top: m/s at most). Whom she touches within r is tangled, so many at
  // most; a big one trips and loses `big`. The first `string` small ones come along on the rope.
  drag: { time: 4.5, rope: 2.7, grip: 0.5, top: 14, r: 1.1, most: 45, tangle: 2.2, trip: 0.8, big: 0.06, string: 12 },
  // He stops, or the rope gives: once round him on the whole rope in `time` s, those on it along with her, and whoever stands within the rope (and r more) is mown down; then she flies on so far
  // the way she was going (at most `aim` degrees to the side, where most of them stand) and bowls over whom she hits. self: what the landing costs her.
  whirl: { time: 0.5, r: 1.1 },
  sling: { run: 7, v: 15, r: 1.3, share: 0.35, boss: 0.03, self: 0.3, aim: 60 },
  dizzy: 2.5, take: 1.6,          // she lies dizzy after it and takes so many times a hit
  text: Object.freeze({ tip: '거미줄이 내려와요! 달려가서 낚아채 끌고 다녀 봐요.', hint: '줄을 낚아채요!', snatch: '잡았다!', whirl: '빙그르르~', sling: '휘잉!', mom: '엄마!', dizzy: '어질어질~', walk: '나도 간다!', count: '마리!',
    icon: 'spider',
    says: Object.freeze({ threadWarn: ['줄이 내려와요!', '달려가서 낚아채고 끌고 다녀 봐요', { priority: 6, ttl: 9000 }] }),
    buzz: Object.freeze({ threadSnatch: 35, threadWhirl: 30, threadSling: 30, threadEnd: { n: 20, ms: 40 } }) }),
});
