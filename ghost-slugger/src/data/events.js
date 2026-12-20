import { SP_CAP } from '../data/spirit.js'
// ??? nodes: one short scene, two or three choices. run() returns the result line.
// plate: the backdrop, a place where the scene could happen (all of them ship as stage plates).
// Effects only touch the run; the screen shows the line and moves on.
// play: the option opens a small game on the event screen (scenes/alley.js); run() stays as the
// headless roll, settle() pays what the game decided. fight: NEXT starts an ELITE room.
import { CHARMS, charmById } from './charms.js'
import { relicById } from './relics.js'
import { cardFor, TOAD_PTS, CARD_PTS, SET_PTS } from '../sim/arcade.js'

export const EVENTS = [
  {
    id: 'vending',
    plate: 'market',
    en: 'VENDING MACHINE',
    text: '자판기 동전 투입구에 혀가 달려 있다. 배가 고프단다.',
    options: [
      {
        label: '먹인다 (엽전 60)',
        cost: 60,
        run: (run) => {
          if (run.rng.chance(0.65)) {
            const r = run.relicOffers(1)[0]
            if (!r) return '꿀꺽 삼키고 그만이다.'
            run.addRelic(r.id)
            return `덜컹 하더니 보물이 굴러 나왔다: ${relicById[r.id].en}`
          }
          return '삼키고 트림까지 한다. 그게 다다.'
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
    text: '골목 끝 점집 할매가 손을 내민다. "손금 한 번에 피 한 방울이면 돼."',
    options: [
      {
        label: '손바닥을 편다 (HP -12)',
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
          return '"오늘 밤엔 다시 뽑아도 돼." REROLL +2.'
        },
      },
      { label: '미신은 안 믿는다', run: () => '"그럼 왜 배트에 부적을 감았어?"' },
    ],
  },
  {
    id: 'stall',
    plate: 'market',
    en: 'MIDNIGHT STALL',
    text: '주인 없는 포장마차에 우동 국물이 끓고 있다. 냄비에 "국물은 공짜"라고 붙어 있다.',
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
        label: '국물만 떠 마신다',
        run: (run) => {
          const h = run.heal(0.15)
          return h > 0 ? `짜다. 그래도 HP +${h}.` : '짜다.'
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
    text: '무너진 사당 제단 위에 부적 한 장이 아직 따뜻하다.',
    options: [
      {
        label: '피로 값을 치른다 (최대 HP -10)',
        run: (run) => {
          run.maxHpPenalty = (run.maxHpPenalty || 0) + 10
          const pool = CHARMS.filter((c) => !run.owned(c.id) && !run.isLocked(c.id))
          const c = run.rng.pick(pool)
          run.take({ type: 'charm', id: c.id, r: 2 })
          return `${c.en} [EPIC]. 손이 차가워졌다.`
        },
      },
      {
        label: '절만 하고 간다',
        run: (run) => {
          run.sp = Math.min(SP_CAP, (run.sp || 0) + 100)
          return '절을 두 번 했다. 기력 +100.'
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
            return `${s}점! 공짜에 팁까지 받았다. 엽전 +120.`
          }
          if (s >= 80) {
            run.coins += 40
            return `${s}점이 나왔다. 박수 몇 번에 엽전 +40.`
          }
          return `${s}점이 나오자 귀신들이 귀를 막았다.`
        },
      },
      { label: '탬버린만 친다', run: (run) => ((run.coins += 15), '박자는 완벽했다. 엽전 +15.') },
    ],
  },
  {
    id: 'cursedbat',
    plate: 'cages',
    en: 'DOKKAEBI BAT',
    text: '벽에 도깨비 배트가 박혀 있다. "뽑지 마시오" 딱지가 붙었다.',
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
          return '뚝딱 하니 엽전 30개가 나왔다.'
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
          return '엽전 25개를 챙겼다. 뒤통수가 따갑다. (받는 피해 +5%)'
        },
      },
    ],
  },
  {
    id: 'ticket',
    plate: 'station',
    en: 'TICKET CHECK',
    text: '막차 개찰구에서 검은 갓을 쓴 역무원 셋이 표를 본다.',
    options: [
      {
        label: '표를 산다 (엽전 40)',
        cost: 40,
        run: (run) => {
          const h = run.heal(0.3)
          return h > 0 ? `통과했다. 막차 히터가 세다. HP +${h}.` : '통과했다. 막차 히터가 세다.'
        },
      },
      {
        label: '개찰구를 넘는다 (ELITE)',
        fight: true,
        run: () => '"표 검사합니다." 뒤에서도 들린다.',
      },
      { label: '다음 차를 기다린다', run: () => '오지 않는다.' },
    ],
  },
  {
    id: 'shell',
    plate: 'market',
    en: 'SHELL GAME',
    text: '사내가 놋그릇 셋 중 하나에 야구공을 넣고 엎는다. "공은 하나야. 잘 봐."',
    options: [
      {
        label: '건다 (지갑 절반)',
        cond: (run) => run.coins >= 20,
        play: 'shell',
        run: (run) => shell(run, run.rng.chance(0.5)),
        settle: (run, won) => shell(run, won),
      },
      { label: '구경만 한다', run: () => '옆 사람이 시계까지 잃었다.' },
    ],
  },
  {
    id: 'claw',
    plate: 'arcade',
    en: 'CLAW MACHINE',
    text: '구석 인형뽑기 유리 안에 금두꺼비가 앉아 있다.',
    options: [
      {
        label: '한 판 (엽전 30)',
        cost: 30,
        play: 'claw',
        run: (run) => claw(run, run.rng.chance(0.55) ? run.rng.int(0, 2) : -1),
        settle: (run, prize) => claw(run, prize),
      },
      { label: '유리를 두드린다', run: () => '금두꺼비가 눈을 피했다.' },
    ],
  },
]

// the shell game: the bet is half the wallet, paid even
function shell(run, won) {
  const bet = Math.floor(run.coins / 2)
  if (won) {
    run.coins += bet
    return `공이 있다. 엽전 +${bet}.`
  }
  run.coins -= bet
  return `빈 그릇이다. 엽전 -${bet}.`
}
// the claw: 0 the toad, 1 a baseball card, 2 a coin pouch, -1 nothing
export const CLAW_PRIZES = ['toad', 'card', 'pouch']
function claw(run, prize) {
  if (prize === 0) {
    run.addScore(TOAD_PTS)
    run.tick('toads', 'toad')
    return `금두꺼비가 걸려 나왔다. +${TOAD_PTS.toLocaleString('en-US')}점.`
  }
  if (prize === 1) {
    const missing = [0, 1, 2, 3, 4].filter((i) => !run.cards[i])
    const n = missing.length ? run.rng.pick(missing) : 0
    run.addScore(CARD_PTS)
    if (cardFor(run, n)) {
      run.addScore(SET_PTS)
      return `야구 카드 #${n + 1}. FULL SET. +${(CARD_PTS + SET_PTS).toLocaleString('en-US')}점.`
    }
    return `야구 카드 #${n + 1}. +${CARD_PTS.toLocaleString('en-US')}점.`
  }
  if (prize === 2) {
    run.coins += 50
    return '엽전 주머니. 엽전 +50.'
  }
  return '집게가 미끄러졌다.'
}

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
