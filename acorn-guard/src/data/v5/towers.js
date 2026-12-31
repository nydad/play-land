// 5.0.0 초소 아홉, 갈래 열여덟, 완성형 열여덟 (docs/V5.md §2). 한 줄이 한 단계의 완성된 숫자다: 1부의 뒤 보정(data/towers.js 끝의 배수)은 여기 닿지 않는다.
//   look    1부 갈래 id. 발사체·효과·전달 방식이 그것을 따라간다 (sim/combat.js가 b.id로 가른다).
//   prey    { 특징: 배수 }. swarm fast(=구르지 않는) rolling armored flying hidden healer elite boss. 맞는 것 가운데 큰 하나만 센다.
//   ability 완성형의 새 능력 (sim/awaken.js가 아는 꼴). reso: 짝이 이어져 있을 때 하나 더 (sim/v5.js).
import { V5_RULES } from './tuning.js';
const freeze = Object.freeze;
const shot = (dmg, rate, range, extra = {}) => ({ dmg, rate, range, ...extra });
const wave = (pulse, dmg, range, extra = {}) => ({ pulse, dmg, range, ...extra });
const bees = (n, sting, poison, range, extra = {}) => ({ bees: n, sting, poison, poisonMax: 5, rate: 1, range, ...extra });
const light = (base, mult, rampTime, beams, range, extra = {}) => ({ range, beam: { base, mult, rampTime, beams }, ...extra });

const ROWS = {
  sling: {
    name: '새총', role: '한 마리씩 빠르게 쏜다. 새도 맞힌다', kind: 'attack', support: null, air: true, dtype: 'phys', target: 'first', cost: 100,
    job: '빠른 적을 끊는다', beats: ['fast'], loses: ['swarm', 'armored'],
    base: shot(9, 1.7, 7.2, { crit: 0.04, prey: { fast: 1.7, flying: 1.2 } }),
    forms: {
      longbow: { name: '큰활', look: 'sniper', target: 'strong', dtype: 'pierce', job: '먼 곳의 튼튼한 놈', beats: ['armored', 'tank'], loses: ['swarm', 'fast'], desc: '느리지만 아주 멀리서 세게 쏜다',
        row: shot(70, 0.55, 12.5, { crit: 0.09, prey: { armored: 1.7, elite: 1.4, boss: 1.3 } }) },
      repeater: { name: '따발새총', look: 'rapid', job: '빠른 적과 새 한 마리', beats: ['fast', 'flying'], loses: ['armored', 'swarm'], desc: '화살 셋을 쉬지 않고 쏟는다',
        row: shot(10.5, 1.5, 7.8, { shots: 3, prey: { fast: 2, flying: 1.9, boss: 1 } }) },
      lance: { name: '꿰뚫는 활', from: 'longbow', partner: 'hive', desc: '네 발마다 한 줄로 셋을 꿰뚫는다', resoText: '맞은 적이 받는 피해 +20%',
        row: shot(182, 0.6, 13.5, { crit: 0.14, prey: { armored: 1.7, elite: 1.4, boss: 1.3 } }), ability: { id: 'vital', every: 4, line: 3, big: 1.6 }, reso: { mark: 0.2 } },
      gale: { name: '폭풍새총', from: 'repeater', partner: 'shroom', desc: '6초마다 여덟에게 한 발씩 쏜다', resoText: '여섯 발마다 번개가 셋에게 튄다',
        row: shot(27, 1.65, 8.4, { shots: 3, prey: { fast: 1.8, flying: 1.5, boss: 1 } }), ability: { id: 'shower', timed: true, every: 6, mul: 2.4, max: 8 }, reso: { arcEvery: 6, arcs: 3, arcDmg: 1.6 } },
    } },
  cannon: {
    name: '대포', role: '땅 위에 몰린 무리를 터뜨린다', kind: 'attack', support: null, air: false, dtype: 'blast', target: 'first', cost: 130,
    job: '몰린 땅 떼를 터뜨린다', beats: ['swarm'], loses: ['fast', 'flying'],
    base: shot(24, 0.6, 6.8, { splash: 1.5, prey: { swarm: 1.1 } }),
    forms: {
      mortar: { name: '박격포', look: 'mortar', job: '줄지은 갑옷', beats: ['armored'], loses: ['fast', 'flying'], desc: '멀리 던져 갑옷을 깬다. 바로 앞은 못 쏜다',
        row: shot(91, 0.42, 11, { minRange: 2.2, splash: 1.8, knock: 0.4, armorPierce: 0.6, prey: { armored: 2, swarm: 0.85 } }) },
      scatter: { name: '콩알 대포', look: 'burst', job: '가까이 몰린 떼', beats: ['swarm'], loses: ['tank', 'flying'], desc: '터지면서 조각을 뿌린다',
        row: shot(51, 0.75, 6.8, { splash: 1.7, burst: { count: 3, dmg: 18, splash: 0.9 }, prey: { swarm: 1.5, boss: 0.6, elite: 0.7 } }) },
      siege: { name: '왕대포', from: 'mortar', partner: 'fountain', desc: '떨어진 자리가 3초 탄다', resoText: '젖거나 언 적에게 +50%',
        row: shot(215, 0.44, 11.8, { minRange: 2.2, splash: 1.9, knock: 0.5, armorPierce: 0.6, prey: { armored: 2, swarm: 0.85 } }), ability: { id: 'ember', r: 2.1, time: 3, burn: 0.2 }, reso: { soak: 0.5 } },
      shrapnel: { name: '밤송이 대포', from: 'scatter', partner: 'mirror', desc: '이 포에 죽은 적이 네 조각으로 터진다', resoText: '조각이 박힌 자리가 2초 탄다',
        row: shot(136, 0.78, 7.2, { splash: 1.8, burst: { count: 3, dmg: 46, splash: 0.9 }, prey: { swarm: 1.5, boss: 0.6, elite: 0.7 } }), ability: { id: 'chainSpike', kill: true, spikes: 4, dmg: 1, chain: 1 }, reso: { burn: 0.5, burnTime: 2, burnR: 1 } },
    } },
  trap: {
    name: '덫', role: '길에 덫을 깐다. 숨은 놈도 밟는다', kind: 'attack', support: null, air: false, dtype: 'spring', target: 'first', cost: 110,
    job: '숨은 적을 튀어나오게 한다', beats: ['hidden'], loses: ['swarm', 'flying'],
    base: shot(48, 0.42, 5.8, { traps: 3, stun: 0.5, pop: 0, surface: 2.5, prey: { hidden: 1.35 } }),
    forms: {
      flip: { name: '뒤집기 덫', look: 'flip', job: '큰 놈을 뒤집어 갑옷을 벗긴다', beats: ['armored', 'tank'], loses: ['swarm', 'flying'], desc: '뒤집힌 놈은 3초 동안 갑옷이 없다',
        row: shot(166, 0.42, 6.8, { traps: 3, stun: 0.9, pop: 0, surface: 3, bare: 3, armorPierce: 1, prey: { armored: 1.7, elite: 0.9, boss: 0.62 } }) },
      carpet: { name: '줄줄이 덫', look: 'carpet', job: '숨은 적과 줄지은 적', beats: ['hidden', 'swarm'], loses: ['tank', 'flying'], desc: '작은 덫을 줄줄이 깐다',
        row: shot(33, 1.05, 6.4, { traps: 7, stun: 0.3, pop: 1.1, surface: 3.5, prey: { hidden: 1.7, boss: 0.6 } }) },
      upend: { name: '홀라당 덫', from: 'flip', partner: 'cannon', desc: '세 번째 덫은 크다. 우두머리도 뒤집는다', resoText: '덫이 1.5m 폭발한다',
        row: shot(355, 0.46, 7.2, { traps: 4, stun: 1, pop: 0, surface: 3, bare: 3, armorPierce: 1, prey: { armored: 1.6, elite: 0.9, boss: 0.7 } }), ability: { id: 'giantTrap', every: 3, r: 1.1, mul: 1.7, bare: 2.5, stun: 1.2 }, reso: { blast: 0.45, blastR: 1.5 } },
      mineline: { name: '지뢰밭', from: 'carpet', partner: 'dandelion', desc: '터진 덫이 한 번 더 살아난다', resoText: '1.5m 안의 새도 맞힌다',
        row: shot(79, 1.15, 6.8, { traps: 9, stun: 0.3, pop: 1.2, surface: 3.5, prey: { hidden: 1.7, boss: 0.6 } }), ability: { id: 'minefield', again: 1, pop: 0, mul: 0.6 }, reso: { sky: 1.5 } },
    } },
  fountain: {
    name: '분수', role: '적시고 느리게 한다. 혼자서는 못 막는다', kind: 'support', support: 'slow', air: false, dtype: 'frost', target: 'first', cost: 100,
    job: '떼를 적시고 늦춘다', beats: ['fast'], loses: ['tank', 'flying'],
    base: wave(1.2, 3, 5.8, { slow: 0.28, wet: 2 }),
    forms: {
      frost: { name: '서리샘', look: 'freeze', job: '떼와 빠른 적을 묶는다', beats: ['fast', 'swarm'], loses: ['tank', 'flying'], desc: '네 번째 물결마다 얼린다. 언 적은 폭발에 약하다',
        row: wave(1.1, 1.5, 6.6, { slow: 0.4, wet: 2, freezeEvery: 4, freezeDur: 1 }) },
      torrent: { name: '물줄기', look: 'jet', job: '앞줄을 뒤로 민다', beats: ['armored', 'fast'], loses: ['flying'], desc: '물줄기로 앞줄을 밀어 뭉친다',
        row: shot(12, 1, 6.8, { slow: 0.3, wet: 2, knock: 1.3, pierce: 2 }) },
      glacier: { name: '얼음 연못', from: 'frost', partner: 'mirror', desc: '세 번째 물결마다 길에 얼음판을 깐다', resoText: '얼음판 위 적이 받는 피해 +15%',
        row: wave(1, 5, 7.1, { slow: 0.45, wet: 2, freezeEvery: 3, freezeDur: 1.1 }), ability: { id: 'iceField', every: 3, r: 2.8, time: 4.5, slow: 0.55, freeze: 0 }, reso: { iceMark: 0.15 } },
      surge: { name: '해일', from: 'torrent', partner: 'trap', desc: '10초마다 땅 위 적을 3m 민다', resoText: '밀 때 이어진 덫이 다시 깔린다',
        row: shot(26, 1.1, 7.2, { slow: 0.3, wet: 2, knock: 1.4, pierce: 3 }), ability: { id: 'tsunami', timed: true, every: 10, push: 3, boss: 1, dmg: 1.5 }, reso: { relay: true } },
    } },
  hive: {
    name: '벌집', role: '독이 갑옷을 깎는다. 새도 쫓는다', kind: 'attack', support: null, air: true, dtype: 'poison', target: 'first', cost: 130,
    job: '갑옷을 깎는다', beats: ['armored'], loses: ['swarm'],
    base: bees(2, 3, 3.6, 7, { shred: 1 }),
    forms: {
      queen: { name: '여왕벌집', look: 'queen', job: '줄지은 갑옷에 독을 퍼뜨린다', beats: ['armored'], loses: ['swarm', 'tank'], desc: '벌이 흩어져 여럿에게 독을 쌓는다',
        row: bees(6, 3, 3.9, 6.9, { shred: 1.3, prey: { armored: 1.65, boss: 0.6 } }) },
      hornet: { name: '말벌집', look: 'hornet', job: '한 놈에게 독을 몰아넣는다', beats: ['tank'], loses: ['swarm'], desc: '독 든 놈은 모든 피해를 15% 더 받는다',
        row: bees(3, 11, 8, 7.4, { shred: 2, melt: 0.18, prey: { boss: 1.2, elite: 1.1 } }) },
      legion: { name: '벌떼 군단', from: 'queen', partner: 'fountain', desc: '벌이 셋 늘고 독이 옆으로 옮는다', resoText: '젖은 적의 독이 두 배 오래 간다',
        row: bees(7, 8, 14, 7.6, { shred: 1.4, prey: { armored: 1.55, boss: 0.6 } }), ability: { id: 'legion', bees: 3, spread: 1 }, reso: { wetPoison: 2 } },
      venom: { name: '독침 벌집', from: 'hornet', partner: 'sling', desc: '독 든 놈이 죽으면 둘에게 옮는다', resoText: '이어진 새총이 그놈을 노리고 치명 +15%',
        row: bees(4, 36, 23, 7.8, { shred: 2.4, melt: 0.22, prey: { boss: 1.3, elite: 1.2 } }), ability: { id: 'lethal', r: 3.2, time: 4, bodies: 2 }, reso: { hunt: 0.15 } },
    } },
  shroom: {
    name: '버섯', role: '번개가 땅 위 적 사이를 튄다', kind: 'attack', support: null, air: false, dtype: 'elec', target: 'first', cost: 140,
    job: '번개가 여러 놈에게 튄다', beats: ['fast', 'armored'], loses: ['tank', 'flying'],
    base: shot(24, 0.8, 6.3, { chains: 3, jump: 2.6 }),
    forms: {
      storm: { name: '천둥 버섯', look: 'storm', job: '빠른 떼와 구르는 적', beats: ['fast', 'swarm'], loses: ['tank', 'flying'], desc: '번개가 일곱에게 튄다',
        row: shot(44, 0.85, 7, { chains: 7, jump: 3.4, prey: { fast: 1.4, rolling: 1.6, boss: 0.7 } }) },
      coil: { name: '찌릿 버섯', look: 'coil', target: 'strong', job: '정예 하나를 크게 때리고 멈춘다', beats: ['tank'], loses: ['swarm', 'flying'], desc: '큰 번개 한 방에 잠깐 기절한다',
        row: shot(92, 0.7, 7, { chains: 1, stun: 0.4, splash: 0.3, prey: { elite: 2.4, healer: 1.9 } }) },
      skybolt: { name: '벼락 버섯', from: 'storm', partner: 'dandelion', desc: '6초마다 제일 튼튼한 놈에게 벼락이 친다', resoText: '첫 번개가 새도 노린다',
        row: shot(104, 0.95, 7.6, { chains: 7, jump: 3.4, prey: { fast: 1.4, rolling: 1.6, boss: 0.7 } }), ability: { id: 'bolt', timed: true, every: 6, mul: 5, reach: 1.5 }, reso: { air: true } },
      overload: { name: '번개 폭주', from: 'coil', partner: 'scarecrow', desc: '기절이 둘에게 더 튄다', resoText: '표식 걸린 놈부터 치고 우두머리도 0.8초 멈춘다',
        row: shot(500, 0.63, 7.8, { chains: 1, jump: 3, stun: 0.6, splash: 0.3, prey: { swarm: 0.35, fast: 0.75, elite: 2.5, healer: 1.9 } }), ability: { id: 'overcharge', chains: 2, boss: 0.4, falloff: 0.2 }, reso: { marked: true, boss: 0.8 } },
    } },
  mirror: {
    name: '거울', role: '한 놈을 오래 비출수록 뜨겁다', kind: 'attack', support: null, air: true, dtype: 'beam', target: 'strong', cost: 150,
    job: '튼튼한 한 놈을 달군다', beats: ['tank'], loses: ['swarm', 'fast'],
    base: light(10, 3, 1.6, 1, 7),
    forms: {
      lens: { name: '돋보기', look: 'lens', job: '우두머리를 녹인다', beats: ['tank'], loses: ['swarm', 'fast'], desc: '한 놈을 아주 뜨겁게 달군다',
        row: light(14, 7.5, 2.6, 1, 8.2, { prey: { boss: 1.25, elite: 1.05 } }) },
      prism: { name: '무지개 거울', look: 'prism', job: '갑옷 무리와 새', beats: ['armored', 'flying'], loses: ['swarm'], desc: '빛을 셋으로 나눈다',
        row: light(16.5, 3, 1.3, 3, 7.8, { prey: { armored: 1.35, flying: 1.5, boss: 0.7 } }) },
      sunlance: { name: '햇살창', from: 'lens', partner: 'scarecrow', desc: '대상을 바꿔도 열이 남는다', resoText: '표식 걸린 놈에게는 열이 안 식는다',
        row: light(44, 7.5, 2.4, 1, 8.8, { prey: { boss: 1.25, elite: 1.05 } }), ability: { id: 'focus', keep: 0.6, pierce: 0, share: 0, heat: 1 }, reso: { keepMarked: true } },
      spectrum: { name: '쌍무지개', from: 'prism', partner: 'hive', desc: '잡을 때마다 5초 동안 빛이 한 갈래 는다', resoText: '독 든 적에게 +25%',
        row: light(38, 3, 1.3, 3, 8.4, { prey: { armored: 1.35, flying: 1.5, boss: 0.55 } }), ability: { id: 'rainbow', kill: true, max: 3, time: 5 }, reso: { venomed: 0.25 } },
    } },
  dandelion: {
    name: '민들레', role: '하늘에서 터진다. 새부터 노린다', kind: 'attack', support: null, air: true, dtype: 'phys', target: 'first', cost: 110,
    job: '새를 떼로 떨군다', beats: ['flying'], loses: ['armored', 'tank'],
    base: shot(13, 0.95, 7, { splash: 1.5, airBurst: true, prey: { flying: 2 } }),
    forms: {
      skyburst: { name: '하늘 폭죽', look: 'fluff', job: '새 떼', beats: ['flying'], loses: ['armored', 'tank'], desc: '하늘에서 크게 터진다',
        row: shot(28, 0.95, 8.2, { splash: 2.2, airBurst: true, prey: { flying: 2 } }) },
      net: { name: '홀씨 그물', look: 'seednet', job: '새를 땅에 떨군다. 땅 초소의 눈이 된다', beats: ['flying'], loses: ['armored', 'swarm'], desc: '떨어진 새는 땅 초소도 때린다',
        row: shot(16, 0.9, 8.2, { splash: 1.9, airBurst: true, ground: 2.2, prey: { flying: 1.6 } }) },
      petalfall: { name: '꽃보라', from: 'skyburst', partner: 'cannon', desc: '세 번째 폭발이 다른 새 넷에게 씨를 심는다', resoText: '폭발 +35%, 땅 떼에도 온전히 든다',
        row: shot(68, 1, 8.8, { splash: 2.3, airBurst: true, prey: { flying: 2 } }), ability: { id: 'seedShower', every: 3, seeds: 4, mul: 0.9 }, reso: { wide: 0.35, groundPrey: 1.9 } },
      dragnet: { name: '하늘 그물', from: 'net', partner: 'trap', desc: '새가 2초 더 묶이고 받는 피해가 30% 는다', resoText: '새가 떨어진 자리에 덫이 하나 깔린다',
        row: shot(60, 0.95, 8.8, { splash: 2, airBurst: true, ground: 2.4, prey: { flying: 1.6 } }), ability: { id: 'stickySeed', more: 2, mark: 0.3 }, reso: { lay: true } },
    } },
  scarecrow: {
    name: '허수아비', role: '적에게 표식을 남기고 우두머리의 기술을 대신 맞는다', kind: 'support', support: 'guard', air: true, dtype: 'phys', target: 'first', cost: 90,
    job: '표식 걸린 적은 15% 더 아프다', beats: ['tank'], loses: ['swarm'],
    base: wave(2.2, 4, 5.4, { guard: 5.5, cover: 2, restraw: 14, scare: 0.15 }),
    forms: {
      sentinel: { name: '파수꾼', look: 'decoy', job: '우두머리의 기술을 넷 몫까지 대신 받는다', beats: ['tank'], loses: ['swarm'], desc: '속은 우두머리는 30% 더 아프다',
        row: wave(1.8, 6, 7.2, { guard: 9, cover: 4, restraw: 10.7, scare: 0.27, taunt: 0.65, prey: { boss: 2 } }) },
      chime: { name: '풍경', look: 'chime', job: '멈춘 초소를 깨우고 넓게 표식을 남긴다', beats: ['swarm'], loses: ['armored'], desc: '소리가 닿는 초소는 곧 깨어난다',
        row: wave(1.6, 5, 7.6, { guard: 6.5, cover: 2, restraw: 12, scare: 0.29, ring: 7.5, dig: 3 }) },
      twin: { name: '쌍둥이', from: 'sentinel', partner: 'sling', desc: '웨이브의 첫 기술은 쓰러지지 않고 받는다', resoText: '이어진 새총 사거리 +20%',
        row: wave(1.8, 34, 6.6, { guard: 10, cover: 5, restraw: 10.7, scare: 0.3, taunt: 0.6, prey: { boss: 2 } }), ability: { id: 'strawTwin', twins: 1, tauntTime: 6 }, reso: { sling: 0.2 } },
      belfry: { name: '종탑', from: 'chime', partner: 'shroom', desc: '깨어난 초소가 4초 동안 25% 빨라진다', resoText: '네 번째 종소리마다 0.3초 멈춘다',
        row: wave(1.4, 30, 9, { guard: 7, cover: 3, restraw: 11, scare: 0.29, ring: 11, dig: 4 }), ability: { id: 'bellCheer', haste: 1.25, time: 4 }, reso: { stunEvery: 4, stun: 0.3 } },
    } },
};
const cost = (base, mul) => Math.round(base * mul / 5) * 5;
function family(id, f) {
  const forms = {};
  for (const [fid, row] of Object.entries(f.forms)) {
    const from = row.from ?? null, up = from ? f.forms[from] : null, stage = from ? 3 : 2;
    forms[fid] = freeze({ id: fid, family: id, stage, from, name: row.name, desc: row.desc, look: row.look ?? up.look, dtype: row.dtype ?? up?.dtype ?? f.dtype, air: row.air ?? f.air,
      target: row.target ?? up?.target ?? null, job: row.job ?? up.job, beats: freeze(row.beats ?? up.beats), loses: freeze(row.loses ?? up.loses), cost: cost(f.cost, V5_RULES.stages[stage - 1]),
      partner: row.partner ?? null, resoText: row.resoText ?? '', reso: row.reso ? freeze(row.reso) : null, ability: row.ability ? freeze({ tier: 1, ...row.ability }) : null, row: freeze(row.row) });
  }
  return freeze({ family: id, name: f.name, role: f.role, kind: f.kind, support: f.support, air: f.air, dtype: f.dtype, target: f.target, baseCost: f.cost, job: f.job,
    beats: freeze(f.beats), loses: freeze(f.loses), strong: freeze(f.beats), weak: freeze(f.loses), base: freeze(f.base), levels: freeze([f.base]), branches: freeze({}), forms: freeze(forms) });
}
export const V5_TOWERS = freeze(Object.fromEntries(Object.entries(ROWS).map(([id, f]) => [id, family(id, f)])));
export const V5_FORMS = freeze(Object.assign({}, ...Object.values(V5_TOWERS).map(f => f.forms)));
export const V5_FINALES = freeze(Object.values(V5_FORMS).filter(f => f.stage === 3).map(f => f.id));
