// ??? nodes: one short scene, two or three choices. run() returns the result line.
// plate: the backdrop, a place where the scene could happen (all of them ship as stage plates).
// Effects only touch the run; the screen shows the line and moves on.
import { CHARMS, charmById } from './charms.js'
import { relicById } from './relics.js'

export const EVENTS = [
  {
    id: 'vending',
    plate: 'market',
    en: 'VENDING MACHINE',
    text: '동전 투입구에 혀가 달린 자판기. 배가 고프다고 한다.',
    options: [
      {
        label: '먹인다 (엽전 60)',
        cost: 60,
        run: (run) => {
          if (run.rng.chance(0.65)) {
            const r = run.relicOffers(1)[0]
            if (!r) return '꿀꺽. 끝.'
            run.addRelic(r.id)
            return `덜컹. 보물이 굴러 나왔다: ${relicById[r.id].en}`
          }
          return '꿀꺽. 끝. 트림까지 했다.'
        },
        result: 'relic',
      },
      {
        label: '발로 찬다',
        run: (run) => {
          if (run.rng.chance(0.45)) {
            run.coins += 90
            return '엽전 90개가 쏟아졌다.'
          }
          run.hp = Math.max(1, run.hp - 18)
          return '자판기가 되찼다. HP -18.'
        },
      },
      { label: '지나간다', run: () => '자판기가 서운한 눈치다.' },
    ],
  },
  {
    id: 'fortune',
    plate: 'east0',
    en: 'FORTUNE TELLER',
    text: '골목 끝 점집. "손금 한 번에 피 한 방울이면 돼."',
    options: [
      {
        label: '손을 내민다 (HP -12)',
        cond: (run) => run.charms.length > 0 && run.hp > 12,
        run: (run) => {
          run.hp -= 12
          const c = run.rng.pick(run.charms.filter((c) => c.lv < 4)) || run.charms[0]
          c.lv = Math.min(4, c.lv + 1)
          run.recompute()
          return `${charmById[c.id].en} LV ${c.lv}. "좋은 손이네."`
        },
      },
      {
        label: '복채를 낸다 (엽전 80)',
        cost: 80,
        run: (run) => {
          run.rerolls += 2
          return '"오늘 밤엔 다시 뽑아도 돼." 다시 뽑기 +2.'
        },
      },
      { label: '미신은 안 믿는다', run: () => '"그럼 왜 배트에 부적을 감았어?"' },
    ],
  },
  {
    id: 'stall',
    plate: 'market',
    en: 'MIDNIGHT STALL',
    text: '포장마차에 불이 켜져 있다. 주인은 안 보인다. 국물 냄새는 진짜다.',
    options: [
      {
        label: '우동 한 그릇 (엽전 40)',
        cost: 40,
        run: (run) => {
          const h = run.heal(0.5)
          return h > 0 ? `뜨끈하다. HP +${h}.` : '뜨끈하다.'
        },
      },
      {
        label: '국물만 얻어 마신다',
        run: (run) => {
          const h = run.heal(0.15)
          return h > 0 ? `국물은 공짜래. HP +${h}.` : '국물은 공짜래.'
        },
      },
    ],
  },
  {
    id: 'dice',
    plate: 'east0',
    en: 'DOKKAEBI DICE',
    text: '도깨비가 주사위를 흔든다. "홀? 짝? 판돈은 네 지갑 절반."',
    options: [
      {
        label: '홀',
        cond: (run) => run.coins >= 20,
        run: (run) => dice(run),
      },
      {
        label: '짝',
        cond: (run) => run.coins >= 20,
        run: (run) => dice(run),
      },
      { label: '도박은 안 한다', run: () => '"재미없는 녀석."' },
    ],
  },
  {
    id: 'shrine',
    plate: 'north3',
    en: 'OLD SHRINE',
    text: '무너진 사당. 제단 위에 부적 한 장이 아직 따뜻하다.',
    options: [
      {
        label: '피로 값을 치른다 (최대 HP -10)',
        run: (run) => {
          run.maxHpPenalty = (run.maxHpPenalty || 0) + 10
          const pool = CHARMS.filter((c) => !run.owned(c.id))
          const c = run.rng.pick(pool)
          run.take({ type: 'charm', id: c.id, r: 2 })
          return `${c.en} [EPIC]. 손이 차가워졌다.`
        },
      },
      {
        label: '절만 하고 간다',
        run: (run) => {
          run.sp = Math.min(300, (run.sp || 0) + 100)
          return '절 두 번. 기력 +100.'
        },
      },
    ],
  },
  {
    id: 'karaoke',
    plate: 'sideways1',
    en: 'COIN KARAOKE',
    text: '"100점 나오면 공짜!" 마이크가 혼자 켜졌다.',
    options: [
      {
        label: '부른다',
        run: (run) => {
          const s = run.rng.int(61, 100)
          if (s >= 95) {
            run.coins += 120
            run.heal(0.3)
            return `${s}점! 공짜에 팁까지. 엽전 +120.`
          }
          if (s >= 80) {
            run.coins += 40
            return `${s}점. 박수 몇 번. 엽전 +40.`
          }
          return `${s}점. 귀신들이 귀를 막았다.`
        },
      },
      { label: '탬버린만 친다', run: (run) => ((run.coins += 15), '박자는 완벽했다. 엽전 +15.') },
    ],
  },
  {
    id: 'cursedbat',
    plate: 'cages',
    en: 'DOKKAEBI BAT',
    text: '벽에 도깨비 방망이가 박혀 있다. 주인은 자리를 비웠다.',
    options: [
      {
        label: '뽑는다',
        cond: (run) => !run.relics.includes('club'),
        run: (run) => {
          run.addRelic('club')
          return 'DOKKAEBI BAT. 피해 +25%, 최대 HP -15.'
        },
      },
      {
        label: '부러뜨린다',
        run: (run) => {
          run.coins += 30
          return '뚝딱. 엽전 30개가 나왔다.'
        },
      },
    ],
  },
  {
    id: 'kid',
    plate: 'south0',
    en: 'LOST KID',
    text: '꼬마 귀신이 길을 잃었다. 사탕을 꼭 쥐고 있다.',
    options: [
      {
        label: '데려다준다 (HP -10)',
        run: (run) => {
          run.hp = Math.max(1, run.hp - 10)
          const r = run.relicOffers(1)[0]
          if (r) run.addRelic(r.id)
          return r ? `엄마 귀신이 뭘 쥐여 줬다: ${relicById[r.id].en}` : '엄마 귀신이 고개만 꾸벅했다.'
        },
      },
      {
        label: '사탕만 뺏는다',
        run: (run) => {
          run.coins += 25
          run.hurtMul = (run.hurtMul || 1) * 1.05
          return '엽전 25. 뒤통수가 따갑다. (받는 피해 +5%)'
        },
      },
    ],
  },
]

function dice(run) {
  const bet = Math.floor(run.coins / 2)
  if (run.rng.chance(0.5)) {
    run.coins += bet
    return `맞혔다! 엽전 +${bet}.`
  }
  run.coins -= bet
  return `"아깝네~" 엽전 -${bet}.`
}
export const eventById = Object.fromEntries(EVENTS.map((e) => [e.id, e]))
