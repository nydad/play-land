import { chapter, keepsakes } from './story.js'
import { routes } from './roads.js'
import { stages, foes } from './content.js'
import {
  c,
  art,
  rect,
  oval,
  slash,
  text,
  head,
  grad,
  light,
  poly,
  portrait,
  cream,
  gold,
  cyan,
  ink,
  muted,
  red,
} from './paint.js'

const stops = [
  [100, 407],
  [283, 385],
  [478, 413],
  [523, 274],
  [324, 264],
  [122, 288],
  [132, 147],
  [312, 109],
  [512, 130],
]
const objectives = [
  ['라디오에 깃든 목소리를 따라', '야시장 골목을 빠져나가자.'],
  ['오락기 속에 갇힌 마지막 경기를', '끝내고 관람권을 되찾자.'],
  ['10년 전, 구장에 자물쇠를 채운', '두억에게 그날의 일을 묻자.'],
  ['부서진 개찰구를 지나', '한별이 탄 막차를 찾아가자.'],
  ['한강 위로 흩어진 실밥을 따라', '유니폼의 이름표를 되찾자.'],
  ['달빛 검표소에서 승객 명단에', '빠진 마지막 이름을 찾자.'],
  ['관중석의 함성을 송신하는 탑.', '마이크를 잡고 대타를 알리자.'],
  ['산군의 발자국을 쫓아', '별이 새겨진 검표 도장을 찾자.'],
  ['흑범이 멈춰 둔 마지막 공.', '단비가 직접 타석에 설 차례다.'],
]
const detours = {
  1: ['폭주하는 투구기를 멈추고', '그 안의 관람권을 되찾자.'],
  4: ['망자의 배를 지키는 귀신에게서', '한별의 이름표를 돌려받자.'],
  7: ['번개가 지키는 제단을 넘어', '별 모양의 검표 도장을 찾자.'],
}
export const mapProgress = (a) => a.run?.stage ?? Math.min(8, Math.max(0, a.data.progress - 1))
const danger = (a, i) =>
  !!routes[i] && (a.run ? (a.run.stage === i ? !!a.run.road : a.run.prizes.includes(i)) : a.dangerReplay)
export function replay(a) {
  const i = a.cursor,
    stage = {
      stage: i,
      road: danger(a, i),
      memories: a.run?.memories ?? (a.data.endings === 2 ? [0, 1, 2] : []),
    }
  const finished = a.run ? i < a.run.cleared : i < a.data.progress
  if (!a.run && i === 8 && a.data.endings === 3) stage.memories = a.dangerReplay ? [] : [0, 1, 2]
  const pages = chapter(stage)
  if (finished && [2, 5].includes(i)) pages.push(...chapter(stage, 'after'))
  if (i === 8 && finished) {
    pages.push(...chapter(stage, 'last'))
    const j = a.data.endings === 3 ? (a.dangerReplay ? 1 : 2) : a.data.endings
    if (j) pages.push(...chapter({ ...stage, memories: j === 2 ? [0, 1, 2] : [] }, 'ending'))
  }
  return pages
}
export function journey(a) {
  const i = a.cursor,
    progress = mapProgress(a),
    hasRun = !!a.run
  const risk = danger(a, i)
  const key = risk ? routes[i].key : stages[i][0],
    label = risk ? routes[i].name : stages[i][1]
  rect(0, 0, 960, 540, ink)
  c.drawImage(art.nightmap, 0, 0, 638, 540)
  rect(0, 0, 640, 540, grad(0, 0, 0, 540, '#080b23ee', '#080f2c33', '#0a103e42', '#05091daa'))
  rect(601, 0, 51, 540, grad(601, 0, 650, 0, '#090c2300', ink))
  head(hasRun ? '서울 작전 지도' : '이야기 다시 보기', 28, 39, 31, cream, 'left', 4)
  text('사라진 9회 말', 588, 36, 15, gold, 'right', 'Dot', 4)
  for (let j = 0; j < 8; j++) {
    const line = [...stops[j], ...stops[j + 1]]
    poly(line, '#060921ba', 8)
    c.setLineDash([6, 6])
    poly(line, j < progress ? gold : '#b3bbcdac', 3)
    c.setLineDash([])
  }
  for (const [j, [x, y]] of stops.entries()) {
    const done = j < (a.run?.cleared ?? a.data.progress),
      boss = j % 3 === 2
    const col = j === i ? gold : j > progress ? '#9096ac' : done ? cyan : cream
    if (j === i) {
      light(x, y, 55, '#ff9c3299')
      oval(x, y, 26 + Math.sin(a.t * 5) * 2, 26 + Math.sin(a.t * 5) * 2, gold, 2)
      poly([x - 8, y - 41, x + 8, y - 41, x, y - 31], gold)
    }
    oval(x, y, 20, 20, ink)
    oval(x, y, 17, 17, boss && j <= progress ? red : ink)
    oval(x, y, 19, 19, col, 2)
    head(j + 1, x, y, 19, col)
    const nm = j > progress ? '? ? ?' : danger(a, j) ? routes[j].name : stages[j][1]
    text(nm, x, y + 37, 14, col, 'center', 'Dot', 4)
    if (j <= progress) a.hot.push({ x: x - 65, y: y - 26, w: 130, h: 75, i: j, command: 'inspect' })
  }
  const right = 793
  text('제 ' + (1 + Math.floor(i / 3)) + '장    /    STAGE  0' + (i + 1), right, 32, 14, gold)
  head(label, right, 72, 28, cream)
  c.drawImage(art[key], 646, 103, 294, 163)
  if (i % 3 === 2) {
    portrait(3 + Math.floor(i / 3), 652, 184, 76)
    slash(726, 229, 206, 31, '#130b22e9')
    text(foes[4 + Math.floor(i / 3)][0], 824, 245, 14, gold)
  }
  const lines = risk ? detours[i] : objectives[i]
  lines.forEach((s, j) => text(s, right, 293 + j * 24, 15, cream))
  rect(650, 343, 282, 1, '#343850')
  if (hasRun) {
    const n = Math.floor(i / 3)
    text((a.run.memories.includes(n) ? '★  ' : '☆  ') + keepsakes[n], right, 370, 15, gold)
    text(
      a.run.memories.includes(n)
        ? '차표 단서 획득'
        : n < 2
          ? n === 0
            ? '금빛 상자 · 위험 길 돌파 · 드론 4대'
            : '금빛 상자 · 위험 길 돌파 · 더비 4안타'
          : '일반 길 상자 · 위험 길 돌파',
      right,
      397,
      12,
      muted
    )
  } else if (routes[i] || (i === 8 && a.data.endings === 3)) {
    slash(657, 363, 272, 40, '#30334d')
    text(
      i === 8
        ? a.dangerReplay
          ? '엔딩  ·  빈 글러브  ↔'
          : '엔딩  ·  두 별의 귀가  ↔'
        : risk
          ? '일반 경로 보기  ↔'
          : '위험 경로 보기  ↔',
      right,
      383,
      15,
      cyan
    )
    a.hot.push({ x: 650, y: 357, w: 284, h: 53, command: 'swap' })
  } else
    text(
      i === 8 ? '발견한 엔딩도 함께 재생합니다' : '열어 본 구역의 이야기를 다시 봅니다',
      right,
      382,
      14,
      muted
    )
  slash(651, 428, 285, 45, red)
  head('장면 재생  ▶', right, 451, 21, cream)
  a.hot.push({ x: 647, y: 423, w: 294, h: 57, command: 'ok' })
  rect(0, 486, 960, 54, '#07091ce3')
  text('ESC   돌아가기', 36, 512, 14, cream, 'left')
  text(
    '← →  구역 선택       ' +
      (!hasRun && i === 8 && a.data.endings === 3
        ? 'R  엔딩 변경       '
        : !hasRun && routes[i]
          ? 'R  경로 변경       '
          : '') +
      'ENTER  장면 재생',
    923,
    512,
    14,
    gold,
    'right'
  )
  a.hot.push({ x: 0, y: 485, w: 200, h: 55, command: 'back' })
}
