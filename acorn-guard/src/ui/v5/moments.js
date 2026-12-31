// What the field says about an event of the v5 sim (docs/V5-DIRECTION.md A-E, names from I): momentOf(event, state, ctx) is a banner entry with its
// vibration, or null. Pure. Every field may be missing: the sim side came in later than these words.
import { GROW, HOLD, T, levelLine, enemyWord, is, it, native, roadWord, SET, BOSS_LINE, MOVE } from './text.js';
import { FORMS, formName, nameOfFamily } from './recipes.js';
import { BUZZ } from '../haptics.js';
import { CLIMB_TWISTS } from '../../data/v5/climb.js';

const titleOf = t => formName(t?.form) ?? nameOfFamily(t?.type);
const towerOf = (s, id) => s.towers?.find(t => t.id === id) ?? null;
const wave = n => n + '웨이브';
export const DOORSTEP = 3;
export function momentOf(e, s, ctx = {}) {
  switch (e.type) {
    case 'evolve': {
      const f = FORMS[e.form], t = towerOf(s, e.towerId);
      if (e.level === 3) return { grade: 3, kind: 'finale', key: 'evolve' + e.towerId, over: T.finale, title: f?.name ?? '', line: (t?.reso ? f?.reso : ctx.descOf?.(e.towerId)) || f?.reso || '', tone: t?.reso ? 'link' : 'good', ms: 1900, delay: 460, buzz: BUZZ.finale };
      return { grade: 2, kind: 'form', key: 'evolve' + e.towerId, title: f?.name ?? '', tone: 'good', ms: 1100, delay: 460, pin: t ? { x: t.x, z: t.z } : null, buzz: BUZZ.evolve };
    }
    case 'resonance': {
      const t = towerOf(s, e.towerId); if (!t) return null;
      if (!e.on) return { grade: 1, key: 'reso' + t.id, title: titleOf(t) + ' ' + T.resoRest, line: '이어진 짝이 없다', tone: 'bad' };
      return ctx.named?.has(t.id) ? null : { grade: 2, key: 'reso' + t.id, title: titleOf(t) + ' ' + T.reso, line: FORMS[t.form]?.reso ?? '', tone: 'link', ms: 2200, buzz: BUZZ.reso };
    }
    case 'lines': { const t = towerOf(s, e.towerId); return e.asleep && t ? { grade: 1, key: 'asleep' + t.id, title: '이은 줄이 없다', line: titleOf(t) + '의 새 능력이 쉰다', tone: 'bad', ms: 2600 } : null; }
    case 'sackBack': return e.by === 'hero' && (e.left ?? 99) <= DOORSTEP && !ctx.doorstepRest ? { grade: 2, kind: 'doorstep', key: 'chase', title: '문턱에서 잡았다', tone: 'good', ms: 800, buzz: BUZZ.doorstep } : null;
    case 'sackLost': return { grade: 1, key: 'lost', again: true, title: ctx.lostCount > 1 ? '자루 ' + native(ctx.lostCount) + ' 개를 뺏겼다' : '자루를 뺏겼다', line: '곳간 -' + Math.round(ctx.lostSum ?? e.value ?? 0), tone: 'bad', ms: 1800, buzz: BUZZ.hit };
    case 'bossLeak': return { grade: 2, title: is(enemyWord(e.enemy)) + ' 곳간을 물었다', line: '곳간 -' + Math.round(e.bite), tone: 'bad', ms: 2400, buzz: BUZZ.hit };
    case 'spawn': return e.boss ? { grade: 3, kind: 'boss', key: 'boss' + e.id, title: enemyWord(e.enemy), line: BOSS_LINE[e.enemy] ?? '우두머리가 온다', tone: 'bad', ms: ctx.retry ? 900 : 1500, buzz: BUZZ.boss } : null;
    case 'bossTell': return MOVE[e.move]?.say ? { grade: 2, key: 'tell' + e.id + e.move, title: MOVE[e.move].say(is(enemyWord(e.enemy))), line: e.move === 'perch' && s.set?.kind === 'rock' && s.set.state === 'ready' ? MOVE.perch.ready : MOVE[e.move].line ?? '', tone: 'bad', ms: 1700 } : null;
    case 'bossPhase': {
      const text = { boar: { sprint: ['마지막으로 내달린다'] }, crowking: { sprint: ['마지막으로 내달린다'] }, moleking: { 3: ['두더지 왕이 조급해졌다'] }, hedgeking: { 3: ['가시비가 온다'] }, bear: { 2: ['곰이 성났다'], 3: ['곰이 개미를 부른다', '한 번뿐이다'] }, antking: { 2: ['개미왕이 행렬을 재촉한다', '먼저 잡으면 흩어진다'] } }[e.enemy];
      const said = text?.[e.move] ?? text?.[e.phase] ?? (text?.sprint && e.phase >= 3 ? text.sprint : null);
      return said ? { grade: 2, key: 'phase' + e.id + e.phase, title: said[0], line: said[1] ?? '', tone: 'bad', ms: 1700, buzz: BUZZ.hit } : null;
    }
    // 5.1.0: he falls open at three quarters and at half; the plain word of a reel says the same thing later.
    case 'bossCrack': return { grade: 2, key: 'open' + e.id, title: GROW.crack, line: '', /* the bar under it counts the seconds of ×1.5 */ tone: 'good', ms: 1500, cut: true, buzz: BUZZ.hit };
    case 'heroLevel': return e.evolved ? { grade: 2, key: 'level', title: GROW.grew, line: levelLine(e), tone: 'good', ms: 1700, buzz: BUZZ.evolve } : { grade: 1, key: 'level', title: GROW.grew, line: levelLine(e), tone: 'good', ms: 1300, buzz: BUZZ.evolve };
    // 5.2.0: what the big ones have learned to stand (sim/v5.js learn), said as the wave comes.
    case 'wary': return e.list?.length ? { grade: 2, key: 'wary', title: GROW.wary(e.list.map(o => nameOfFamily(o.family)).join('·')), line: GROW.waryHow, tone: 'bad', ms: 2600, again: true, buzz: BUZZ.hit } : null;
    case 'rushComing': return { grade: 2, kind: 'rush', key: 'rush', title: GROW.rush, line: enemyWord(e.enemy) + ' ' + e.count, tone: 'bad', ms: 1700, again: true };
    case 'bossOpen': { if (ctx.cracked?.has(e.id)) return null; if (e.enemy === 'boar' && s.set?.state === 'held' && e.t > 2) return null; /* the fence said it */ const said = { moleking: '머리를 박았다', hedgeking: '배를 드러냈다', crowking: '바위째 떨어졌다', boar: '멧돼지가 자빠졌다' }[e.enemy] ?? is(enemyWord(e.enemy)) + ' 비틀거린다'; return { grade: 2, key: 'open' + e.id, title: said, line: '지금은 피해가 1.5배다', tone: 'good', ms: 1500, cut: true, buzz: BUZZ.hit }; }
    case 'bossDown': {
      const who = e.byHero ? '대장이' : e.byForm ? is(formName(e.byForm) ?? '') : e.byTower != null && towerOf(s, e.byTower) ? is(titleOf(towerOf(s, e.byTower))) : '';
      const ant = e.enemy === 'antking' && e.reward > 0; // (after the bear he has no column left to lose)
      return { grade: 3, kind: 'boss', key: 'down' + e.id, title: ant ? '개미왕이 쓰러졌다' : it(enemyWord(e.enemy)) + ' 눕혔다', line: ant ? '행렬이 흩어진다. 도토리 +' + e.reward : who ? who + ' 끝냈다' : '', tone: 'good', ms: 1700, buzz: BUZZ.down };
    }
    case 'lastBell': return { grade: 2, kind: 'bell', key: 'bell', title: '마지막 종이 울린다', line: '초소가 모두 깨고 통나무가 찼다. ' + (e.heal ? '곳간도 +' + e.heal : '한 번뿐이다'), tone: 'bad', ms: 1900, buzz: BUZZ.bell };
    // 5.2.0: he stays, and every third wave the rule of the next three.
    case 'stay': return { grade: 3, kind: 'stay', key: 'stay', title: HOLD.name, line: HOLD.ask, tone: 'good', ms: 1700, buzz: BUZZ.bell };
    case 'climbTwist': return { grade: 2, kind: 'twist', key: 'twist', title: CLIMB_TWISTS[e.id]?.name ?? '', line: HOLD.to(e.until) + '. 도토리 +' + e.acorns, tone: 'bad', ms: 2600, buzz: BUZZ.hit };
    case 'latched': return { grade: 1, key: 'latched', title: '문 빗장이 버텼다', line: '첫 자루를 안 뺏겼다', tone: 'good', ms: 2000 };
    case 'breather': return s.grow?.climb ? null : s.barn && s.barn.hp < 20 ? { grade: 2, key: 'still', title: '아직 남아 있다', line: wave(e.before) + '까지 ' + Math.round(e.seconds) + '초', ms: 1800 }
      : s.set?.kind === 'mound' && s.set.state !== 'open' && e.before === 5 ? { grade: 1, title: '흙더미가 떨린다', line: '다음 웨이브에 여기서도 나온다', tone: 'bad', ms: 2600 }
      : { grade: 1, title: '숨을 돌린다', line: wave(e.before) + '까지 ' + Math.round(e.seconds) + '초' };
    case 'set': { const said = SET[e.kind]?.[e.state]; if (!said) return null; const [title, line, grade = 2, tone = ''] = typeof said === 'function' ? said(roadWord(e.side)) : said; return { grade, key: 'set' + e.kind + e.state, title, line, tone, ms: grade === 2 ? 1900 : 2600, buzz: grade === 2 ? BUZZ.hit : 0 }; }
    case 'rollHit': return e.bossId != null ? { grade: 2, key: 'rollBoss', title: s.set?.kind === 'pile' ? '더미가 우두머리를 쳤다' : '바위가 우두머리를 쳤다', line: e.count > 1 ? '모두 ' + native(e.count) + ' 마리를 쓸었다' : '', tone: 'good', ms: 1600, buzz: BUZZ.roll }
      : e.count > 0 ? { grade: 1, title: native(e.count) + ' 마리를 쓸었다', tone: 'good', buzz: BUZZ.roll } : { grade: 1, title: '아무도 안 맞았다', tone: 'bad' };
    case 'callEarly': return e.bonus ? { grade: 1, title: '일찍 불렀다', line: '도토리 +' + e.bonus, tone: 'good', ms: 1500 } : null;
    case 'riskTaken': return e.pick && e.reward?.acorns ? { grade: 1, title: '도토리 ' + e.reward.acorns + '개를 받았다', line: [e.reward.draft ? GROW.riskSoon : '', ctx.due ? wave(ctx.due) + '에 치른다' : ''].filter(Boolean).join('. '), tone: 'good', ms: 2200 } : null;
    default: return null;
  }
}
