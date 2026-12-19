import { tactics } from './arcade.js'
import { canReverse } from './grapple.js'
import { meleeETA } from './game.js'
import { drawRide } from './ride.js'
import { wardenNames } from './wardens.js'
import { variantNames } from './variants.js'
import { journey } from './map.js'
import { cinema, finale } from './cinema.js'
import { keepsakes, crossings, reunited } from './story.js'
import { feats } from './records.js'
import { routes } from './roads.js'
import {
  clamp,
  linked,
  links,
  stages,
  heroNames,
  levels,
  kits,
  charms,
  foes,
  clock,
  score,
  tips,
} from './content.js'
import {
  c,
  canvas,
  art,
  rect,
  oval,
  slash,
  text,
  head,
  grad,
  light,
  icon,
  sprite,
  portrait,
  backdrop,
  motes,
  poly,
  world,
  drawEffect,
  cream,
  ink,
  red,
  cyan,
  muted,
  gold,
} from './paint.js'
const center = 'center',
  left = 'left',
  right = 'right'
export const titleRows = ['아케이드', '오늘의 도전', '조작법', '환경 설정', '기록실']
export const pauseRows = ['계속하기', '조작법', '환경 설정', '타이틀로']
export const settingsRows = [
  '배경 음악',
  '효과음',
  '화면 흔들림',
  '조작 안내',
  '전체 화면',
  '이야기 연출',
  '돌아가기',
]
const tipsRows = [
  ['이동', 'W A S D', '방향키', '적과 발 위치를 맞추세요.'],
  ['타격', 'J', 'Z', '길게 누르면 3연타. 귀불도 튕겨 냅니다.'],
  ['점프', 'K', 'X', '공중에서 타격하면 내려찍습니다.'],
  ['회피', 'L', 'C', '공격 직전에 피하면 기력이 오릅니다.'],
  ['잡기', 'U', 'B', '적을 든 뒤 방향과 타격으로 던집니다.'],
  ['백호 소환', 'I', 'V', '기력 100에 모든 적을 공격합니다.'],
]
function keyCap(k, x, y, w = 21) {
  rect(x, y - 9, w, 18, '#43455a')
  rect(x, y - 10, w, 17, '#eae5d8')
  text(k, x + w / 2, y - 1, 11, ink)
}
function zone(a, x, y, w, h, i, command = 'ok') {
  a.hot.push({ x, y, w, h, i, command })
}
function triangle(x, y, color, d = 1) {
  poly([x, y - 7, x + 9 * d, y, x, y + 7], color)
}
function logo(t) {
  c.save()
  c.translate(218, 161)
  c.rotate(-0.076)
  c.transform(1, 0, -0.14, 1, 0, 0)
  for (let i = 0; i < 11; i++) {
    const y = -40 + i * 10,
      x = -180 + ((i * 19) % 36)
    poly([x - 27, y, x + 270, y - 6, x + 326, y + 7, x + 15, y + 5], i % 3 ? '#bd102b' : '#e82735')
  }
  c.save()
  c.translate(105, -49)
  c.rotate(0.035)
  icon(0, 0, 0, 82)
  c.restore()
  const word = '귀문타자'
  c.lineJoin = 'miter'
  c.font = '99px Head'
  c.textBaseline = 'middle'
  c.textAlign = 'center'
  for (let layer = 0; layer < 5; layer++)
    for (let i = 0; i < 4; i++) {
      c.save()
      c.translate(-131 + i * 87, [1, 4, 1, 3][i])
      c.rotate([-0.035, 0.02, -0.03, 0.04][i])
      const char = word[i]
      const y = [10, 8, 4, 0, 0][layer]
      if (layer < 4) {
        c.strokeStyle = ['#120820', '#ff883e', '#301029', '#0c0c24'][layer]
        c.lineWidth = [12, 7, 10, 6][layer]
        c.strokeText(char, 0, y)
      } else {
        c.fillStyle =
          i < 2
            ? grad(0, -44, 0, 36, '#ffffff', '#fff8df', '#ffc069')
            : grad(0, -45, 0, 37, '#fff19b', '#ff963b', '#ff372a')
        c.fillText(char, 0, -1)
      }
      c.restore()
    }
  poly([-193, 54, 181, 45, 127, 54, -153, 61], '#ff3443')
  slash(-133, 54, 272, 29, '#0b0c24')
  text('G H O S T   S L U G G E R', 1, 68, 15, gold)
  slash(-138, -83, 198, 32, '#0a1028ed', 14)
  head('사라진 9회 말', -40, -68, 22, '#fff0ac', 'center', 2)
  c.restore()
}
function title(a, t) {
  backdrop('poster')
  rect(0, 0, 530, 540, grad(0, 0, 530, 0, '#04052055', '#0706252b', '#00000000'))
  rect(0, 321, 540, 219, grad(0, 320, 0, 540, '#04061800', '#05051b8a', '#03061cd9'))
  motes(t, false, 45)
  logo(t)
  const x = 187
  titleRows.forEach((s, i) => {
    const hit = i === a.cursor,
      y = 295 + i * 41
    if (hit) {
      slash(x - 110, y - 18, 228, 36, '#9c1736')
      slash(x - 119, y - 20, 236, 35, grad(x - 105, y, x + 131, y, '#ff2452', '#fa3442', '#c8153300'))
      for (let j = 0; j < 3; j++)
        poly([x - 112, y + 12 - j * 13, x - 151 - j * 7, y + 15 - j * 13, x - 85, y + 3 - j * 13], red)
      triangle(x - 89 + Math.sin(t * 7) * 2, y - 2, gold)
    }
    head(s, x, y, hit ? 25 : 21, hit ? '#fff6d4' : '#e6e5f4', center, hit ? 2 : 4)
    zone(a, x - 116, y - 21, 235, 39, i)
  })
  text('HI-SCORE', 34, 26, 13, gold, left, 'Dot', 2)
  text(score(a.data.high), 117, 26, 14, cream, left, 'Dot', 2)
  text('승리  ' + a.data.wins, 220, 26, 12, cyan, left, 'Dot', 2)
  if (a.data.endings)
    text('엔딩  ' + (a.data.endings === 3 ? 2 : 1) + '/2', 304, 26, 12, cream, left, 'Dot', 3)
  keyCap('↑↓', 33, 506, 32)
  text('선택', 73, 505, 12, cream, left)
  keyCap('ENTER', 119, 506, 51)
  text('결정', 178, 505, 12, cream, left)
  keyCap('F', 226, 506)
  text('전체 화면', 255, 505, 12, cream, left)
  if (Math.sin(t * 4) > -0.55) text('F R E E   P L A Y', 861, 489, 14, gold, right, 'Dot', 3)
  text('GHOST SLUGGER    SOLO', 934, 513, 11, '#e3daf3', right, 'Dot', 3)
}
function panel(x, y, w, h, accent = gold) {
  rect(x - 4, y - 4, w + 8, h + 8, '#03051bd1')
  rect(x, y, w, h, '#444567')
  rect(x + 2, y + 2, w - 4, h - 4, '#0e1129')
  rect(x, y, 54, 3, accent)
  rect(x + w - 54, y + h - 3, 54, 3, accent)
}
function fillPage(a, caption, sub) {
  if (!a.run) {
    backdrop('poster')
    rect(0, 0, 960, 540, '#050820ce')
    motes(a.t)
  } else rect(0, 0, 960, 540, '#04071bc9')
  text(sub, 480, 53, 13, gold)
  head(caption, 480, 94, 38, cream, center, 4)
}
function strip(a, s, y, i, w = 360, x = 480) {
  const active = a.cursor === i
  slash(x - w / 2, y - 22, w, 43, active ? red : '#13182ff5')
  if (active) triangle(x - w / 2 + 22, y, gold)
  head(s, x, y, 22, active ? cream : '#c1c8df')
  zone(a, x - w / 2, y - 23, w, 46, i)
}
function back(a) {
  text('ESC   돌아가기', 39, 504, 13, cream, left, 'Dot', 3)
  zone(a, 13, 482, 159, 43, null, 'back')
}
function setup(a) {
  fillPage(a, a.daily ? '오늘의 도전' : '아케이드', 'P L A Y   B A L L')
  const g = a.data.progress,
    k = a.kit
  panel(87, 138, 786, 304)
  const xx = 235
  light(233, 306, 150, '#ea204b52')
  oval(236, 379, 117, 17, '#060719')
  sprite('hero', 0, xx, 380, 199 + Math.sin(a.t * 4) * 3)
  text('1P  단비', 235, 412, 15, cyan)
  if (a.daily) {
    const d = a.daily
    text(d.date + '   /   매일 한국 시간 0시 갱신', 613, 171, 14, cyan)
    head(d.label, 613, 213, 24, gold)
    icon(d.starter, 439, 264, 53)
    text('보통   /   열혈 타자   +   ' + charms[d.starter][0], 639, 252, 15, cream)
    text(charms[d.starter][1].replace('|', ' '), 639, 280, 13, muted)
    text('오늘의 최고 점수   ' + score(a.data.dailyDay === d.day ? a.data.dailyBest : 0), 613, 330, 16, cyan)
    strip(a, '도전 시작', 388, 2, 429, 613)
    text('오늘은 같은 조건으로 몇 번이든 도전할 수 있습니다.', 622, 504, 13, cream)
    back(a)
    return
  }
  const row = (s, desc, label, y, i) => {
    const selected = a.cursor === i
    if (selected) slash(389, y - 25, 452, 76, '#222542')
    text(label, 414, y, 14, selected ? gold : muted, left)
    head(s, 626, y, 22, selected ? cream : muted)
    triangle(496, y, selected ? gold : muted, -1)
    triangle(792, y, selected ? gold : muted)
    text(desc, 611, y + 30, 13, muted, center, 'Dot', 0, 420)
    zone(a, 389, y - 29, 184, 78, i, 'left')
    zone(a, 573, y - 29, 268, 78, i, 'right')
  }
  row(levels[a.level][0], levels[a.level][1], '난이도', 181, 0)
  row(kits[k][0], g < kits[k][3] ? kits[k][3] + '구역 돌파 시 해금' : kits[k][1], '장비', 278, 1)
  strip(a, g < kits[k][3] ? '잠긴 장비' : '출격!', 388, 2, 429, 613)
  text('← →  변경     ↑ ↓  선택     ENTER  결정', 666, 504, 13, cream)
  back(a)
}
function guide(a) {
  fillPage(a, '조작법', 'H O W   T O   P L A Y')
  panel(66, 132, 828, 328)
  for (const [s, x] of [
    ['동작', 140],
    ['기본 키', 265],
    ['보조 키', 400],
    ['사용법', 663],
  ])
    text(s, x, 165, 15, gold)
  tipsRows.forEach((row, i) => {
    const y = 193 + i * 35
    if (i % 2 === 0) rect(84, y - 17, 792, 33, '#1a1e38')
    row.forEach((s, j) =>
      text(
        s,
        [140, 265, 400, 493][j],
        y,
        14,
        [cream, cyan, cyan, cream][j],
        j === 3 ? left : center,
        'Dot',
        0,
        360
      )
    )
  })
  text(
    '던지기 · 특수타(점프나 회피 후 타격) · 반사나 절묘한 회피로 만루를 만들고 3타로 홈런!',
    480,
    406,
    13,
    gold
  )
  text(
    '게임패드   왼쪽 스틱 이동   X 타격   A 점프   B 회피   Y 백호   RB 잡기   START 일시 정지',
    480,
    435,
    13,
    muted
  )
  back(a)
}
function mapLink(a, x, y, w, label = 'G  작전 지도') {
  slash(x, y, w, 34, '#282d49')
  text(label, x + w / 2, y + 17, 13, cyan)
  zone(a, x - 3, y - 4, w + 6, 42, null, 'map')
}
function board(a) {
  fillPage(a, '기록실', 'H A L L   O F   F A M E')
  panel(72, 126, 816, 218)
  const columns = [126, 229, 342, 461, 591, 712, 816]
  ;['순위', '점수', '난이도', '장비', '돌파', '연타', '시간'].forEach((v, i) =>
    text(v, columns[i], 150, 13, gold)
  )
  if (!a.data.board.length) text('첫 도전을 마치면 이곳에 점수가 기록됩니다.', 480, 238, 16, muted)
  a.data.board.forEach((row, i) => {
    const y = 184 + i * 34
    if (i % 2 === 0) rect(89, y - 16, 781, 31, '#1a1e39')
    const fields = [
      i + 1 + '위   ' + row.party + 'P',
      score(row.score),
      levels[row.level][0],
      kits[row.kit][0],
      row.stage === 9 ? '완주' : row.stage + '구역',
      row.best,
      clock(row.time),
    ]
    fields.forEach((v, j) =>
      text(v, columns[j], y, 14, j === 1 ? gold : row.stage === 9 ? cyan : cream, center, 'Dot', 0, 119)
    )
  })
  feats.forEach((v, i) => {
    const x = 78 + (i % 3) * 276,
      y = 358 + Math.floor(i / 3) * 58,
      won = a.data.badges & (1 << i)
    slash(x, y, 252, 52, won ? '#2b2736' : '#101429e6')
    c.save()
    if (!won) c.globalAlpha = 0.37
    icon(v.icon, x + 35, y + 26, 35)
    c.restore()
    text(v.name, x + 66, y + 16, 14, won ? gold : muted, left)
    text(v.goal, x + 66, y + 37, 12, won ? cream : muted, left)
    if (won) text('★', x + 223, y + 19, 14, gold)
  })
  back(a)
  mapLink(a, 215, 486, 214, 'G  이야기 다시 보기')
  text(
    '최고 점수 5개     /     업적  ' + feats.filter((_, i) => a.data.badges & (1 << i)).length + ' / 6',
    711,
    504,
    13,
    cream
  )
}
function settings(a) {
  fillPage(a, '환경 설정', 'O P T I O N S')
  const o = a.data
  const vals = [
    o.music,
    o.fx,
    o.shake ? '켜짐' : '꺼짐',
    o.help ? '켜짐' : '꺼짐',
    document.fullscreenElement ? '창 모드' : '전체 화면',
    o.scenes ? '켜짐' : '엔딩만',
  ]
  settingsRows.forEach((s, i) => {
    const y = 150 + i * 49,
      active = a.cursor === i
    if (i === 6) return strip(a, s, y, i, 478)
    slash(240, y - 22, 480, 44, active ? red : '#11162eea')
    head(s, 278, y, 19, cream, left)
    if (i < 2) {
      for (let k = 0; k < 10; k++) slash(493 + k * 16, y - 8, 13, 16, k < vals[i] ? gold : '#393656', 4)
    } else text(vals[i], 574, y, 15, cream)
    if (active) {
      triangle(471, y, gold, -1)
      triangle(670, y, gold)
    }
    zone(a, 240, y - 23, 310, 46, i, 'left')
    zone(a, 550, y - 23, 170, 46, i, 'right')
  })
  back(a)
}
function meter(x, y, w, h, n, color) {
  rect(x - 2, y - 2, w + 4, h + 4, '#03061a')
  rect(x, y, w, h, '#39334a')
  const l = w * clamp(n, 0, 1)
  rect(x, y, l, h, color)
  rect(x, y, l, 2, '#ffffff62')
  for (let i = 1; i < 10; i++) rect(x + (w * i) / 10, y, 1, h, '#03061966')
}
function hud(a, g, t) {
  const duo = g.players.length === 2
  for (const p of g.players) {
    const x = p.id ? 663 : 20,
      col = p.id ? cyan : gold
    slash(x, 16, 274, 59, '#07091fe6', 9)
    slash(x + 1, 17, 55, 56, p.id ? '#09516b' : '#89243a', 8)
    c.save()
    c.beginPath()
    c.rect(x + 4, 12, 50, 61)
    c.clip()
    portrait(p.id, x + 2, 16, 57, 57)
    c.restore()
    text(p.id + 1 + 'P', x + 64, 28, 13, col, left)
    head(heroNames[p.id], x + 94, 28, 17, cream, left)
    text(p.hp ? p.hp + ' / ' + p.max : '다음 구역에서 부활', x + 259, 28, 12, cream, right)
    meter(x + 62, 41, 199, 12, p.hp / p.max, p.hp < p.max * 0.3 ? red : '#ffbc37')
    meter(x + 62, 59, 158, 7, p.energy / 100, p.energy === 100 ? '#8ffff4' : '#25dfe3')
    text(p.energy >= 100 ? '백호!' : Math.floor(p.energy) + '%', x + 261, 62, 11, cyan, right)
    if (p.guard) text('◆'.repeat(p.guard), x + 158, 28, 12, cyan)
    if (p.weapon) {
      const w = p.weapon
      const at = p.id ? 741 : 169
      slash(at, 77, 129, 27, '#0a0d24d9')
      icon(w.icon, at + 17, 90, 22)
      text(w.name + ' ×' + w.charges, at + 33, 90, 12, gold, left)
    }
  }
  if (!duo) {
    slash(671, 16, 226, 52, '#07091fd9')
    text('SCORE', 689, 32, 12, gold, left)
    text(score(g.score), 877, 33, 18, cream, right)
    text((g.daily ? 'DAY  ' : 'BEST  ') + score(Math.max(a.oldHigh, g.score)), 877, 56, 11, muted, right)
    text(clock(g.time), 689, 56, 11, cyan, left)
  }
  const y = duo ? 92 : 28
  slash(372, 14, 216, 48, '#090d24da')
  text('STAGE  0' + (g.stage + 1) + '   /   09', 480, 26, 12, gold)
  head(g.wave === 2 && g.interior ? g.interior.name : g.zone[1], 480, 47, 18)
  zone(a, 372, 14, 216, 48, null, 'map')
  const boss = g.enemies.find((e) => e.boss)
  if (boss) {
    const yy = duo ? 107 : 96
    text(foes[boss.type][0] + (boss.enraged ? '  ·  격노' : ''), 480, yy - 15, 15, cream, center, 'Dot', 4)
    meter(284, yy, 392, 10, boss.hp / boss.max, boss.enraged ? '#ff842c' : red)
  } else if (g.warden?.hp) {
    const e = g.warden
    const color = [gold, cyan, '#ff814b'][e.warden]
    text(
      '수문장   /   ' + wardenNames[e.warden] + (e.plates ? '   +' + e.plates : ''),
      480,
      80,
      15,
      color,
      center,
      'Dot',
      4
    )
    meter(327, 94, 306, 8, e.hp / e.max, color)
  } else if (!g.boss) text('거리  ' + g.wave + ' / ' + g.zone[3].length, 480, 76, 12, cream, center, 'Dot', 3)
  const bx = duo ? 912 : 920,
    by = duo ? 95 : 41
  rect(bx - 15, by - 15, 31, 31, '#07091fd9')
  for (const n of [-6, 2]) rect(bx + n, by - 7, 4, 14, cream)
  zone(a, bx - 21, by - 21, 43, 43, null, 'pause')
  if (duo) text('SCORE  ' + score(g.score), 31, y, 14, gold, left, 'Dot', 3)
  g.perks.forEach((i, j) => icon(i, 35 + j * 28, 121, 24))
  if (!duo) {
    slash(104, 78, 194, 26, '#060821db')
    if (g.bases === 7) {
      text('◆ 만루   3타로 홈런! ◆', 201, 91, 13, Math.sin(t * 8) > 0 ? gold : cream)
    } else {
      ;['던지기', '특수타', '반격'].forEach((label, i) => {
        const x = 117 + i * 65
        const on = g.bases & (1 << i)
        poly([x, 85, x + 6, 91, x, 97, x - 6, 91], on ? gold : '#555677')
        text(label, x + 10, 91, 11, on ? gold : cream, left)
      })
    }
    text('★ ' + g.memories.length + ' / 3', 33, 91, 14, gold, left, 'Dot', 3)
  }
  if (g.mission) {
    const m = g.mission,
      mc = m.status === 'done' ? cyan : m.status === 'active' ? gold : muted
    const yy = duo ? 123 : 89
    slash(656, yy - 13, 235, 27, '#070920c9')
    text(m.label, 672, yy, 12, cream, left, 'Dot', 0, 161)
    text(m.status === 'done' ? '달성' : m.status === 'failed' ? '종료' : m.progress, 874, yy, 12, mc, right)
  }
  if (!g.boss && g.focus && g.focus.t > 0 && g.focus.e.warden == null && !g.go) {
    const e = g.focus.e
    slash(688, duo ? 145 : 112, 193, 25, '#090c21b0')
    const fy = duo ? 158 : 125
    text(
      (e.elite ? '정예 ' : '') + (variantNames[e.variant] ?? foes[e.type][0]),
      702,
      fy,
      11,
      e.elite ? gold : cream,
      left,
      'Dot',
      0,
      77
    )
    meter(781, fy - 4, 84, 8, e.hp / e.max, e.elite ? gold : red)
  }
  if (g.combo > 1) {
    const x = g.go && g.west ? 855 : 76,
      cy = g.go && g.west ? 162 : 179
    c.save()
    c.translate(x, cy)
    c.transform(1, 0, -0.17, 1, 0, 0)
    head(g.combo, 0, 0, 50, gold, center, 6)
    head('HITS', 0, 29, 20, cream, center, 4)
    rect(-30, 42, (g.comboTime / 2.25) * 60, 3, red)
    c.restore()
  }
  if (g.phase === 'fight' && g.go && !g.transit) {
    const d = g.door
    if (d) {
      const x = d.x - g.cam,
        y = d.dy < 0 ? 209 : 456
      const aligned = g.alive().some((p) => Math.abs(p.x - d.x) <= 78)
      const hint = (d.dy < 0 ? '↑  ' : '↓  ') + d.label + (d.optional ? '    기력 +20' : '')
      const width = d.optional ? 224 : 164
      slash(x - width / 2, y - 18, width, 36, ink)
      text(hint, x, y, 15, aligned ? cream : cyan, center, 'Dot', 2, width - 19)
      if (!aligned) {
        const s = g.nav?.x || 1
        head(s > 0 ? '▶' : '◀', x - s * (width / 2 + 14 + 4 * Math.sin(t * 9)), y, 22, gold, center, 3)
      }
    }
    if (!d || d.optional) {
      const dir = g.west ? -1 : 1,
        centerX = dir < 0 ? 136 : 837
      c.save()
      c.translate(centerX + Math.sin(t * 9) * 8, 193)
      c.scale(dir, 1)
      c.transform(1, 0, -0.16, 1, 0, 0)
      poly([-65, -17, 23, -17, 21, -33, 80, 0, 21, 33, 23, 17, -65, 17], ink)
      poly(
        [-58, -13, 27, -13, 26, -26, 70, 0, 26, 26, 27, 13, -58, 13],
        Math.sin(t * 9) > 0.05 ? gold : '#ff803e'
      )
      c.scale(dir, 1)
      head('GO!', -11 * dir, 0, 38, cream, center, 6)
      c.restore()
      text(
        d ? '큰길로 직진' : g.west ? '왼쪽으로 이동' : '오른쪽으로 이동',
        centerX,
        236,
        13,
        cream,
        center,
        'Dot',
        4
      )
    }
    const line = crossings[g.zone[0]]?.[g.wave - 1]
    if (line) {
      slash(251, 127, 458, 43, '#070a21df')
      const who = g.wave === 1 ? 0 : 1
      portrait(who, 265, 130, 37)
      text(line, 319, 149, 15, cream, left, 'Dot', 0, 364)
    }
  }
  if (g.warden?.hp && g.shout > 0) {
    const i = g.warden.warden
    c.save()
    c.globalAlpha = clamp(g.shout * 4, 0, 1)
    slash(273, 119, 412, 77, '#0b0b21ee', 28)
    slash(298, 119, 387, 3, red, 2)
    slash(273, 193, 387, 3, gold, 2)
    const side = art.wards.width / 3
    c.drawImage(art.wards, side * i + 8, 8, side - 16, side - 16, 306, 122, 71, 71)
    head(wardenNames[i], 512, 143, 28, gold)
    text(
      [
        '금줄 파동을 뛰어넘어!',
        '붉은 줄에 묶여도 귀불은 쳐낼 수 있어!',
        '쇠를 먹을 때 3타나 내려찍기로 끊어!',
      ][i],
      513,
      177,
      13,
      cream
    )
    c.restore()
  } else if (!g.go && (g.intro > 0 || g.shout > 0)) {
    c.save()
    c.globalAlpha = clamp(Math.max(g.intro, g.shout) * 3, 0, 1)
    const start = g.intro > 0
    const line = start
      ? g.boss
        ? 'WARNING!'
        : g.zone[1]
      : g.reinforcements
        ? '협공 주의!'
        : g.wave === 2 && g.interior
          ? g.interior.name
          : '거리  0' + g.wave
    slash(283, 134, 394, 48, '#06071bcd', 21)
    head(line, 480, 157, 32, g.boss || g.reinforcements ? '#ff594f' : start ? cream : gold, center, 3)
    if (start) text('“' + g.zone[2] + '”', 480, 199, 14, gold, center, 'Dot', 4)
    c.restore()
  }
  if (g.boss && boss && boss.hp && boss.mode === 'wind') {
    const label = {
      rush: boss.type === 4 ? '들배지기  ·  위아래로 피하기' : '범의 질주  ·  위아래로 피하기',
      smash: boss.type === 4 ? '도깨비방망이  ·  점프' : '산울림  ·  점프',
      fan: boss.type === 5 ? '길잃은 혼불  ·  받아치기' : '범불  ·  받아치기',
      warp: '저승길 열기  ·  원 밖으로',
      rain:
        g.level && boss.enraged && boss.type >= 5
          ? boss.type === 5
            ? '달빛 장막  ·  위아래로 피하기'
            : '범의 발톱  ·  점프!'
          : ['도깨비불', '황천의 비', '산군의 호령'][boss.type - 4] + '  ·  원 밖으로',
    }[boss.kind]
    const ready = canReverse(g, boss)
    slash(347, 121, 266, 34, ready ? '#1c676cfa' : '#9d1234ec')
    text(ready ? '지금 잡기!  ·  되치기' : label, 480, 138, 15, ready ? gold : cream)
    rect(354, 154, 250 * (1 - boss.clock / boss.wind), 3, gold)
  }
  if (g.mission?.key === 'forest' && g.mission.status === 'active' && !g.go && g.phase === 'fight') {
    for (const p of g.alive()) {
      if (p.z || p.stun || p.roll || p.parry || p.slide || p.grab || p.ult) continue
      const eta = Math.min(...g.enemies.map((e) => meleeETA(e, p)))
      if (eta > 0.34) continue
      const x = clamp(p.x - g.cam, 64, 896),
        y = p.y - 180
      const imminent = eta <= 0.14
      slash(x - 58, y - 12, 116, 24, imminent ? '#187270ed' : ink, 8)
      text(imminent ? '지금 회피!' : '회피 준비', x, y, 14, imminent ? cream : gold)
      rect(x - 51, y + 11, 102 * (1 - eta / 0.34), 2, imminent ? cyan : gold)
    }
  }
  if (g.slamTime && g.phase === 'fight' && (!boss || boss.hp)) {
    c.save()
    c.globalAlpha = Math.min(1, g.slamTime * 5)
    c.translate(480 + Math.max(0, g.slamTime - 0.67) ** 2 * 8000, 202)
    c.transform(1, -0.05, -0.14, 1, 0, 0)
    slash(-207, -25, 414, 53, '#9d1234ef', 29)
    head('GRAND SLAM!', 0, 4, 47, red, center, 7)
    head('GRAND SLAM!', 0, 0, 47, gold, center, 3)
    c.restore()
  }
  if (g.boss && boss && !boss.hp) {
    c.save()
    c.translate(480, 214)
    c.transform(1, 0, -0.2, 1, 0, 0)
    head('K.O.', 4, 7, 92, red, center, 11)
    head('K.O.', 0, 0, 92, gold, center, 6)
    c.restore()
  }
  if (g.phase === 'fight' && g.grace > 0 && !g.notice) {
    slash(268, 154, 424, 46, '#161129e8')
    text('금빛 상자를 깨세요!     ' + Math.ceil(4 - g.grace) + '초', 480, 177, 18, gold)
  }
  if (g.notice && g.phase === 'fight') {
    slash(298, 93, 364, 32, '#090b23f2')
    text('★  ' + keepsakes[g.notice.i] + ' 획득   ' + g.memories.length + ' / 3', 480, 109, 15, gold)
  }
  if (g.phase === 'clear') {
    if (g.rank) {
      slash(302, 139, 356, 39, ink)
      head('RANK  ' + g.rank.rank, 379, 159, 23, gold)
      text('피격 ' + g.damageHits + '회    +' + g.rank.bonus + '점', 553, 159, 15, cyan)
    }
    slash(215, 183, 530, 91, '#080b24e6', 50)
    head(g.stage === 8 ? '귀문 봉인!' : '구역 돌파!', 480, 216, 46, gold, center, 3)
    text(
      g.road ? '특별 보상   ·   ' + g.road.prize : 'STAGE    0' + (g.stage + 1) + '    CLEAR',
      480,
      254,
      14,
      cream
    )
  }
  if (g.phase === 'clear' && g.stage % 3 === 1) {
    const i = Math.floor(g.stage / 3)
    text(
      g.memories.includes(i)
        ? '★  ' + keepsakes[i] + ' 획득  ·  ' + g.memories.length + '/3'
        : i === 2
          ? '금빛 상자를 놓쳤습니다'
          : i === 0
            ? '추격전에서 드론 4대를 부수면 관람권을 되찾습니다'
            : '더비에서 4안타를 치면 이름표를 되찾습니다',
      480,
      301,
      16,
      gold,
      center,
      'Dot',
      4
    )
  }
  if (a.data.help && !a.touch) {
    rect(0, 503, 960, 37, '#06091de0')
    if (duo) {
      text('1P   WASD  +  J K L U I', 30, 522, 13, gold, left)
      text('타격   점프   회피   잡기   백호', 480, 522, 14, cream)
      text('2P   방향키  +  숫자 1 2 3 4 5', 929, 522, 13, cyan, right)
    } else {
      let x = 19
      for (const [k, s] of [
        ['J', '타격'],
        ['K', '점프'],
        ['L', '회피'],
        ['U', '잡기'],
        ['I', '백호'],
      ]) {
        keyCap(k, x, 523)
        text(s, x + 27, 522, 12, cream, left)
        x += 73
      }
      text(
        g.go
          ? gateHint(g)
          : g.road?.tip ||
              (g.stage === 0 && g.wave === 3
                ? '점프 후 타격으로 특수타! 세 칸을 채우고 3타로 만루포!'
                : '') ||
              (g.stage === 0 && g.wave === 2 ? '가까이서 U로 잡고 방향키와 J로 던지세요.' : tips[g.stage]),
        925,
        522,
        13,
        gold,
        right,
        'Dot',
        0,
        505
      )
    }
  }
}

function pick(a, g) {
  fillPage(a, '부적을 고르세요', 'S T A G E   0' + (g.stage + 1) + '   C L E A R')
  mapLink(a, 772, 40, 143)
  const restore = Math.round((g.boss ? 32 : 9) * (g.level === 0 ? 1.35 : 1))
  text(
    '다음 구역   ' +
      (routes[g.stage + 1] ? '갈림길' : stages[g.stage + 1][1]) +
      '     /     체력 +' +
      restore +
      '    /    하단 전술은 다음 구역에서만 적용',
    480,
    132,
    14,
    cyan
  )
  g.cards.forEach((value, i) => {
    const x = 211 + 269 * i,
      on = a.cursor === i,
      y = on ? 163 : 174
    const [name, desc, type, id] = charms[value]
    const pair = linked(id, g.perks)
    panel(x - 121, y, 242, 243, on ? gold : muted)
    if (on) {
      c.lineWidth = 3
      c.strokeStyle = gold
      c.strokeRect(x - 121, y, 242, 243)
      light(x, y + 76, 100, '#ff9e323d')
    }
    slash(x - 105, y + 14, 39, 22, on ? gold : '#343c60')
    text('0' + (i + 1), x - 86, y + 25, 13, on ? ink : cream)
    text(pair ? '합성  ' + pair[2] : type, x + 102, y + 25, 13, pair ? gold : cyan, right)
    if (pair) light(x, y + 81, 88, '#ff654741')
    icon(id, x, y + 81 + (on ? Math.sin(a.t * 3) * 3 : 0), 85)
    head(name, x, y + 137, 23, on ? gold : cream)
    desc.split('|').forEach((v, j) => text(v, x, y + 167 + j * 19, 14, cream, center, 'Dot', 0, 223))
    rect(x - 114, y + 204, 228, 31, '#222344')
    text(
      tactics[g.tactics[i]],
      x,
      y + 220,
      12,
      g.tactics[i] === 'bet' ? '#ff9991' : cyan,
      center,
      'Dot',
      0,
      218
    )
    zone(a, x - 121, y, 242, 243, i)
  })
  text('← →   선택      ENTER   획득', 288, 473, 15, cream)
  slash(575, 450, 267, 43, g.rerolls ? '#673051' : '#25233a')
  text('R   다시 뽑기   × ' + g.rerolls, 708, 472, 15, g.rerolls ? gold : muted)
  zone(a, 575, 450, 267, 43, null, 'reroll')
  const pair = linked(g.cards[a.cursor], g.perks)
  if (pair) {
    text('합성 효과   ·   ' + pair[3], 480, 436, 14, gold, center, 'Dot', 3)
  }
  if (g.derby && g.notice) {
    slash(36, 30, 285, 38, '#13142e')
    text(
      (g.notice.i === 0 ? '★  추격전에서 ' : '★  더비에서 ') + keepsakes[g.notice.i] + ' 회수!',
      179,
      49,
      14,
      gold
    )
  }
  const unlocked = kits.find((k) => k[3] === g.cleared && g.cleared > a.oldProgress)
  if (unlocked) text('새 장비 해금   ·   ' + unlocked[0], 480, 516, 14, gold)
}
function fork(a, g) {
  const next = g.stage + 1,
    road = routes[next]
  fillPage(a, '어느 길로 갈까?', 'S T A G E   0' + (next + 1))
  mapLink(a, 772, 40, 143)
  const safe = stages[next]
  for (let i = 0; i < 2; i++) {
    const x = 80 + i * 414,
      active = i === a.cursor,
      y = active ? 137 : 148,
      col = i ? gold : cyan
    panel(x, y, 384, 289, col)
    c.drawImage(art[i ? road.key : safe[0]], x + 4, y + 4, 376, 211)
    rect(x + 4, y + 4, 376, 211, grad(0, y + 95, 0, y + 215, '#070b2100', '#0e1129'))
    slash(x + 13, y + 14, 108, 28, i ? '#ae2040' : '#123a50')
    text(i ? '위험 구역' : '일반 구역', x + 67, y + 28, 14, i ? cream : cyan)
    head(i ? road.name : safe[1], x + 192, y + 169, 30, cream, center, 4)
    text(i ? road.rule : '마지막 거리의 금빛 상자를 깨세요.', x + 192, y + 205, 14, cream)
    rect(x + 28, y + 228, 328, 1, '#373d57')
    icon(i ? road.icon : 12, x + 47, y + 256, 26)
    text(
      i ? road.prize : '상자에서 ' + keepsakes[Math.floor(next / 3)] + ' 획득',
      x + 211,
      y + 256,
      14,
      col,
      center,
      'Dot',
      0,
      270
    )
    if (active) {
      c.strokeStyle = col
      c.lineWidth = 3
      c.strokeRect(x, y, 384, 289)
      triangle(x + 98, y + 168, col)
    }
    zone(a, x, y, 384, 289, i)
  }
  text(
    a.cursor === 1
      ? '돌파하면 차표 단서와 특별 보상을 함께 받습니다.'
      : next === 7
        ? '마지막 도장은 놓치면 되찾을 수 없습니다. 금빛 상자를 꼭 깨세요.'
        : '차표 단서 세 가지를 모으면 한별을 데려올 수 있습니다.',
    480,
    463,
    14,
    gold
  )
  back(a)
  text('← →   경로 선택       ENTER   출발', 632, 504, 13, cream)
}
function bag(a, g) {
  fillPage(a, '부적과 차표', 'C H A R M S')
  keepsakes.forEach((v, i) =>
    text(
      (g.memories.includes(i) ? '★ ' : '☆ ') + v,
      245 + i * 235,
      116,
      12,
      g.memories.includes(i) ? gold : muted
    )
  )
  const owned = g.perks
  panel(56, 130, 848, 320)
  if (!owned.length) text('구역을 돌파할 때마다 부적을 고를 수 있습니다.', 480, 281, 18, cream)
  owned.forEach((id, i) => {
    const x = 85 + Math.floor(i / 5) * 413,
      y = 170 + (i % 5) * 60
    const [name, desc] = charms[id],
      pair = linked(id, owned)
    icon(id, x + 20, y, 38)
    head(name, x + 53, y - 10, 16, pair ? gold : cream, left)
    const recipe = links.find((r) => r[0] === id || r[1] === id)
    const mate = charms[recipe[0] === id ? recipe[1] : recipe[0]][0]
    text(pair ? pair[3] : '조합  ' + mate, x + 368, y - 10, 12, pair ? cyan : muted, right, 'Dot', 0, 182)
    text(desc.replace('|', ' '), x + 53, y + 13, 12, cream, left, 'Dot', 0, 315)
  })
  if (g.prizes.length)
    text(
      '특별 보상    ' + g.prizes.map((i) => routes[i].prize).join('    /    '),
      480,
      473,
      13,
      cyan,
      center,
      'Dot',
      2,
      860
    )
  back(a)
  text('짝이 맞는 부적을 모으면 금색 합성 효과가 추가됩니다.', 590, 504, 13, gold)
}
function bonus(a, g) {
  const b = g.derby
  backdrop(g.zone[0])
  rect(0, 0, 960, 540, grad(0, 0, 0, 540, '#0b0825db', '#07082155', '#01051708', '#0c0a2e8c'))
  motes(a.t)
  text('B O N U S    S T A G E', 480, 32, 14, gold)
  head('한밤의 홈런 더비', 480, 78, 37, cream, center, 5)
  text(
    g.memories.includes(Math.floor(g.stage / 3))
      ? '3안타   다시 뽑기 +1       /       5안타   기력 완충'
      : '3안타   다시 뽑기 +1     /     4안타   놓친 단서 찾기     /     5안타   기력 완충',
    480,
    122,
    15,
    cyan,
    center,
    'Dot',
    3
  )
  slash(338, 146, 284, 40, '#090d25de')
  for (let i = 0; i < 5; i++) {
    if (b.results[i]) icon(0, 385 + i * 32, 164, 26)
    else oval(385 + i * 32, 166, 10, 10, i < b.results.length ? '#db4655' : i < b.n ? '#fff1c4' : '#76798e')
  }
  text(b.hits + ' / 5', 558, 166, 15, gold)
  const y = 428
  oval(204, y, 72, 13, '#03041a88')
  oval(799, y, 72, 13, '#03041a88')
  const frame = b.swing > 0.3 ? 6 : b.swing > 0.13 ? 7 : b.swing > 0 ? 9 : 4
  sprite('hero', frame, 204, y, 151)
  sprite('foes', b.flight ? 7 : b.wait < 0.5 ? 6 : 4, 799, y, 154, -1)
  light(292, 349, 91, '#ffd45a66')
  oval(292, 349, 61, 61, '#ffdb5888', 3)
  oval(292, 349, 26, 26, '#fff7de', 2)
  for (let i = 0; i < 4; i++) {
    c.save()
    c.translate(292, 349)
    c.rotate(i * Math.PI * 0.5)
    rect(49, -2, 20, 4, gold)
    c.restore()
  }
  if (b.ball) {
    const { x, y, hit } = b.ball
    for (let j = 4; j >= 1; j--)
      oval(x + (hit ? -1 : 1) * j * 8, y + (hit ? j * 5 : 0), 15 - j * 2, 13 - j * 2, '#fedd7f72')
    light(x, y, 40, '#ff9c34cc')
    icon(hit ? 0 : 15, x, y, 36)
  }
  for (const fx of g.fx) drawEffect(fx)
  if (b.t < 2) head('공이 원에 들어오면 타격!', 480, 241, 28, cream, center, 5)
  else if (b.pop) head(b.label, 480, 237, 32, gold, center, 5)
  else text('제 ' + Math.max(1, b.n) + '구', 480, 235, 20, cream, center, 'Dot', 4)
  text(
    a.touch ? '타격 버튼으로 공을 받아치세요' : 'J   타격은 공마다 한 번씩 눌러 주세요',
    480,
    478,
    15,
    cream,
    center,
    'Dot',
    4
  )
  text('건너뛰기  ▶', 861, 37, 14, cream, center, 'Dot', 3)
  zone(a, 780, 7, 166, 66, null, 'skip')
  text('II', 40, 37, 22, cream, center, 'Dot', 3)
  zone(a, 10, 9, 68, 60, null, 'pause')
}
function result(a, g) {
  const win = g.phase === 'won'
  if (win) {
    backdrop('dawn')
    rect(0, 0, 960, 540, grad(0, 0, 610, 0, '#060828db', '#19123088', '#10082a00'))
    motes(a.t, true, 27)
    text('A L L   C L E A R', 232, 61, 16, gold, center, 'Dot', 3)
    head(reunited(g) ? '두 별의 귀가' : '빈 글러브', 232, 116, 43, cream, center, 5)
    text(
      reunited(g)
        ? '십 년 만에 함께 맞는 아침.'
        : '단서 ' + g.memories.length + '/3   ·   모두 찾으면 결말이 달라집니다.',
      232,
      162,
      14,
      cream,
      center,
      'Dot',
      3
    )
    slash(51, 199, 370, 140, '#0a0d24d9', 18)
    text(
      (g.daily ? '오늘의 도전' : levels[g.level][0]) + '     /     9구역 돌파     /     ' + clock(g.time),
      232,
      221,
      13,
      cyan
    )
    head(score(g.score), 232, 263, 47, gold)
    text(
      '퇴치 ' + g.kills + '   최대 ' + g.best + '연타   반격 ' + g.reflects + '회   만루포 ' + g.slams,
      232,
      308,
      13,
      cream
    )
    strip(a, '다시 도전', 385, 0, 292, 232)
    strip(a, '타이틀로', 439, 1, 292, 232)
    if (a.oldProgress < 9) text('새 장비 해금   ·   백호의 후예', 232, 493, 14, cyan, center, 'Dot', 3)
    return
  }
  fillPage(a, '경기 종료', 'G A M E   O V E R')
  text(g.zone[1] + '   /   ' + tips[g.stage], 480, 136, 15, gold)
  panel(231, 166, 498, 197)
  text(
    (g.daily ? '오늘의 도전' : levels[g.level][0]) +
      '    /    ' +
      g.cleared +
      '구역 돌파    /    ' +
      clock(g.time),
    480,
    196,
    14,
    cyan
  )
  head(score(g.score), 480, 245, 53, cream)
  text(g.score > a.oldHigh ? '새 최고 점수!' : 'HI-SCORE   ' + score(a.oldHigh), 480, 285, 14, gold)
  text(
    '퇴치 ' + g.kills + '     최대 ' + g.best + '연타     반사 ' + g.reflects + '회   만루포 ' + g.slams,
    480,
    328,
    14,
    cream
  )
  strip(a, '다시 도전', 407, 0, 325)
  strip(a, '타이틀로', 461, 1, 325)
}
export function draw(a) {
  a.hot = []
  c.setTransform(canvas.width / 960, 0, 0, canvas.height / 540, 0, 0)
  c.globalAlpha = 1
  c.imageSmoothingEnabled = true
  const { run: g, t, page } = a
  rect(0, 0, 960, 540, ink)
  if (page === 'map') return journey(a)
  if (page === 'story') return cinema(a)
  if (page === 'finale') return finale(a)
  if (g) {
    if (g.phase === 'bonus' && page === 'game') {
      if (g.derby.kind === 'chase') drawRide(a, g)
      else bonus(a, g)
    } else {
      world(g, t, a.data)
      if (page === 'game') {
        hud(a, g, t)
        if (g.transit) {
          const q = g.transit,
            cover = clamp((0.5 - Math.abs(0.5 - q.t / q.duration)) * 2.45, 0, 1)
          const d = Math.ceil(cover * 270)
          rect(0, 0, 960, d, ink)
          rect(0, 540 - d, 960, d, ink)
          rect(0, d - 3, 960, 3, cyan)
          rect(0, 540 - d, 960, 3, '#ff6754')
          if (cover > 0.69) {
            c.globalAlpha = clamp((cover - 0.69) * 4, 0, 1)
            slash(304, 242, 352, 56, ink)
            head(q.door.name, 480, 270, 29, cream)
            c.globalAlpha = 1
          }
        }
      }
    }
  }
  if (page === 'title') title(a, t)
  if (page === 'setup') setup(a)
  if (page === 'board') board(a)
  if (page === 'guide') guide(a)
  if (page === 'settings') settings(a)
  if (page === 'bag') bag(a, g)
  if (page === 'pause') {
    fillPage(a, '일시 정지', 'P A U S E')
    text(g.zone[1] + '    /    ' + levels[g.level][0] + '    /    ' + kits[g.kit][0], 480, 139, 14, cyan)
    text([g.daily?.label, tactics[g.tactic]].filter(Boolean).join('   /   '), 480, 163, 13, gold)
    pauseRows.forEach((s, i) => strip(a, s, 204 + i * 56, i))
    g.perks.forEach((id, i) => icon(id, 480 + (i - (g.perks.length - 1) / 2) * 44, 437, 33))
    slash(255, 462, 256, 33, '#27243e')
    text('B   보유 부적과 차표 단서', 383, 479, 13, gold)
    zone(a, 253, 454, 259, 45, null, 'bag')
    mapLink(a, 523, 462, 180)
    text('ESC   계속하기', 480, 516, 13, cream)
  }
  if (page === 'quit') {
    fillPage(a, '타이틀로 돌아갈까요?', 'E X I T')
    text('이번 도전은 여기서 끝납니다. 해금한 장비는 남습니다.', 480, 165, 15, gold)
    strip(a, '계속하기', 253, 0)
    strip(a, '타이틀로', 312, 1)
  }
  if (page === 'pick') pick(a, g)
  if (page === 'route') fork(a, g)
  if (page === 'result') result(a, g)
  if (a.toastTime > 0) {
    slash(308, 11, 344, 32, '#101634f5')
    text(a.toast, 480, 27, 14, gold)
  }
}

function gateHint(g) {
  if (!g.door) return g.west ? '←  왼쪽 거리로 이동' : '→  오른쪽 거리로 이동'
  const d = g.door
  return '표시된 곳에서 ' + (d.dy < 0 ? '↑' : '↓') + ' 진입' + (d.optional ? '     /     →  큰길로 직진' : '')
}
