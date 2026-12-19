// ??? nodes: one short scene, two or three choices. run() returns the result line.
// Effects only touch the run; the screen shows the line and moves on.
import { CHARMS, charmById } from './charms.js'
import { relicById } from './relics.js'

export const EVENTS = [
  {
    id: 'vending',
    en: 'HUNGRY VENDING MACHINE',
    text: '동전 투입구에 혀가 달린 자판기. 배가 고프다고 한다.',
    options: [
      {
        label: '엽전 60개를 먹인다',
        cost: 60,
        run: (run) => {
          if (run.rng.chance(0.65)) {
            const r = run.relicOffers(1)[0]
            if (!r) return '꿀꺽. 끝.'
            run.addRelic(r.id)
            return `덜컹. 보물이 굴러나왔다: ${relicById[r.id].en}`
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
          return '자판기가 되찼다. 체력 -18.'
        },
      },
      { label: '지나간다', run: () => '자판기가 서운한 눈치다.' },
    ],
  },
  {
    id: 'fortune',
    en: 'FORTUNE TELLER',
    text: '골목 끝 점집. "손금 한 번에 피 한 방울이면 돼."',
    options: [
      {
        label: '손을 내민다 (체력 -12)',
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
    en: 'MIDNIGHT STALL',
    text: '포장마차 국밥 한 그릇. 주인 얼굴이 안 보이는데, 냄새는 진짜다.',
    options: [
      {
        label: '한 그릇 (엽전 40)',
        cost: 40,
        run: (run) => {
          const h = run.heal(0.5)
          return `뜨끈하다. 체력 +${h}.`
        },
      },
      {
        label: '국물만 얻어 먹는다',
        run: (run) => {
          const h = run.heal(0.15)
          return `국물은 공짜래. 체력 +${h}.`
        },
      },
    ],
  },
  {
    id: 'dice',
    en: 'GOBLIN DICE',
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
    en: 'ABANDONED SHRINE',
    text: '무너진 사당. 제단 위에 부적 한 장이 아직 따뜻하다.',
    options: [
      {
        label: '피로 값을 치른다 (최대 체력 -10)',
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
          return '마음이 맑아진다. 기력 +100.'
        },
      },
    ],
  },
  {
    id: 'karaoke',
    en: 'KARAOKE BOX',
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
    en: 'CURSED BAT',
    text: '피 묻은 배트가 벽에 꽂혀 있다. 손잡이가 속삭인다. "더 세게."',
    options: [
      {
        label: '뽑는다',
        cond: (run) => !run.relics.includes('club'),
        run: (run) => {
          run.addRelic('club')
          return 'GOBLIN CLUB. 모든 피해 +25%, 최대 체력 -15.'
        },
      },
      {
        label: '부러뜨린다',
        run: (run) => {
          run.coins += 30
          return '쪼개진 손잡이에서 엽전 30개.'
        },
      },
    ],
  },
  {
    id: 'kid',
    en: 'LOST LITTLE GHOST',
    text: '꼬마 귀신이 운다. "엄마 찾아줘..." 손에 사탕을 꼭 쥐고 있다.',
    options: [
      {
        label: '데려다 준다 (다음 전투까지 체력 -10)',
        run: (run) => {
          run.hp = Math.max(1, run.hp - 10)
          const r = run.relicOffers(1)[0]
          if (r) run.addRelic(r.id)
          return r ? `엄마 귀신의 답례: ${relicById[r.id].en}` : '고맙다며 웃고 사라졌다.'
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
